import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  deleteCurrentAuthUser,
  ensureRecentSignIn,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import { trackEvent } from '../lib/analytics';
import { addDaysIso, todayIso } from '../lib/calculations';
import {
  clearGuestState,
  hasPendingGuestMigration,
  isGuestActive,
  loadGuestState,
  saveGuestState,
  setGuestActive,
} from '../lib/guestStorage';
import { getSuggestedCatalogFor } from '../lib/schoolSubjectsCatalog';
import { buildSamplePayload } from '../lib/seedData';
import { formatByScript, type SerbianScript } from '../lib/serbianScript';
import {
  ACCENT_PRESETS,
  FIELD_LIMITS,
  type Absence,
  type AbsenceStatus,
  type CalendarEvent,
  type CivicsOrReligionChoice,
  type EnrollmentMode,
  type EnrollmentPlan,
  type EventType,
  type Grade,
  type GradeType,
  type GradeValue,
  type MathChapter,
  type Note,
  type NotificationItem,
  type SchoolType,
  type Subject,
  type Task,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
  type TimetableEntry,
  type TimetableShift,
  type UserProfile,
} from '../types/gradebook';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export interface CustomSubjectInput {
  name: string;
  description?: string;
  color: string;
  countsTowardAverage: boolean;
  isMathematics?: boolean;
  initialGrades?: GradeValue[];
}

interface GradeBookContextValue {
  authReady: boolean;
  user: User | null;
  isGuest: boolean;
  profile: UserProfile | null;
  profileLoaded: boolean;
  dataLoading: boolean;
  subjects: Subject[];
  mathChapters: MathChapter[];
  grades: Grade[];
  tasks: Task[];
  notes: Note[];
  events: CalendarEvent[];
  notifications: NotificationItem[];
  timetable: TimetableEntry[];
  absences: Absence[];
  enrollmentPlan: EnrollmentPlan | null;
  script: SerbianScript;
  t: (text: string) => string;
  setScript: (lang: SerbianScript) => Promise<void>;
  toasts: ToastMessage[];
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  loginWithGoogle: () => Promise<void>;
  startGuestMode: () => void;
  exitGuestMode: () => void;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  completeOnboarding: (opts: {
    displayName: string;
    schoolType: SchoolType;
    gradeLevel: string;
    civicsChoice?: CivicsOrReligionChoice;
    customSubjects: CustomSubjectInput[];
    includeSampleData: boolean;
  }) => Promise<void>;
  updateProfileSettings: (
    partial: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'schoolType'
        | 'gradeLevel'
        | 'schoolYear'
        | 'gradingScale'
        | 'semester1End'
        | 'semester2Start'
        | 'theme'
        | 'accentColor'
        | 'density'
        | 'language'
        | 'dateFormat'
        | 'notificationsEnabled'
        | 'civicsOrReligionChoice'
      >
    >
  ) => Promise<void>;
  addSubject: (input: {
    name: string;
    description: string;
    color: string;
    countsTowardAverage: boolean;
    isMathematics?: boolean;
    initialGrades?: GradeValue[];
  }) => Promise<string>;
  updateSubject: (
    subjectId: string,
    partial: Partial<
      Pick<
        Subject,
        | 'name'
        | 'description'
        | 'color'
        | 'countsTowardAverage'
        | 'finalGrade'
        | 'archived'
        | 'order'
      >
    >
  ) => Promise<void>;
  deleteSubject: (subjectId: string) => Promise<void>;
  addMathChapter: (input: {
    subjectId: string;
    name: string;
    notes: string;
    progress?: number;
  }) => Promise<string>;
  updateMathChapter: (
    chapterId: string,
    partial: Partial<Pick<MathChapter, 'name' | 'notes' | 'progress' | 'completed' | 'order'>>
  ) => Promise<void>;
  deleteMathChapter: (chapterId: string) => Promise<void>;
  addGrade: (input: {
    subjectId: string;
    chapterId?: string | null;
    programType?: 'regular' | 'elective';
    value: GradeValue;
    date: string;
    type: GradeType;
    description: string;
    teacherComment: string;
  }) => Promise<void>;
  updateGrade: (
    gradeId: string,
    partial: Partial<
      Pick<
        Grade,
        'subjectId' | 'chapterId' | 'programType' | 'value' | 'date' | 'type' | 'description' | 'teacherComment'
      >
    >
  ) => Promise<void>;
  deleteGrade: (gradeId: string) => Promise<void>;
  addTask: (input: {
    subjectId: string | null;
    title: string;
    category: TaskCategory;
    description: string;
    deadline: string;
    priority: TaskPriority;
    status: TaskStatus;
  }) => Promise<void>;
  updateTask: (
    taskId: string,
    partial: Partial<
      Pick<Task, 'subjectId' | 'title' | 'category' | 'description' | 'deadline' | 'priority' | 'status'>
    >
  ) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  addNote: (input: {
    subjectId: string | null;
    title: string;
    content: string;
    pinned?: boolean;
  }) => Promise<void>;
  updateNote: (
    noteId: string,
    partial: Partial<Pick<Note, 'subjectId' | 'title' | 'content' | 'pinned'>>
  ) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
  addEvent: (input: {
    subjectId: string | null;
    title: string;
    type: EventType;
    date: string;
    time: string;
    description: string;
  }) => Promise<void>;
  updateEvent: (
    eventId: string,
    partial: Partial<Pick<CalendarEvent, 'subjectId' | 'title' | 'type' | 'date' | 'time' | 'description'>>
  ) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  upsertTimetableEntry: (input: {
    id?: string;
    shift: TimetableShift;
    dayOfWeek: number;
    period: number;
    subjectId: string | null;
    customTitle: string;
    room: string;
    startTime: string;
    endTime: string;
  }) => Promise<void>;
  deleteTimetableEntry: (entryId: string) => Promise<void>;
  copyTimetableShift: (fromShift: TimetableShift, toShift: TimetableShift) => Promise<void>;
  addAbsence: (input: {
    date: string;
    subjectId: string | null;
    lessonCount: number;
    status: AbsenceStatus;
    reason: string;
  }) => Promise<void>;
  updateAbsence: (
    absenceId: string,
    partial: Partial<Pick<Absence, 'date' | 'subjectId' | 'lessonCount' | 'status' | 'reason'>>
  ) => Promise<void>;
  deleteAbsence: (absenceId: string) => Promise<void>;
  saveEnrollmentPlan: (input: {
    mode: EnrollmentMode;
    primaryAvg6: number;
    primaryAvg7: number;
    primaryAvg8: number;
    serbianPoints: number;
    mathPoints: number;
    electivePoints: number;
    electiveSubject: string;
    highAvg1: number;
    highAvg2: number;
    highAvg3: number;
    highAvg4: number;
    entrancePoints: number;
    targetThreshold: number;
  }) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  dismissNotification: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  removeSampleData: () => Promise<void>;
  addSampleData: () => Promise<void>;
  resetAllData: () => Promise<void>;
  importJsonData: (rawJson: string) => Promise<void>;
}

const GradeBookContext = createContext<GradeBookContextValue | null>(null);

const USER_SUBCOLLECTIONS = [
  'grades',
  'mathChapters',
  'tasks',
  'notes',
  'events',
  'notifications',
  'timetable',
  'absences',
  'enrollment',
  'subjects',
] as const;

function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function makeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function computeSubjectStats(
  subjectId: string,
  allGrades: { subjectId: string; value: number }[]
): { currentAverage: number | null; gradesCount: number } {
  const list = allGrades.filter((g) => g.subjectId === subjectId);
  if (list.length === 0) {
    return { currentAverage: null, gradesCount: 0 };
  }
  const sum = list.reduce((acc, g) => acc + g.value, 0);
  return {
    currentAverage: Number((sum / list.length).toFixed(2)),
    gradesCount: list.length,
  };
}

function sortSubjects(list: Subject[]): Subject[] {
  return [...list].sort((a, b) => a.order - b.order);
}

function sortChapters(list: MathChapter[]): MathChapter[] {
  return [...list].sort((a, b) => a.order - b.order);
}

function sortGrades(list: Grade[]): Grade[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}

function sortTasks(list: Task[]): Task[] {
  return [...list].sort((a, b) => a.deadline.localeCompare(b.deadline));
}

function sortNotes(list: Note[]): Note[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return a.title.localeCompare(b.title);
  });
}

function sortEvents(list: CalendarEvent[]): CalendarEvent[] {
  return [...list].sort((a, b) => a.date.localeCompare(b.date));
}

function sortTimetable(list: TimetableEntry[]): TimetableEntry[] {
  return [...list].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period);
}

function sortAbsences(list: Absence[]): Absence[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}

async function commitBatchedOps(
  ops: Array<(batch: WriteBatch) => void>
): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const op of slice) {
      op(batch);
    }
    await batch.commit();
  }
}

export const GradeBookProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => isGuestActive());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mathChapters, setMathChapters] = useState<MathChapter[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [enrollmentPlan, setEnrollmentPlan] = useState<EnrollmentPlan | null>(null);
  const [localScript, setLocalScript] = useState<SerbianScript>(() => {
    try {
      return localStorage.getItem('gb_script') === 'sr-Latn' ? 'sr-Latn' : 'sr-Cyrl';
    } catch {
      return 'sr-Cyrl';
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const script: SerbianScript = profile?.language ?? localScript;
  const scriptRef = useRef<SerbianScript>(script);
  scriptRef.current = script;

  const t = useCallback((text: string) => formatByScript(text, script), [script]);

  const syncedNotifKeysRef = useRef<Set<string>>(new Set());
  const guestHydratedRef = useRef<boolean>(false);
  const migratingGuestRef = useRef<boolean>(false);

  const showToast = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = makeId('toast');
      const localized = formatByScript(text, scriptRef.current);
      setToasts((prev) => [...prev.slice(-3), { id, text: localized, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearInMemoryState = useCallback(() => {
    setProfile(null);
    setSubjects([]);
    setMathChapters([]);
    setGrades([]);
    setTasks([]);
    setNotes([]);
    setEvents([]);
    setNotifications([]);
    setTimetable([]);
    setAbsences([]);
    setEnrollmentPlan(null);
    syncedNotifKeysRef.current.clear();
  }, []);

  const hydrateFromGuestStorage = useCallback(() => {
    const st = loadGuestState();
    setProfile(st.profile);
    setSubjects(sortSubjects(st.subjects));
    setMathChapters(sortChapters(st.mathChapters));
    setGrades(sortGrades(st.grades));
    setTasks(sortTasks(st.tasks));
    setNotes(sortNotes(st.notes));
    setEvents(sortEvents(st.events));
    setNotifications(
      [...st.notifications].sort((a, b) => b.targetDate.localeCompare(a.targetDate))
    );
    for (const n of st.notifications) {
      syncedNotifKeysRef.current.add(n.sourceKey);
    }
    setTimetable(sortTimetable(st.timetable));
    setAbsences(sortAbsences(st.absences));
    setEnrollmentPlan(st.enrollmentPlan);
    guestHydratedRef.current = true;
    setProfileLoaded(true);
    setDataLoading(false);
  }, []);

  // Persist guest mode data automatically whenever state updates locally
  useEffect(() => {
    if (!authReady || user || !isGuest || !guestHydratedRef.current) return;
    saveGuestState({
      profile,
      subjects,
      mathChapters,
      grades,
      tasks,
      notes,
      events,
      notifications,
      timetable,
      absences,
      enrollmentPlan,
    });
  }, [
    authReady,
    user,
    isGuest,
    profile,
    subjects,
    mathChapters,
    grades,
    tasks,
    notes,
    events,
    notifications,
    timetable,
    absences,
    enrollmentPlan,
  ]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        if (isGuestActive()) {
          setIsGuest(true);
          hydrateFromGuestStorage();
        } else {
          guestHydratedRef.current = false;
          setIsGuest(false);
          setProfileLoaded(false);
          clearInMemoryState();
        }
      }
    });
    return unsub;
  }, [clearInMemoryState, hydrateFromGuestStorage]);

  const uid = user?.uid;

  // Migrate local guest data to a newly connected Google account (only if cloud profile doesn't exist yet)
  const migrateGuestToCloud = useCallback(
    async (firebaseUser: User) => {
      const guest = loadGuestState();
      if (!guest.profile?.onboardingCompleted) {
        clearGuestState();
        setIsGuest(false);
        return;
      }

      const targetUid = firebaseUser.uid;
      const gp = guest.profile;
      const safeSchoolType: SchoolType =
        gp.schoolType === 'Основна школа' || gp.schoolType === 'Средња школа'
          ? gp.schoolType
          : 'Средња школа';

      const profileDoc = {
        uid: targetUid,
        displayName: clampStr(gp.displayName || firebaseUser.displayName || 'Ученик', FIELD_LIMITS.displayName) || 'Ученик',
        email: (firebaseUser.email || '').slice(0, 200),
        photoURL: (firebaseUser.photoURL || '').slice(0, 500),
        schoolType: safeSchoolType,
        gradeLevel: clampStr(gp.gradeLevel || 'III разред', 40),
        schoolYear: clampStr(gp.schoolYear || '2026/2027', 20),
        gradingScale: 5,
        semester1End: /^\d{4}-\d{2}-\d{2}$/.test(gp.semester1End) ? gp.semester1End : '2026-12-30',
        semester2Start: /^\d{4}-\d{2}-\d{2}$/.test(gp.semester2Start) ? gp.semester2Start : '2027-01-18',
        theme: gp.theme === 'dark' ? 'dark' : 'light',
        accentColor: clampStr(gp.accentColor || '#1B3B6F', 20) || '#1B3B6F',
        density: gp.density === 'comfortable' ? 'comfortable' : 'compact',
        language: gp.language === 'sr-Latn' ? 'sr-Latn' : 'sr-Cyrl',
        dateFormat: gp.dateFormat === 'yyyy-MM-dd' ? 'yyyy-MM-dd' : 'dd.MM.yyyy',
        notificationsEnabled: Boolean(gp.notificationsEnabled ?? true),
        onboardingCompleted: true,
        hasSampleData: Boolean(gp.hasSampleData),
        civicsOrReligionChoice: gp.civicsOrReligionChoice || 'Грађанско/верска настава',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const validSubjectIds = new Set<string>();
      const firstBatch = writeBatch(db);
      firstBatch.set(doc(db, 'users', targetUid), profileDoc);

      for (const s of guest.subjects.slice(0, 50)) {
        validSubjectIds.add(s.id);
        firstBatch.set(doc(db, 'users', targetUid, 'subjects', s.id), {
          id: s.id,
          userId: targetUid,
          name: clampStr(s.name || 'Предмет', FIELD_LIMITS.subjectName) || 'Предмет',
          description: clampStr(s.description || '', FIELD_LIMITS.subjectDescription),
          color: (s.color || '#1B3B6F').slice(0, 20),
          countsTowardAverage: Boolean(s.countsTowardAverage),
          currentAverage:
            typeof s.currentAverage === 'number' && s.currentAverage >= 1 && s.currentAverage <= 5
              ? s.currentAverage
              : null,
          gradesCount: Math.max(0, Math.round(Number(s.gradesCount || 0))),
          finalGrade:
            typeof s.finalGrade === 'number' && s.finalGrade >= 1 && s.finalGrade <= 5
              ? Math.round(s.finalGrade)
              : null,
          archived: Boolean(s.archived),
          order: Math.max(0, Math.min(500, Math.round(Number(s.order || 0)))),
          isMathematics: Boolean(s.isMathematics),
          isSample: Boolean(s.isSample),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await firstBatch.commit();

      const validChapterIds = new Set<string>();
      const ops: Array<(batch: WriteBatch) => void> = [];

      for (const ch of guest.mathChapters.slice(0, 150)) {
        if (!validSubjectIds.has(ch.subjectId)) continue;
        validChapterIds.add(ch.id);
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'mathChapters', ch.id), {
            id: ch.id,
            userId: targetUid,
            subjectId: ch.subjectId,
            name: clampStr(ch.name || 'Поглавље', FIELD_LIMITS.chapterName) || 'Поглавље',
            notes: clampStr(ch.notes || '', FIELD_LIMITS.chapterNotes),
            progress: Math.max(0, Math.min(100, Math.round(Number(ch.progress || 0)))),
            completed: Boolean(ch.completed),
            order: Math.max(0, Math.min(500, Math.round(Number(ch.order || 0)))),
            isSample: Boolean(ch.isSample),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const g of guest.grades.slice(0, 400)) {
        if (!validSubjectIds.has(g.subjectId)) continue;
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'grades', g.id), {
            id: g.id,
            userId: targetUid,
            subjectId: g.subjectId,
            chapterId: g.chapterId && validChapterIds.has(g.chapterId) ? g.chapterId : null,
            programType: g.programType === 'elective' ? 'elective' : 'regular',
            value: Math.max(1, Math.min(5, Math.round(Number(g.value || 5)))),
            date: /^\d{4}-\d{2}-\d{2}$/.test(g.date) ? g.date : todayIso(),
            type: g.type || 'Остало',
            description: clampStr(g.description || '', FIELD_LIMITS.gradeDescription),
            teacherComment: clampStr(g.teacherComment || '', FIELD_LIMITS.teacherComment),
            isSample: Boolean(g.isSample),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const item of guest.tasks.slice(0, 300)) {
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'tasks', item.id), {
            id: item.id,
            userId: targetUid,
            subjectId: item.subjectId && validSubjectIds.has(item.subjectId) ? item.subjectId : null,
            title: clampStr(item.title || 'Обавеза', FIELD_LIMITS.taskTitle) || 'Обавеза',
            category: item.category || 'Остало',
            description: clampStr(item.description || '', FIELD_LIMITS.taskDescription),
            deadline: /^\d{4}-\d{2}-\d{2}$/.test(item.deadline) ? item.deadline : todayIso(),
            priority: item.priority || 'Средњи',
            status: item.status || 'Није започето',
            isSample: Boolean(item.isSample),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const n of guest.notes.slice(0, 200)) {
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'notes', n.id), {
            id: n.id,
            userId: targetUid,
            subjectId: n.subjectId && validSubjectIds.has(n.subjectId) ? n.subjectId : null,
            title: clampStr(n.title || 'Белешка', FIELD_LIMITS.noteTitle) || 'Белешка',
            content: clampStr(n.content || '', FIELD_LIMITS.noteContent),
            pinned: Boolean(n.pinned),
            isSample: Boolean(n.isSample),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const ev of guest.events.slice(0, 200)) {
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'events', ev.id), {
            id: ev.id,
            userId: targetUid,
            subjectId: ev.subjectId && validSubjectIds.has(ev.subjectId) ? ev.subjectId : null,
            title: clampStr(ev.title || 'Догађај', FIELD_LIMITS.eventTitle) || 'Догађај',
            type: ev.type || 'Лични догађај',
            date: /^\d{4}-\d{2}-\d{2}$/.test(ev.date) ? ev.date : todayIso(),
            time: clampStr(ev.time || '', FIELD_LIMITS.eventTime),
            description: clampStr(ev.description || '', FIELD_LIMITS.eventDescription),
            isSample: Boolean(ev.isSample),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const tt of guest.timetable.slice(0, 100)) {
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'timetable', tt.id), {
            id: tt.id,
            userId: targetUid,
            shift: tt.shift === 'Поподне' ? 'Поподне' : 'Преподне',
            dayOfWeek: Math.max(1, Math.min(6, Math.round(Number(tt.dayOfWeek || 1)))),
            period: Math.max(1, Math.min(8, Math.round(Number(tt.period || 1)))),
            subjectId: tt.subjectId && validSubjectIds.has(tt.subjectId) ? tt.subjectId : null,
            customTitle: clampStr(tt.customTitle || '', FIELD_LIMITS.timetableCustomTitle),
            room: clampStr(tt.room || '', FIELD_LIMITS.timetableRoom),
            startTime: clampStr(tt.startTime || '', FIELD_LIMITS.timetableTime),
            endTime: clampStr(tt.endTime || '', FIELD_LIMITS.timetableTime),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const ab of guest.absences.slice(0, 250)) {
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'absences', ab.id), {
            id: ab.id,
            userId: targetUid,
            date: /^\d{4}-\d{2}-\d{2}$/.test(ab.date) ? ab.date : todayIso(),
            subjectId: ab.subjectId && validSubjectIds.has(ab.subjectId) ? ab.subjectId : null,
            lessonCount: Math.max(1, Math.min(10, Math.round(Number(ab.lessonCount || 1)))),
            status: ab.status || 'На чекању',
            reason: clampStr(ab.reason || '', FIELD_LIMITS.absenceReason),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      if (guest.enrollmentPlan) {
        const ep = guest.enrollmentPlan;
        ops.push((batch) =>
          batch.set(doc(db, 'users', targetUid, 'enrollment', 'default'), {
            id: 'default',
            userId: targetUid,
            mode: ep.mode === 'fakultet' ? 'fakultet' : 'mala_matura',
            primaryAvg6: ep.primaryAvg6,
            primaryAvg7: ep.primaryAvg7,
            primaryAvg8: ep.primaryAvg8,
            serbianPoints: ep.serbianPoints,
            mathPoints: ep.mathPoints,
            electivePoints: ep.electivePoints,
            electiveSubject: clampStr(ep.electiveSubject || '', FIELD_LIMITS.electiveSubject),
            highAvg1: ep.highAvg1,
            highAvg2: ep.highAvg2,
            highAvg3: ep.highAvg3,
            highAvg4: ep.highAvg4,
            entrancePoints: ep.entrancePoints,
            targetThreshold: ep.targetThreshold,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      if (ops.length > 0) {
        await commitBatchedOps(ops);
      }

      clearGuestState();
      guestHydratedRef.current = false;
      setIsGuest(false);
      trackEvent('guest_migrated_to_cloud');
      showToast('Локални подаци су успешно повезани са вашим Google налогом!');
    },
    [showToast]
  );

  // One-time migration from legacy dark/crimson default to institutional navy-white-gray
  useEffect(() => {
    if (!uid || !profile) return;
    try {
      const migrated = localStorage.getItem('gb_institutional_v1');
      if (!migrated) {
        localStorage.setItem('gb_institutional_v1', '1');
        const oldAccent = (profile.accentColor || '').toLowerCase();
        const needsThemeReset = profile.theme === 'dark';
        const needsAccentReset = oldAccent === '#b84a4a' || oldAccent === '#d64545' || !oldAccent;
        if (needsThemeReset || needsAccentReset) {
          updateDoc(doc(db, 'users', uid), {
            theme: 'light',
            accentColor: needsAccentReset ? '#1B3B6F' : profile.accentColor,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
    } catch {
      // Ignore storage error
    }
  }, [uid, profile]);

  // Sync theme & accent color to <html>
  useEffect(() => {
    const root = document.documentElement;
    const isDark = (profile?.theme ?? 'light') === 'dark';
    root.classList.toggle('dark', isDark);

    const accent = profile?.accentColor || '#1B3B6F';
    const preset = ACCENT_PRESETS.find((p) => p.id.toLowerCase() === accent.toLowerCase());
    root.style.setProperty('--accent', isDark && accent === '#1B3B6F' ? '#2F64AD' : accent);
    root.style.setProperty(
      '--accent-hover',
      isDark && accent === '#1B3B6F' ? '#3D75C2' : preset?.hover || '#142D57'
    );

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0A101A' : '#11223A');
    }
  }, [profile?.theme, profile?.accentColor]);

  // Firestore real-time subscriptions gated on authReady && uid
  useEffect(() => {
    if (!authReady || !uid || !user) return;

    setDataLoading(true);
    setProfileLoaded(false);

    const userDocRef = doc(db, 'users', uid);
    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          if (isGuestActive() || hasPendingGuestMigration()) {
            const hadLocalData = hasPendingGuestMigration();
            clearGuestState();
            guestHydratedRef.current = false;
            setIsGuest(false);
            if (hadLocalData) {
              showToast('Пријављени сте на постојећи Google налог.', 'info');
            }
          }
          setProfile(snap.data() as UserProfile);
          setProfileLoaded(true);
          setDataLoading(false);
        } else if (hasPendingGuestMigration() && !migratingGuestRef.current) {
          migratingGuestRef.current = true;
          migrateGuestToCloud(user)
            .catch((err) => {
              console.error('Guest migration failed:', err);
              showToast('Пренос локалних података није успео. Покушајте поново.', 'error');
              setProfile(null);
              setProfileLoaded(true);
              setDataLoading(false);
            })
            .finally(() => {
              migratingGuestRef.current = false;
            });
        } else {
          if (isGuestActive()) {
            setGuestActive(false);
            setIsGuest(false);
          }
          setProfile(null);
          setProfileLoaded(true);
          setDataLoading(false);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    );

    const unsubSubjects = onSnapshot(
      query(collection(db, 'users', uid, 'subjects'), where('userId', '==', uid), limit(100)),
      (snap) => {
        setSubjects(sortSubjects(snap.docs.map((d) => d.data() as Subject)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/subjects`)
    );

    const unsubChapters = onSnapshot(
      query(collection(db, 'users', uid, 'mathChapters'), where('userId', '==', uid), limit(200)),
      (snap) => {
        setMathChapters(sortChapters(snap.docs.map((d) => d.data() as MathChapter)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/mathChapters`)
    );

    const unsubGrades = onSnapshot(
      query(collection(db, 'users', uid, 'grades'), where('userId', '==', uid), limit(500)),
      (snap) => {
        setGrades(sortGrades(snap.docs.map((d) => d.data() as Grade)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/grades`)
    );

    const unsubTasks = onSnapshot(
      query(collection(db, 'users', uid, 'tasks'), where('userId', '==', uid), limit(500)),
      (snap) => {
        setTasks(sortTasks(snap.docs.map((d) => d.data() as Task)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`)
    );

    const unsubNotes = onSnapshot(
      query(collection(db, 'users', uid, 'notes'), where('userId', '==', uid), limit(300)),
      (snap) => {
        setNotes(sortNotes(snap.docs.map((d) => d.data() as Note)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notes`)
    );

    const unsubEvents = onSnapshot(
      query(collection(db, 'users', uid, 'events'), where('userId', '==', uid), limit(300)),
      (snap) => {
        setEvents(sortEvents(snap.docs.map((d) => d.data() as CalendarEvent)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/events`)
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'users', uid, 'notifications'), where('userId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as NotificationItem);
        list.sort((a, b) => b.targetDate.localeCompare(a.targetDate));
        for (const n of list) {
          syncedNotifKeysRef.current.add(n.sourceKey);
        }
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`)
    );

    const unsubTimetable = onSnapshot(
      query(collection(db, 'users', uid, 'timetable'), where('userId', '==', uid), limit(120)),
      (snap) => {
        setTimetable(sortTimetable(snap.docs.map((d) => d.data() as TimetableEntry)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/timetable`)
    );

    const unsubAbsences = onSnapshot(
      query(collection(db, 'users', uid, 'absences'), where('userId', '==', uid), limit(300)),
      (snap) => {
        setAbsences(sortAbsences(snap.docs.map((d) => d.data() as Absence)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/absences`)
    );

    const unsubEnrollment = onSnapshot(
      query(collection(db, 'users', uid, 'enrollment'), where('userId', '==', uid), limit(5)),
      (snap) => {
        const first = snap.docs[0]?.data() as EnrollmentPlan | undefined;
        setEnrollmentPlan(first ?? null);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/enrollment`)
    );

    return () => {
      unsubProfile();
      unsubSubjects();
      unsubChapters();
      unsubGrades();
      unsubTasks();
      unsubNotes();
      unsubEvents();
      unsubNotifs();
      unsubTimetable();
      unsubAbsences();
      unsubEnrollment();
    };
  }, [authReady, uid, user, migrateGuestToCloud, showToast]);

  // Real notification generator based on actual tasks and calendar events (Cloud + Guest)
  useEffect(() => {
    const ownerId = uid || (isGuest ? 'guest' : null);
    if (!ownerId || !profile?.onboardingCompleted || !profile.notificationsEnabled) return;

    const timer = window.setTimeout(async () => {
      const today = todayIso();
      const soonLimit = addDaysIso(today, 3);
      const existingKeys = new Set(notifications.map((n) => n.sourceKey));
      const pendingWrites: NotificationItem[] = [];

      for (const taskItem of tasks) {
        if (taskItem.status === 'Завршено') continue;
        if (taskItem.deadline < today) {
          const sourceKey = `overdue_${taskItem.id}`;
          if (!existingKeys.has(sourceKey) && !syncedNotifKeysRef.current.has(sourceKey)) {
            syncedNotifKeysRef.current.add(sourceKey);
            pendingWrites.push({
              id: makeId('notif'),
              userId: ownerId,
              sourceKey,
              title: 'Прекорачен рок обавезе',
              message: `${taskItem.title.slice(0, 120)} (рок: ${taskItem.deadline})`,
              category: 'overdue',
              read: false,
              dismissed: false,
              targetDate: taskItem.deadline,
            });
          }
        } else if (taskItem.deadline <= soonLimit) {
          const isExam =
            taskItem.category === 'Контролни' ||
            taskItem.category === 'Писмени задатак' ||
            taskItem.category === 'Усмено одговарање';
          const sourceKey = `task_${taskItem.id}_${taskItem.deadline}`;
          if (!existingKeys.has(sourceKey) && !syncedNotifKeysRef.current.has(sourceKey)) {
            syncedNotifKeysRef.current.add(sourceKey);
            pendingWrites.push({
              id: makeId('notif'),
              userId: ownerId,
              sourceKey,
              title: isExam ? 'Предстојећа провера знања' : 'Приближава се рок',
              message: `${taskItem.title.slice(0, 120)} — ${taskItem.deadline === today ? 'данас' : taskItem.deadline}`,
              category: isExam ? 'test' : 'deadline',
              read: false,
              dismissed: false,
              targetDate: taskItem.deadline,
            });
          }
        }
      }

      for (const ev of events) {
        if (ev.date >= today && ev.date <= soonLimit) {
          const sourceKey = `event_${ev.id}_${ev.date}`;
          if (!existingKeys.has(sourceKey) && !syncedNotifKeysRef.current.has(sourceKey)) {
            syncedNotifKeysRef.current.add(sourceKey);
            pendingWrites.push({
              id: makeId('notif'),
              userId: ownerId,
              sourceKey,
              title: `Догађај: ${ev.type}`,
              message: `${ev.title.slice(0, 120)} (${ev.date}${ev.time ? ` у ${ev.time}` : ''})`,
              category: ev.type === 'Тест' ? 'test' : 'event',
              read: false,
              dismissed: false,
              targetDate: ev.date,
            });
          }
        }
      }

      if (pendingWrites.length === 0) return;

      if (isGuest && !uid) {
        setNotifications((prev) =>
          [...pendingWrites.slice(0, 8), ...prev].sort((a, b) =>
            b.targetDate.localeCompare(a.targetDate)
          )
        );
        return;
      }

      if (!uid) return;
      try {
        const batch = writeBatch(db);
        for (const item of pendingWrites.slice(0, 8)) {
          batch.set(doc(db, 'users', uid, 'notifications', item.id), {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        console.error('Notification sync error:', err);
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [uid, isGuest, profile?.onboardingCompleted, profile?.notificationsEnabled, tasks, events, notifications]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithGoogle();
      trackEvent('login', { method: 'google' });
    } catch (err) {
      showToast('Пријава није успела. Покушајте поново.', 'error');
      throw err;
    }
  }, [showToast]);

  const startGuestMode = useCallback(() => {
    setGuestActive(true);
    setIsGuest(true);
    hydrateFromGuestStorage();
    trackEvent('guest_mode_start');
  }, [hydrateFromGuestStorage]);

  const exitGuestMode = useCallback(() => {
    setGuestActive(false);
    guestHydratedRef.current = false;
    setIsGuest(false);
    setProfileLoaded(false);
    clearInMemoryState();
  }, [clearInMemoryState]);

  const logout = useCallback(async () => {
    if (isGuest && !user) {
      exitGuestMode();
      showToast('Изашли сте из локалног режима.', 'info');
      return;
    }
    await signOutUser();
    showToast('Успешно сте се одјавили.', 'info');
  }, [isGuest, user, exitGuestMode, showToast]);

  const deleteAccount = useCallback(async () => {
    if (isGuest && !uid) {
      clearGuestState();
      guestHydratedRef.current = false;
      setIsGuest(false);
      setProfileLoaded(false);
      clearInMemoryState();
      trackEvent('delete_account', { mode: 'guest' });
      showToast('Локални налог и сви подаци су трајно обрисани.', 'info');
      return;
    }

    if (!uid || !auth.currentUser) return;
    try {
      await ensureRecentSignIn();

      for (const colName of USER_SUBCOLLECTIONS) {
        while (true) {
          const snap = await getDocs(
            query(collection(db, 'users', uid, colName), where('userId', '==', uid), limit(400))
          );
          if (snap.empty) break;
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
          if (snap.size < 400) break;
        }
      }

      await deleteDoc(doc(db, 'users', uid));
      await deleteCurrentAuthUser();

      clearGuestState();
      guestHydratedRef.current = false;
      setIsGuest(false);
      setProfileLoaded(false);
      clearInMemoryState();
      trackEvent('delete_account', { mode: 'google' });
      showToast('Ваш налог и сви подаци су трајно обрисани.', 'info');
    } catch (err) {
      showToast('Брисање налога није завршено. Покушајте поново.', 'error');
      throw err;
    }
  }, [isGuest, uid, clearInMemoryState, showToast]);

  const completeOnboarding = useCallback(
    async ({
      displayName,
      schoolType,
      gradeLevel,
      civicsChoice = 'Грађанско/верска настава',
      customSubjects,
      includeSampleData,
    }: {
      displayName: string;
      schoolType: SchoolType;
      gradeLevel: string;
      civicsChoice?: CivicsOrReligionChoice;
      customSubjects: CustomSubjectInput[];
      includeSampleData: boolean;
    }) => {
      const targetUserId = user?.uid || (isGuest ? 'guest' : null);
      if (!targetUserId) return;

      const cleanName = clampStr(displayName || user?.displayName || 'Ученик', FIELD_LIMITS.displayName);
      const today = todayIso();

      const newProfile: UserProfile = {
        uid: targetUserId,
        displayName: cleanName,
        email: (user?.email || '').slice(0, 200),
        photoURL: (user?.photoURL || '').slice(0, 500),
        schoolType,
        gradeLevel: clampStr(gradeLevel || 'III разред', 40),
        schoolYear: '2026/2027',
        gradingScale: 5,
        semester1End: '2026-12-30',
        semester2Start: '2027-01-18',
        theme: 'light',
        accentColor: '#1B3B6F',
        density: 'compact',
        language: scriptRef.current,
        dateFormat: 'dd.MM.yyyy',
        notificationsEnabled: true,
        onboardingCompleted: true,
        hasSampleData: includeSampleData,
        civicsOrReligionChoice: civicsChoice,
      };

      const validInputs = customSubjects
        .filter((cs) => cs.name.trim().length > 0)
        .slice(0, 40);

      const initialGradeDocs: Grade[] = [];
      const createdSubjects: Subject[] = validInputs.map((cs, idx) => {
        const subjectId = makeId('subj');
        const cleanSubjName = clampStr(cs.name, FIELD_LIMITS.subjectName);
        const isMath = Boolean(
          cs.isMathematics || cleanSubjName.toLowerCase().includes('математика')
        );

        const validInitial = (cs.initialGrades || []).filter(
          (v): v is GradeValue => v >= 1 && v <= 5
        );
        for (const val of validInitial) {
          initialGradeDocs.push({
            id: makeId('grade'),
            userId: targetUserId,
            subjectId,
            chapterId: null,
            programType: 'regular',
            value: val,
            date: today,
            type: 'Усмено одговарање',
            description: 'Почетни унос оцене',
            teacherComment: '',
            isSample: false,
          });
        }

        return {
          id: subjectId,
          userId: targetUserId,
          name: cleanSubjName,
          description: clampStr(cs.description || '', FIELD_LIMITS.subjectDescription),
          color: (cs.color || '#1B3B6F').slice(0, 20),
          countsTowardAverage: cs.countsTowardAverage,
          currentAverage: null,
          gradesCount: 0,
          finalGrade: null,
          archived: false,
          order: idx,
          isMathematics: isMath,
          isSample: false,
        };
      });

      const sample =
        includeSampleData && createdSubjects.length > 0
          ? buildSamplePayload(targetUserId, createdSubjects)
          : null;

      const allCreatedGrades = [...initialGradeDocs, ...(sample ? sample.grades : [])];
      const finalSubjects = createdSubjects.map((s) => {
        const stats = computeSubjectStats(s.id, allCreatedGrades);
        return {
          ...s,
          currentAverage: stats.currentAverage,
          gradesCount: stats.gradesCount,
        };
      });

      if (isGuest && !user) {
        setProfile(newProfile);
        setSubjects(sortSubjects(finalSubjects));
        setGrades(sortGrades(allCreatedGrades));
        setMathChapters(sample ? sortChapters(sample.chapters) : []);
        setTasks(sample ? sortTasks(sample.tasks) : []);
        setNotes(sample ? sortNotes(sample.notes) : []);
        setEvents(sample ? sortEvents(sample.events) : []);
        guestHydratedRef.current = true;
        setProfileLoaded(true);
        trackEvent('sign_up', { method: 'guest' });
        showToast('Профил, предмети и просеци су успешно сачувани локално!');
        return;
      }

      if (!user) return;
      const profilePath = `users/${targetUserId}`;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', targetUserId), {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        for (const s of finalSubjects) {
          batch.set(doc(db, 'users', targetUserId, 'subjects', s.id), {
            ...s,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const g of initialGradeDocs) {
          batch.set(doc(db, 'users', targetUserId, 'grades', g.id), {
            ...g,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (sample) {
          for (const ch of sample.chapters) {
            batch.set(doc(db, 'users', targetUserId, 'mathChapters', ch.id), {
              ...ch,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const g of sample.grades) {
            batch.set(doc(db, 'users', targetUserId, 'grades', g.id), {
              ...g,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const taskItem of sample.tasks) {
            batch.set(doc(db, 'users', targetUserId, 'tasks', taskItem.id), {
              ...taskItem,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const n of sample.notes) {
            batch.set(doc(db, 'users', targetUserId, 'notes', n.id), {
              ...n,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const e of sample.events) {
            batch.set(doc(db, 'users', targetUserId, 'events', e.id), {
              ...e,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }

        await batch.commit();
        trackEvent('sign_up', { method: 'google' });
        showToast('Профил, предмети и просеци су успешно сачувани!');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, profilePath);
      }
    },
    [user, isGuest, showToast]
  );

  const updateProfileSettings = useCallback(
    async (partial: Parameters<GradeBookContextValue['updateProfileSettings']>[0]) => {
      const sanitized: Partial<UserProfile> = { ...partial };
      if (typeof partial.displayName === 'string') {
        sanitized.displayName = clampStr(partial.displayName, FIELD_LIMITS.displayName) || 'Ученик';
      }
      if (typeof partial.gradeLevel === 'string') {
        sanitized.gradeLevel = clampStr(partial.gradeLevel, 40) || 'III разред';
      }
      if (typeof partial.schoolYear === 'string') {
        sanitized.schoolYear = clampStr(partial.schoolYear, 20) || '2026/2027';
      }

      if (isGuest && !uid) {
        setProfile((prev) => (prev ? { ...prev, ...sanitized } : prev));
        showToast('Подешавања су сачувана.');
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        showToast('Подешавања су сачувана.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const addSubject = useCallback(
    async (input: {
      name: string;
      description: string;
      color: string;
      countsTowardAverage: boolean;
      isMathematics?: boolean;
      initialGrades?: GradeValue[];
    }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return '';

      const id = makeId('subj');
      const nextOrder = subjects.length > 0 ? Math.max(...subjects.map((s) => s.order)) + 1 : 0;
      const validInitial = (input.initialGrades || []).filter(
        (v): v is GradeValue => v >= 1 && v <= 5
      );
      const cleanName = clampStr(input.name, FIELD_LIMITS.subjectName);
      const isMath = Boolean(
        input.isMathematics || cleanName.toLowerCase().includes('математика')
      );
      const stats =
        validInitial.length > 0
          ? {
              currentAverage: Number(
                (validInitial.reduce((a, b) => a + b, 0) / validInitial.length).toFixed(2)
              ),
              gradesCount: validInitial.length,
            }
          : { currentAverage: null, gradesCount: 0 };

      const newSubject: Subject = {
        id,
        userId: ownerId,
        name: cleanName,
        description: clampStr(input.description, FIELD_LIMITS.subjectDescription),
        color: input.color.slice(0, 20),
        countsTowardAverage: input.countsTowardAverage,
        currentAverage: stats.currentAverage,
        gradesCount: stats.gradesCount,
        finalGrade: null,
        archived: false,
        order: nextOrder,
        isMathematics: isMath,
        isSample: false,
      };

      const today = todayIso();
      const createdGrades: Grade[] = validInitial.map((val) => ({
        id: makeId('grade'),
        userId: ownerId,
        subjectId: id,
        chapterId: null,
        programType: 'regular',
        value: val,
        date: today,
        type: 'Усмено одговарање',
        description: 'Почетни унос оцене',
        teacherComment: '',
        isSample: false,
      }));

      if (isGuest && !uid) {
        setSubjects((prev) => sortSubjects([...prev, newSubject]));
        if (createdGrades.length > 0) {
          setGrades((prev) => sortGrades([...prev, ...createdGrades]));
        }
        showToast(
          stats.currentAverage !== null
            ? `Предмет „${newSubject.name}“ додат · Просек: ${stats.currentAverage.toFixed(2)}`
            : `Предмет „${newSubject.name}“ је додат.`
        );
        return id;
      }

      if (!uid) return '';
      try {
        if (createdGrades.length === 0) {
          await setDoc(doc(db, 'users', uid, 'subjects', id), {
            ...newSubject,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const batch = writeBatch(db);
          batch.set(doc(db, 'users', uid, 'subjects', id), {
            ...newSubject,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          for (const g of createdGrades) {
            batch.set(doc(db, 'users', uid, 'grades', g.id), {
              ...g,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }
        showToast(
          stats.currentAverage !== null
            ? `Предмет „${newSubject.name}“ додат · Просек: ${stats.currentAverage.toFixed(2)}`
            : `Предмет „${newSubject.name}“ је додат.`
        );
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/subjects/${id}`);
      }
    },
    [uid, isGuest, subjects, showToast]
  );

  const updateSubject = useCallback(
    async (
      subjectId: string,
      partial: Partial<
        Pick<
          Subject,
          'name' | 'description' | 'color' | 'countsTowardAverage' | 'finalGrade' | 'archived' | 'order'
        >
      >
    ) => {
      const sanitized: Partial<Subject> = { ...partial };
      if (typeof partial.name === 'string') {
        sanitized.name = clampStr(partial.name, FIELD_LIMITS.subjectName);
      }
      if (typeof partial.description === 'string') {
        sanitized.description = clampStr(partial.description, FIELD_LIMITS.subjectDescription);
      }

      if (isGuest && !uid) {
        setSubjects((prev) =>
          sortSubjects(prev.map((s) => (s.id === subjectId ? { ...s, ...sanitized } : s)))
        );
        showToast('Предмет је ажуриран.');
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'subjects', subjectId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        showToast('Предмет је ажуриран.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/subjects/${subjectId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const deleteSubject = useCallback(
    async (subjectId: string) => {
      if (isGuest && !uid) {
        setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
        setGrades((prev) => prev.filter((g) => g.subjectId !== subjectId));
        setMathChapters((prev) => prev.filter((ch) => ch.subjectId !== subjectId));
        setTasks((prev) => prev.map((x) => (x.subjectId === subjectId ? { ...x, subjectId: null } : x)));
        setNotes((prev) => prev.map((x) => (x.subjectId === subjectId ? { ...x, subjectId: null } : x)));
        setEvents((prev) => prev.map((x) => (x.subjectId === subjectId ? { ...x, subjectId: null } : x)));
        setTimetable((prev) => prev.map((x) => (x.subjectId === subjectId ? { ...x, subjectId: null } : x)));
        setAbsences((prev) => prev.map((x) => (x.subjectId === subjectId ? { ...x, subjectId: null } : x)));
        showToast('Предмет је обрисан.', 'info');
        return;
      }

      if (!uid) return;
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'users', uid, 'subjects', subjectId));
        for (const g of grades.filter((x) => x.subjectId === subjectId)) {
          batch.delete(doc(db, 'users', uid, 'grades', g.id));
        }
        for (const ch of mathChapters.filter((x) => x.subjectId === subjectId)) {
          batch.delete(doc(db, 'users', uid, 'mathChapters', ch.id));
        }
        for (const taskItem of tasks.filter((x) => x.subjectId === subjectId)) {
          batch.update(doc(db, 'users', uid, 'tasks', taskItem.id), {
            subjectId: null,
            updatedAt: serverTimestamp(),
          });
        }
        for (const n of notes.filter((x) => x.subjectId === subjectId)) {
          batch.update(doc(db, 'users', uid, 'notes', n.id), {
            subjectId: null,
            updatedAt: serverTimestamp(),
          });
        }
        for (const e of events.filter((x) => x.subjectId === subjectId)) {
          batch.update(doc(db, 'users', uid, 'events', e.id), {
            subjectId: null,
            updatedAt: serverTimestamp(),
          });
        }
        for (const tt of timetable.filter((x) => x.subjectId === subjectId)) {
          batch.update(doc(db, 'users', uid, 'timetable', tt.id), {
            subjectId: null,
            updatedAt: serverTimestamp(),
          });
        }
        for (const ab of absences.filter((x) => x.subjectId === subjectId)) {
          batch.update(doc(db, 'users', uid, 'absences', ab.id), {
            subjectId: null,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast('Предмет је обрисан.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/subjects/${subjectId}`);
      }
    },
    [isGuest, uid, grades, mathChapters, tasks, notes, events, timetable, absences, showToast]
  );

  const addMathChapter = useCallback(
    async (input: { subjectId: string; name: string; notes: string; progress?: number }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return '';

      const id = makeId('ch');
      const nextOrder =
        mathChapters.length > 0 ? Math.max(...mathChapters.map((c) => c.order)) + 1 : 0;
      const progress = Math.max(0, Math.min(100, Math.round(input.progress ?? 0)));
      const chapter: MathChapter = {
        id,
        userId: ownerId,
        subjectId: input.subjectId,
        name: clampStr(input.name, FIELD_LIMITS.chapterName),
        notes: clampStr(input.notes, FIELD_LIMITS.chapterNotes),
        progress,
        completed: progress === 100,
        order: nextOrder,
        isSample: false,
      };

      if (isGuest && !uid) {
        setMathChapters((prev) => sortChapters([...prev, chapter]));
        showToast('Поглавље изборног програма је додато.');
        return id;
      }

      if (!uid) return '';
      try {
        await setDoc(doc(db, 'users', uid, 'mathChapters', id), {
          ...chapter,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Поглавље изборног програма је додато.');
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/mathChapters/${id}`);
      }
    },
    [uid, isGuest, mathChapters, showToast]
  );

  const updateMathChapter = useCallback(
    async (
      chapterId: string,
      partial: Partial<Pick<MathChapter, 'name' | 'notes' | 'progress' | 'completed' | 'order'>>
    ) => {
      const sanitized: Partial<MathChapter> = { ...partial };
      if (typeof partial.name === 'string') {
        sanitized.name = clampStr(partial.name, FIELD_LIMITS.chapterName);
      }
      if (typeof partial.notes === 'string') {
        sanitized.notes = clampStr(partial.notes, FIELD_LIMITS.chapterNotes);
      }
      if (typeof partial.progress === 'number') {
        sanitized.progress = Math.max(0, Math.min(100, Math.round(partial.progress)));
      }

      if (isGuest && !uid) {
        setMathChapters((prev) =>
          sortChapters(prev.map((c) => (c.id === chapterId ? { ...c, ...sanitized } : c)))
        );
        showToast('Поглавље је ажурирано.');
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'mathChapters', chapterId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        showToast('Поглавље је ажурирано.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/mathChapters/${chapterId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const deleteMathChapter = useCallback(
    async (chapterId: string) => {
      if (isGuest && !uid) {
        setMathChapters((prev) => prev.filter((c) => c.id !== chapterId));
        setGrades((prev) =>
          prev.map((g) => (g.chapterId === chapterId ? { ...g, chapterId: null } : g))
        );
        showToast('Поглавље је обрисано.', 'info');
        return;
      }

      if (!uid) return;
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'users', uid, 'mathChapters', chapterId));
        for (const g of grades.filter((x) => x.chapterId === chapterId)) {
          batch.update(doc(db, 'users', uid, 'grades', g.id), {
            chapterId: null,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast('Поглавље је обрисано.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/mathChapters/${chapterId}`);
      }
    },
    [isGuest, uid, grades, showToast]
  );

  const addGrade = useCallback(
    async (input: {
      subjectId: string;
      chapterId?: string | null;
      programType?: 'regular' | 'elective';
      value: GradeValue;
      date: string;
      type: GradeType;
      description: string;
      teacherComment: string;
    }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const id = makeId('grade');
      const newGrade: Grade = {
        id,
        userId: ownerId,
        subjectId: input.subjectId,
        chapterId: input.chapterId ?? null,
        programType: input.programType ?? (input.chapterId ? 'elective' : 'regular'),
        value: input.value,
        date: input.date,
        type: input.type,
        description: clampStr(input.description, FIELD_LIMITS.gradeDescription),
        teacherComment: clampStr(input.teacherComment, FIELD_LIMITS.teacherComment),
        isSample: false,
      };
      const nextGrades = sortGrades([...grades, newGrade]);
      const stats = computeSubjectStats(input.subjectId, nextGrades);

      if (isGuest && !uid) {
        setGrades(nextGrades);
        setSubjects((prev) =>
          prev.map((s) =>
            s.id === input.subjectId
              ? { ...s, currentAverage: stats.currentAverage, gradesCount: stats.gradesCount }
              : s
          )
        );
        trackEvent('add_grade', { value: input.value });
        showToast(
          stats.currentAverage !== null
            ? `Оцена ${input.value} сачувана · Просек: ${stats.currentAverage.toFixed(2)}`
            : `Оцена ${input.value} је сачувана.`
        );
        return;
      }

      if (!uid) return;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', uid, 'grades', id), {
          ...newGrade,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (subjects.some((s) => s.id === input.subjectId)) {
          batch.update(doc(db, 'users', uid, 'subjects', input.subjectId), {
            currentAverage: stats.currentAverage,
            gradesCount: stats.gradesCount,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        trackEvent('add_grade', { value: input.value });
        showToast(
          stats.currentAverage !== null
            ? `Оцена ${input.value} сачувана · Просек: ${stats.currentAverage.toFixed(2)}`
            : `Оцена ${input.value} је сачувана.`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/grades/${id}`);
      }
    },
    [uid, isGuest, grades, subjects, showToast]
  );

  const updateGrade = useCallback(
    async (
      gradeId: string,
      partial: Partial<
        Pick<
          Grade,
          'subjectId' | 'chapterId' | 'programType' | 'value' | 'date' | 'type' | 'description' | 'teacherComment'
        >
      >
    ) => {
      const sanitized: Partial<Grade> = { ...partial };
      if (typeof partial.description === 'string') {
        sanitized.description = clampStr(partial.description, FIELD_LIMITS.gradeDescription);
      }
      if (typeof partial.teacherComment === 'string') {
        sanitized.teacherComment = clampStr(partial.teacherComment, FIELD_LIMITS.teacherComment);
      }
      const existingGrade = grades.find((g) => g.id === gradeId);
      const nextGrades = sortGrades(grades.map((g) => (g.id === gradeId ? { ...g, ...sanitized } : g)));
      const affectedSubjectIds = new Set<string>();
      if (existingGrade?.subjectId) affectedSubjectIds.add(existingGrade.subjectId);
      if (partial.subjectId) affectedSubjectIds.add(partial.subjectId);

      if (isGuest && !uid) {
        setGrades(nextGrades);
        setSubjects((prev) =>
          prev.map((s) => {
            if (!affectedSubjectIds.has(s.id)) return s;
            const stats = computeSubjectStats(s.id, nextGrades);
            return { ...s, currentAverage: stats.currentAverage, gradesCount: stats.gradesCount };
          })
        );
        showToast('Оцена и просек предмета су ажурирани.');
        return;
      }

      if (!uid) return;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid, 'grades', gradeId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        for (const sid of affectedSubjectIds) {
          if (subjects.some((s) => s.id === sid)) {
            const stats = computeSubjectStats(sid, nextGrades);
            batch.update(doc(db, 'users', uid, 'subjects', sid), {
              currentAverage: stats.currentAverage,
              gradesCount: stats.gradesCount,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
        showToast('Оцена и просек предмета су ажурирани.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/grades/${gradeId}`);
      }
    },
    [isGuest, uid, grades, subjects, showToast]
  );

  const deleteGrade = useCallback(
    async (gradeId: string) => {
      const existingGrade = grades.find((g) => g.id === gradeId);
      const nextGrades = grades.filter((g) => g.id !== gradeId);

      if (isGuest && !uid) {
        setGrades(nextGrades);
        if (existingGrade) {
          const stats = computeSubjectStats(existingGrade.subjectId, nextGrades);
          setSubjects((prev) =>
            prev.map((s) =>
              s.id === existingGrade.subjectId
                ? { ...s, currentAverage: stats.currentAverage, gradesCount: stats.gradesCount }
                : s
            )
          );
        }
        showToast('Оцена је обрисана.', 'info');
        return;
      }

      if (!uid) return;
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'users', uid, 'grades', gradeId));
        if (existingGrade && subjects.some((s) => s.id === existingGrade.subjectId)) {
          const stats = computeSubjectStats(existingGrade.subjectId, nextGrades);
          batch.update(doc(db, 'users', uid, 'subjects', existingGrade.subjectId), {
            currentAverage: stats.currentAverage,
            gradesCount: stats.gradesCount,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast('Оцена је обрисана.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/grades/${gradeId}`);
      }
    },
    [isGuest, uid, grades, subjects, showToast]
  );

  const addTask = useCallback(
    async (input: {
      subjectId: string | null;
      title: string;
      category: TaskCategory;
      description: string;
      deadline: string;
      priority: TaskPriority;
      status: TaskStatus;
    }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const id = makeId('task');
      const taskItem: Task = {
        id,
        userId: ownerId,
        subjectId: input.subjectId || null,
        title: clampStr(input.title, FIELD_LIMITS.taskTitle),
        category: input.category,
        description: clampStr(input.description, FIELD_LIMITS.taskDescription),
        deadline: input.deadline,
        priority: input.priority,
        status: input.status,
        isSample: false,
      };

      if (isGuest && !uid) {
        setTasks((prev) => sortTasks([...prev, taskItem]));
        showToast('Обавеза је додата.');
        return;
      }

      if (!uid) return;
      try {
        await setDoc(doc(db, 'users', uid, 'tasks', id), {
          ...taskItem,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Обавеза је додата.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tasks/${id}`);
      }
    },
    [uid, isGuest, showToast]
  );

  const updateTask = useCallback(
    async (
      taskId: string,
      partial: Partial<
        Pick<Task, 'subjectId' | 'title' | 'category' | 'description' | 'deadline' | 'priority' | 'status'>
      >
    ) => {
      const sanitized: Partial<Task> = { ...partial };
      if (typeof partial.title === 'string') {
        sanitized.title = clampStr(partial.title, FIELD_LIMITS.taskTitle);
      }
      if (typeof partial.description === 'string') {
        sanitized.description = clampStr(partial.description, FIELD_LIMITS.taskDescription);
      }

      if (isGuest && !uid) {
        setTasks((prev) =>
          sortTasks(prev.map((item) => (item.id === taskId ? { ...item, ...sanitized } : item)))
        );
        showToast('Обавеза је ажурирана.');
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        showToast('Обавеза је ажурирана.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/tasks/${taskId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (isGuest && !uid) {
        setTasks((prev) => prev.filter((item) => item.id !== taskId));
        showToast('Обавеза је обрисана.', 'info');
        return;
      }

      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
        showToast('Обавеза је обрисана.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/tasks/${taskId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const addNote = useCallback(
    async (input: { subjectId: string | null; title: string; content: string; pinned?: boolean }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const id = makeId('note');
      const noteItem: Note = {
        id,
        userId: ownerId,
        subjectId: input.subjectId || null,
        title: clampStr(input.title, FIELD_LIMITS.noteTitle),
        content: clampStr(input.content, FIELD_LIMITS.noteContent),
        pinned: Boolean(input.pinned),
        isSample: false,
      };

      if (isGuest && !uid) {
        setNotes((prev) => sortNotes([...prev, noteItem]));
        showToast('Белешка је сачувана.');
        return;
      }

      if (!uid) return;
      try {
        await setDoc(doc(db, 'users', uid, 'notes', id), {
          ...noteItem,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Белешка је сачувана.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/notes/${id}`);
      }
    },
    [uid, isGuest, showToast]
  );

  const updateNote = useCallback(
    async (noteId: string, partial: Partial<Pick<Note, 'subjectId' | 'title' | 'content' | 'pinned'>>) => {
      const sanitized: Partial<Note> = { ...partial };
      if (typeof partial.title === 'string') {
        sanitized.title = clampStr(partial.title, FIELD_LIMITS.noteTitle);
      }
      if (typeof partial.content === 'string') {
        sanitized.content = clampStr(partial.content, FIELD_LIMITS.noteContent);
      }

      if (isGuest && !uid) {
        setNotes((prev) =>
          sortNotes(prev.map((n) => (n.id === noteId ? { ...n, ...sanitized } : n)))
        );
        showToast('Белешка је измењена.');
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'notes', noteId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        showToast('Белешка је измењена.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notes/${noteId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (isGuest && !uid) {
        setNotes((prev) => prev.filter((n) => n.id !== noteId));
        showToast('Белешка је обрисана.', 'info');
        return;
      }

      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
        showToast('Белешка је обрисана.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/notes/${noteId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const addEvent = useCallback(
    async (input: {
      subjectId: string | null;
      title: string;
      type: EventType;
      date: string;
      time: string;
      description: string;
    }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const id = makeId('ev');
      const eventItem: CalendarEvent = {
        id,
        userId: ownerId,
        subjectId: input.subjectId || null,
        title: clampStr(input.title, FIELD_LIMITS.eventTitle),
        type: input.type,
        date: input.date,
        time: clampStr(input.time, FIELD_LIMITS.eventTime),
        description: clampStr(input.description, FIELD_LIMITS.eventDescription),
        isSample: false,
      };

      if (isGuest && !uid) {
        setEvents((prev) => sortEvents([...prev, eventItem]));
        showToast('Догађај је додат у календар.');
        return;
      }

      if (!uid) return;
      try {
        await setDoc(doc(db, 'users', uid, 'events', id), {
          ...eventItem,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Догађај је додат у календар.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/events/${id}`);
      }
    },
    [uid, isGuest, showToast]
  );

  const updateEvent = useCallback(
    async (
      eventId: string,
      partial: Partial<Pick<CalendarEvent, 'subjectId' | 'title' | 'type' | 'date' | 'time' | 'description'>>
    ) => {
      const sanitized: Partial<CalendarEvent> = { ...partial };
      if (typeof partial.title === 'string') {
        sanitized.title = clampStr(partial.title, FIELD_LIMITS.eventTitle);
      }
      if (typeof partial.time === 'string') {
        sanitized.time = clampStr(partial.time, FIELD_LIMITS.eventTime);
      }
      if (typeof partial.description === 'string') {
        sanitized.description = clampStr(partial.description, FIELD_LIMITS.eventDescription);
      }

      if (isGuest && !uid) {
        setEvents((prev) =>
          sortEvents(prev.map((e) => (e.id === eventId ? { ...e, ...sanitized } : e)))
        );
        showToast('Догађај је измењен.');
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'events', eventId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        showToast('Догађај је измењен.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/events/${eventId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      if (isGuest && !uid) {
        setEvents((prev) => prev.filter((e) => e.id !== eventId));
        showToast('Догађај је обрисан.', 'info');
        return;
      }

      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'events', eventId));
        showToast('Догађај је обрисан.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/events/${eventId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (isGuest && !uid) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
        );
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'notifications', notificationId), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications/${notificationId}`);
      }
    },
    [isGuest, uid]
  );

  const dismissNotification = useCallback(
    async (notificationId: string) => {
      if (isGuest && !uid) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? { ...n, read: true, dismissed: true } : n))
        );
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'notifications', notificationId), {
          read: true,
          dismissed: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications/${notificationId}`);
      }
    },
    [isGuest, uid]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;

    if (isGuest && !uid) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      return;
    }

    if (!uid) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'users', uid, 'notifications', n.id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications`);
    }
  }, [isGuest, uid, notifications]);

  const setScript = useCallback(
    async (lang: SerbianScript) => {
      setLocalScript(lang);
      try {
        localStorage.setItem('gb_script', lang);
      } catch {
        // Ignore storage error
      }
      trackEvent('script_change', { script: lang });

      if (isGuest && !uid) {
        setProfile((prev) => (prev ? { ...prev, language: lang } : prev));
        return;
      }

      if (!uid || !profile) return;
      try {
        await updateDoc(doc(db, 'users', uid), {
          language: lang,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isGuest, uid, profile]
  );

  const upsertTimetableEntry = useCallback(
    async (input: {
      id?: string;
      shift: TimetableShift;
      dayOfWeek: number;
      period: number;
      subjectId: string | null;
      customTitle: string;
      room: string;
      startTime: string;
      endTime: string;
    }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const existing =
        (input.id ? timetable.find((x) => x.id === input.id) : undefined) ||
        timetable.find(
          (x) => x.shift === input.shift && x.dayOfWeek === input.dayOfWeek && x.period === input.period
        );
      const dayOfWeek = Math.max(1, Math.min(6, Math.round(input.dayOfWeek)));
      const period = Math.max(1, Math.min(8, Math.round(input.period)));
      const cleanCustom = clampStr(input.customTitle, FIELD_LIMITS.timetableCustomTitle);
      const cleanRoom = clampStr(input.room, FIELD_LIMITS.timetableRoom);
      const cleanStart = clampStr(input.startTime, FIELD_LIMITS.timetableTime);
      const cleanEnd = clampStr(input.endTime, FIELD_LIMITS.timetableTime);

      if (isGuest && !uid) {
        if (existing) {
          setTimetable((prev) =>
            sortTimetable(
              prev.map((x) =>
                x.id === existing.id
                  ? {
                      ...x,
                      shift: input.shift,
                      dayOfWeek,
                      period,
                      subjectId: input.subjectId || null,
                      customTitle: cleanCustom,
                      room: cleanRoom,
                      startTime: cleanStart,
                      endTime: cleanEnd,
                    }
                  : x
              )
            )
          );
          showToast('Час у распореду је ажуриран.');
        } else {
          const id = makeId('tt');
          setTimetable((prev) =>
            sortTimetable([
              ...prev,
              {
                id,
                userId: ownerId,
                shift: input.shift,
                dayOfWeek,
                period,
                subjectId: input.subjectId || null,
                customTitle: cleanCustom,
                room: cleanRoom,
                startTime: cleanStart,
                endTime: cleanEnd,
              },
            ])
          );
          showToast('Час је додат у распоред.');
        }
        return;
      }

      if (!uid) return;
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', uid, 'timetable', existing.id), {
            shift: input.shift,
            dayOfWeek,
            period,
            subjectId: input.subjectId || null,
            customTitle: cleanCustom,
            room: cleanRoom,
            startTime: cleanStart,
            endTime: cleanEnd,
            updatedAt: serverTimestamp(),
          });
          showToast('Час у распореду је ажуриран.');
        } else {
          const id = makeId('tt');
          await setDoc(doc(db, 'users', uid, 'timetable', id), {
            id,
            userId: uid,
            shift: input.shift,
            dayOfWeek,
            period,
            subjectId: input.subjectId || null,
            customTitle: cleanCustom,
            room: cleanRoom,
            startTime: cleanStart,
            endTime: cleanEnd,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          showToast('Час је додат у распоред.');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/timetable`);
      }
    },
    [uid, isGuest, timetable, showToast]
  );

  const deleteTimetableEntry = useCallback(
    async (entryId: string) => {
      if (isGuest && !uid) {
        setTimetable((prev) => prev.filter((x) => x.id !== entryId));
        showToast('Час је уклоњен из распореда.', 'info');
        return;
      }

      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'timetable', entryId));
        showToast('Час је уклоњен из распореда.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/timetable/${entryId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const copyTimetableShift = useCallback(
    async (fromShift: TimetableShift, toShift: TimetableShift) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId || fromShift === toShift) return;
      const source = timetable.filter((x) => x.shift === fromShift);
      if (source.length === 0) {
        showToast('Нема унетих часова за копирање.', 'info');
        return;
      }

      const defaultTimesPre = [
        ['08:00', '08:45'],
        ['08:50', '09:35'],
        ['09:55', '10:40'],
        ['10:45', '11:30'],
        ['11:40', '12:25'],
        ['12:30', '13:15'],
        ['13:20', '14:05'],
        ['14:10', '14:55'],
      ];
      const defaultTimesPop = [
        ['14:00', '14:45'],
        ['14:50', '15:35'],
        ['15:55', '16:40'],
        ['16:45', '17:30'],
        ['17:40', '18:25'],
        ['18:30', '19:15'],
        ['19:20', '20:05'],
        ['20:10', '20:55'],
      ];
      const times = toShift === 'Преподне' ? defaultTimesPre : defaultTimesPop;
      const copied: TimetableEntry[] = source.map((item) => {
        const pair = times[item.period - 1] || ['', ''];
        return {
          id: makeId('tt'),
          userId: ownerId,
          shift: toShift,
          dayOfWeek: item.dayOfWeek,
          period: item.period,
          subjectId: item.subjectId,
          customTitle: item.customTitle,
          room: item.room,
          startTime: pair[0],
          endTime: pair[1],
        };
      });

      if (isGuest && !uid) {
        setTimetable((prev) =>
          sortTimetable([...prev.filter((x) => x.shift !== toShift), ...copied])
        );
        showToast('Распоред је копиран у другу смену.');
        return;
      }

      if (!uid) return;
      const existingTarget = timetable.filter((x) => x.shift === toShift);
      try {
        const batch = writeBatch(db);
        for (const item of existingTarget) {
          batch.delete(doc(db, 'users', uid, 'timetable', item.id));
        }
        for (const item of copied) {
          batch.set(doc(db, 'users', uid, 'timetable', item.id), {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast('Распоред је копиран у другу смену.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/timetable`);
      }
    },
    [uid, isGuest, timetable, showToast]
  );

  const addAbsence = useCallback(
    async (input: {
      date: string;
      subjectId: string | null;
      lessonCount: number;
      status: AbsenceStatus;
      reason: string;
    }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const id = makeId('abs');
      const lessonCount = Math.max(1, Math.min(10, Math.round(input.lessonCount)));
      const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : todayIso();
      const absence: Absence = {
        id,
        userId: ownerId,
        date,
        subjectId: input.subjectId || null,
        lessonCount,
        status: input.status,
        reason: clampStr(input.reason, FIELD_LIMITS.absenceReason),
      };

      if (isGuest && !uid) {
        setAbsences((prev) => sortAbsences([...prev, absence]));
        showToast('Изостанак је забележен.');
        return;
      }

      if (!uid) return;
      try {
        await setDoc(doc(db, 'users', uid, 'absences', id), {
          ...absence,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Изостанак је забележен.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/absences/${id}`);
      }
    },
    [uid, isGuest, showToast]
  );

  const updateAbsence = useCallback(
    async (
      absenceId: string,
      partial: Partial<Pick<Absence, 'date' | 'subjectId' | 'lessonCount' | 'status' | 'reason'>>
    ) => {
      const sanitized: Partial<Absence> = { ...partial };
      if (typeof partial.lessonCount === 'number') {
        sanitized.lessonCount = Math.max(1, Math.min(10, Math.round(partial.lessonCount)));
      }
      if (typeof partial.reason === 'string') {
        sanitized.reason = clampStr(partial.reason, FIELD_LIMITS.absenceReason);
      }

      if (isGuest && !uid) {
        setAbsences((prev) =>
          sortAbsences(prev.map((a) => (a.id === absenceId ? { ...a, ...sanitized } : a)))
        );
        showToast('Статус изостанка је ажуриран.');
        return;
      }

      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'absences', absenceId), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        showToast('Статус изостанка је ажуриран.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/absences/${absenceId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const deleteAbsence = useCallback(
    async (absenceId: string) => {
      if (isGuest && !uid) {
        setAbsences((prev) => prev.filter((a) => a.id !== absenceId));
        showToast('Изостанак је обрисан.', 'info');
        return;
      }

      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'absences', absenceId));
        showToast('Изостанак је обрисан.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/absences/${absenceId}`);
      }
    },
    [isGuest, uid, showToast]
  );

  const saveEnrollmentPlan = useCallback(
    async (input: {
      mode: EnrollmentMode;
      primaryAvg6: number;
      primaryAvg7: number;
      primaryAvg8: number;
      serbianPoints: number;
      mathPoints: number;
      electivePoints: number;
      electiveSubject: string;
      highAvg1: number;
      highAvg2: number;
      highAvg3: number;
      highAvg4: number;
      entrancePoints: number;
      targetThreshold: number;
    }) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const planId = 'default';
      const clampNum = (v: number, min: number, max: number) =>
        Math.max(min, Math.min(max, Number.isFinite(v) ? Number(v.toFixed(2)) : 0));
      const payload = {
        mode: input.mode,
        primaryAvg6: clampNum(input.primaryAvg6, 0, 5),
        primaryAvg7: clampNum(input.primaryAvg7, 0, 5),
        primaryAvg8: clampNum(input.primaryAvg8, 0, 5),
        serbianPoints: clampNum(input.serbianPoints, 0, 14),
        mathPoints: clampNum(input.mathPoints, 0, 14),
        electivePoints: clampNum(input.electivePoints, 0, 12),
        electiveSubject: clampStr(input.electiveSubject, FIELD_LIMITS.electiveSubject),
        highAvg1: clampNum(input.highAvg1, 0, 5),
        highAvg2: clampNum(input.highAvg2, 0, 5),
        highAvg3: clampNum(input.highAvg3, 0, 5),
        highAvg4: clampNum(input.highAvg4, 0, 5),
        entrancePoints: clampNum(input.entrancePoints, 0, 60),
        targetThreshold: clampNum(input.targetThreshold, 0, 100),
      };

      if (isGuest && !uid) {
        setEnrollmentPlan({
          id: planId,
          userId: ownerId,
          ...payload,
        });
        showToast('Прорачун поена за упис је сачуван.');
        return;
      }

      if (!uid) return;
      try {
        if (enrollmentPlan) {
          await updateDoc(doc(db, 'users', uid, 'enrollment', planId), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', uid, 'enrollment', planId), {
            id: planId,
            userId: uid,
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showToast('Прорачун поена за упис је сачуван.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/enrollment/${planId}`);
      }
    },
    [uid, isGuest, enrollmentPlan, showToast]
  );

  const removeSampleData = useCallback(async () => {
    const removedGradeIds = new Set(grades.filter((x) => x.isSample).map((x) => x.id));
    const removedSubIds = new Set(subjects.filter((x) => x.isSample).map((x) => x.id));
    const remainingGrades = grades.filter((x) => !removedGradeIds.has(x.id));

    if (isGuest && !uid) {
      setGrades(remainingGrades);
      setMathChapters((prev) => prev.filter((x) => !x.isSample));
      setTasks((prev) => prev.filter((x) => !x.isSample));
      setNotes((prev) => prev.filter((x) => !x.isSample));
      setEvents((prev) => prev.filter((x) => !x.isSample));
      setSubjects((prev) =>
        prev
          .filter((x) => !removedSubIds.has(x.id))
          .map((s) => {
            const stats = computeSubjectStats(s.id, remainingGrades);
            return { ...s, currentAverage: stats.currentAverage, gradesCount: stats.gradesCount };
          })
      );
      setProfile((prev) => (prev ? { ...prev, hasSampleData: false } : prev));
      showToast('Пример података је уклоњен.', 'info');
      return;
    }

    if (!uid) return;
    try {
      const batch = writeBatch(db);
      for (const gid of removedGradeIds) {
        batch.delete(doc(db, 'users', uid, 'grades', gid));
      }
      for (const ch of mathChapters.filter((x) => x.isSample)) {
        batch.delete(doc(db, 'users', uid, 'mathChapters', ch.id));
      }
      for (const taskItem of tasks.filter((x) => x.isSample)) {
        batch.delete(doc(db, 'users', uid, 'tasks', taskItem.id));
      }
      for (const n of notes.filter((x) => x.isSample)) {
        batch.delete(doc(db, 'users', uid, 'notes', n.id));
      }
      for (const e of events.filter((x) => x.isSample)) {
        batch.delete(doc(db, 'users', uid, 'events', e.id));
      }
      for (const sid of removedSubIds) {
        batch.delete(doc(db, 'users', uid, 'subjects', sid));
      }
      for (const s of subjects.filter((x) => !removedSubIds.has(x.id))) {
        const stats = computeSubjectStats(s.id, remainingGrades);
        batch.update(doc(db, 'users', uid, 'subjects', s.id), {
          currentAverage: stats.currentAverage,
          gradesCount: stats.gradesCount,
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(doc(db, 'users', uid), {
        hasSampleData: false,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast('Пример података је уклоњен.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, [isGuest, uid, grades, mathChapters, tasks, notes, events, subjects, showToast]);

  const addSampleData = useCallback(async () => {
    const ownerId = uid || (isGuest ? 'guest' : null);
    if (!ownerId || subjects.length === 0) return;

    const sample = buildSamplePayload(ownerId, subjects);
    const nextGrades = sortGrades([...grades, ...sample.grades]);
    const affected = new Set(sample.grades.map((g) => g.subjectId));

    if (isGuest && !uid) {
      setMathChapters((prev) => sortChapters([...prev, ...sample.chapters]));
      setGrades(nextGrades);
      setSubjects((prev) =>
        prev.map((s) => {
          if (!affected.has(s.id)) return s;
          const stats = computeSubjectStats(s.id, nextGrades);
          return { ...s, currentAverage: stats.currentAverage, gradesCount: stats.gradesCount };
        })
      );
      setTasks((prev) => sortTasks([...prev, ...sample.tasks]));
      setNotes((prev) => sortNotes([...prev, ...sample.notes]));
      setEvents((prev) => sortEvents([...prev, ...sample.events]));
      setProfile((prev) => (prev ? { ...prev, hasSampleData: true } : prev));
      showToast('Учитани су пример подаци за преглед.');
      return;
    }

    if (!uid) return;
    try {
      const batch = writeBatch(db);
      for (const ch of sample.chapters) {
        batch.set(doc(db, 'users', uid, 'mathChapters', ch.id), {
          ...ch,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const g of sample.grades) {
        batch.set(doc(db, 'users', uid, 'grades', g.id), {
          ...g,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const sid of affected) {
        if (subjects.some((s) => s.id === sid)) {
          const stats = computeSubjectStats(sid, nextGrades);
          batch.update(doc(db, 'users', uid, 'subjects', sid), {
            currentAverage: stats.currentAverage,
            gradesCount: stats.gradesCount,
            updatedAt: serverTimestamp(),
          });
        }
      }
      for (const taskItem of sample.tasks) {
        batch.set(doc(db, 'users', uid, 'tasks', taskItem.id), {
          ...taskItem,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const n of sample.notes) {
        batch.set(doc(db, 'users', uid, 'notes', n.id), {
          ...n,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const e of sample.events) {
        batch.set(doc(db, 'users', uid, 'events', e.id), {
          ...e,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(doc(db, 'users', uid), {
        hasSampleData: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast('Учитани су пример подаци за преглед.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, [uid, isGuest, subjects, grades, showToast]);

  const resetAllData = useCallback(async () => {
    const ownerId = uid || (isGuest ? 'guest' : null);
    if (!ownerId) return;

    const catalogDefaults = getSuggestedCatalogFor(
      profile?.schoolType || 'Средња школа',
      profile?.gradeLevel || 'III разред'
    );
    const defaultSubjects: Subject[] = catalogDefaults.map((b, idx) => ({
      id: makeId('subj'),
      userId: ownerId,
      name: b.name,
      description: b.description,
      color: b.color,
      countsTowardAverage: b.countsTowardAverage,
      currentAverage: null,
      gradesCount: 0,
      finalGrade: null,
      archived: false,
      order: idx,
      isMathematics: b.isMathematics,
      isSample: false,
    }));

    if (isGuest && !uid) {
      setGrades([]);
      setMathChapters([]);
      setTasks([]);
      setNotes([]);
      setEvents([]);
      setNotifications([]);
      setTimetable([]);
      setAbsences([]);
      setEnrollmentPlan(null);
      setSubjects(defaultSubjects);
      setProfile((prev) => (prev ? { ...prev, hasSampleData: false } : prev));
      syncedNotifKeysRef.current.clear();
      showToast('Сви подаци су ресетовани на почетно стање.', 'info');
      return;
    }

    if (!uid) return;
    try {
      for (const colName of USER_SUBCOLLECTIONS) {
        const snap = await getDocs(
          query(collection(db, 'users', uid, colName), where('userId', '==', uid), limit(500))
        );
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      }

      const batch = writeBatch(db);
      defaultSubjects.forEach((s) => {
        batch.set(doc(db, 'users', uid, 'subjects', s.id), {
          ...s,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      batch.update(doc(db, 'users', uid), {
        hasSampleData: false,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      syncedNotifKeysRef.current.clear();
      showToast('Сви подаци су ресетовани на почетно стање.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, [uid, isGuest, profile?.schoolType, profile?.gradeLevel, showToast]);

  const importJsonData = useCallback(
    async (rawJson: string) => {
      const ownerId = uid || (isGuest ? 'guest' : null);
      if (!ownerId) return;

      const parsed = JSON.parse(rawJson);
      if (!parsed || !Array.isArray(parsed.subjects)) {
        throw new Error('Неисправан формат JSON фајла.');
      }

      const subjectIdMap = new Map<string, string>();
      const parsedSubjects = parsed.subjects.slice(0, 50);
      parsedSubjects.forEach((s: { id: string }) => {
        subjectIdMap.set(s.id, makeId('subj'));
      });

      const chapterIdMap = new Map<string, string>();
      const newChapters: MathChapter[] = [];
      if (Array.isArray(parsed.mathChapters)) {
        for (const ch of parsed.mathChapters.slice(0, 80)) {
          const mappedSub = subjectIdMap.get(ch.subjectId);
          if (!mappedSub) continue;
          const newId = makeId('ch');
          chapterIdMap.set(ch.id, newId);
          newChapters.push({
            id: newId,
            userId: ownerId,
            subjectId: mappedSub,
            name: clampStr(String(ch.name || 'Поглавље'), FIELD_LIMITS.chapterName),
            notes: clampStr(String(ch.notes || ''), FIELD_LIMITS.chapterNotes),
            progress: Math.max(0, Math.min(100, Math.round(Number(ch.progress || 0)))),
            completed: Boolean(ch.completed),
            order: typeof ch.order === 'number' ? Math.max(0, Math.round(ch.order)) : 0,
            isSample: false,
          });
        }
      }

      const newGrades: Grade[] = [];
      if (Array.isArray(parsed.grades)) {
        for (const g of parsed.grades.slice(0, 150)) {
          const mappedSub = subjectIdMap.get(g.subjectId);
          if (!mappedSub) continue;
          const val = Math.max(1, Math.min(5, Math.round(Number(g.value || 5)))) as GradeValue;
          newGrades.push({
            id: makeId('grade'),
            userId: ownerId,
            subjectId: mappedSub,
            chapterId: g.chapterId ? chapterIdMap.get(g.chapterId) ?? null : null,
            programType: g.programType === 'elective' ? 'elective' : 'regular',
            value: val,
            date: /^\d{4}-\d{2}-\d{2}$/.test(String(g.date)) ? g.date : todayIso(),
            type: g.type || 'Остало',
            description: clampStr(String(g.description || ''), FIELD_LIMITS.gradeDescription),
            teacherComment: clampStr(String(g.teacherComment || ''), FIELD_LIMITS.teacherComment),
            isSample: false,
          });
        }
      }

      const newSubjects: Subject[] = parsedSubjects.map((s: Record<string, unknown>) => {
        const newId = subjectIdMap.get(String(s.id))!;
        const stats = computeSubjectStats(newId, newGrades);
        const fg = Number(s.finalGrade);
        return {
          id: newId,
          userId: ownerId,
          name: clampStr(String(s.name || 'Предмет'), FIELD_LIMITS.subjectName),
          description: clampStr(String(s.description || ''), FIELD_LIMITS.subjectDescription),
          color: String(s.color || '#1B3B6F').slice(0, 20),
          countsTowardAverage: Boolean(s.countsTowardAverage ?? true),
          currentAverage: stats.currentAverage,
          gradesCount: stats.gradesCount,
          finalGrade: fg >= 1 && fg <= 5 ? (Math.round(fg) as GradeValue) : null,
          archived: Boolean(s.archived),
          order: typeof s.order === 'number' ? Math.max(0, Math.round(s.order)) : 0,
          isMathematics: Boolean(s.isMathematics),
          isSample: false,
        };
      });

      const newTasks: Task[] = [];
      if (Array.isArray(parsed.tasks)) {
        for (const taskRaw of parsed.tasks.slice(0, 100)) {
          newTasks.push({
            id: makeId('task'),
            userId: ownerId,
            subjectId: taskRaw.subjectId ? subjectIdMap.get(taskRaw.subjectId) ?? null : null,
            title: clampStr(String(taskRaw.title || 'Обавеза'), FIELD_LIMITS.taskTitle),
            category: taskRaw.category || 'Остало',
            description: clampStr(String(taskRaw.description || ''), FIELD_LIMITS.taskDescription),
            deadline: /^\d{4}-\d{2}-\d{2}$/.test(String(taskRaw.deadline))
              ? taskRaw.deadline
              : todayIso(),
            priority: taskRaw.priority || 'Средњи',
            status: taskRaw.status || 'Није започето',
            isSample: false,
          });
        }
      }

      const newNotes: Note[] = [];
      if (Array.isArray(parsed.notes)) {
        for (const n of parsed.notes.slice(0, 80)) {
          newNotes.push({
            id: makeId('note'),
            userId: ownerId,
            subjectId: n.subjectId ? subjectIdMap.get(n.subjectId) ?? null : null,
            title: clampStr(String(n.title || 'Белешка'), FIELD_LIMITS.noteTitle),
            content: clampStr(String(n.content || ''), FIELD_LIMITS.noteContent),
            pinned: Boolean(n.pinned),
            isSample: false,
          });
        }
      }

      const newEvents: CalendarEvent[] = [];
      if (Array.isArray(parsed.events)) {
        for (const e of parsed.events.slice(0, 80)) {
          newEvents.push({
            id: makeId('ev'),
            userId: ownerId,
            subjectId: e.subjectId ? subjectIdMap.get(e.subjectId) ?? null : null,
            title: clampStr(String(e.title || 'Догађај'), FIELD_LIMITS.eventTitle),
            type: e.type || 'Лични догађај',
            date: /^\d{4}-\d{2}-\d{2}$/.test(String(e.date)) ? e.date : todayIso(),
            time: clampStr(String(e.time || ''), FIELD_LIMITS.eventTime),
            description: clampStr(String(e.description || ''), FIELD_LIMITS.eventDescription),
            isSample: false,
          });
        }
      }

      if (isGuest && !uid) {
        setSubjects((prev) => sortSubjects([...prev, ...newSubjects]));
        setMathChapters((prev) => sortChapters([...prev, ...newChapters]));
        setGrades((prev) => sortGrades([...prev, ...newGrades]));
        setTasks((prev) => sortTasks([...prev, ...newTasks]));
        setNotes((prev) => sortNotes([...prev, ...newNotes]));
        setEvents((prev) => sortEvents([...prev, ...newEvents]));
        showToast('Подаци су успешно увезени.');
        return;
      }

      if (!uid) return;
      try {
        const ops: Array<(batch: WriteBatch) => void> = [];
        for (const s of newSubjects) {
          ops.push((batch) =>
            batch.set(doc(db, 'users', uid, 'subjects', s.id), {
              ...s,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
        for (const ch of newChapters) {
          ops.push((batch) =>
            batch.set(doc(db, 'users', uid, 'mathChapters', ch.id), {
              ...ch,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
        for (const g of newGrades) {
          ops.push((batch) =>
            batch.set(doc(db, 'users', uid, 'grades', g.id), {
              ...g,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
        for (const taskItem of newTasks) {
          ops.push((batch) =>
            batch.set(doc(db, 'users', uid, 'tasks', taskItem.id), {
              ...taskItem,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
        for (const n of newNotes) {
          ops.push((batch) =>
            batch.set(doc(db, 'users', uid, 'notes', n.id), {
              ...n,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
        for (const e of newEvents) {
          ops.push((batch) =>
            batch.set(doc(db, 'users', uid, 'events', e.id), {
              ...e,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
        await commitBatchedOps(ops);
        showToast('Подаци су успешно увезени.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [uid, isGuest, showToast]
  );

  const value = useMemo<GradeBookContextValue>(
    () => ({
      authReady,
      user,
      isGuest,
      profile,
      profileLoaded,
      dataLoading,
      subjects,
      mathChapters,
      grades,
      tasks,
      notes,
      events,
      notifications,
      timetable,
      absences,
      enrollmentPlan,
      script,
      t,
      setScript,
      toasts,
      showToast,
      dismissToast,
      loginWithGoogle,
      startGuestMode,
      exitGuestMode,
      logout,
      deleteAccount,
      completeOnboarding,
      updateProfileSettings,
      addSubject,
      updateSubject,
      deleteSubject,
      addMathChapter,
      updateMathChapter,
      deleteMathChapter,
      addGrade,
      updateGrade,
      deleteGrade,
      addTask,
      updateTask,
      deleteTask,
      addNote,
      updateNote,
      deleteNote,
      addEvent,
      updateEvent,
      deleteEvent,
      upsertTimetableEntry,
      deleteTimetableEntry,
      copyTimetableShift,
      addAbsence,
      updateAbsence,
      deleteAbsence,
      saveEnrollmentPlan,
      markNotificationRead,
      dismissNotification,
      markAllNotificationsRead,
      removeSampleData,
      addSampleData,
      resetAllData,
      importJsonData,
    }),
    [
      authReady,
      user,
      isGuest,
      profile,
      profileLoaded,
      dataLoading,
      subjects,
      mathChapters,
      grades,
      tasks,
      notes,
      events,
      notifications,
      timetable,
      absences,
      enrollmentPlan,
      script,
      t,
      setScript,
      toasts,
      showToast,
      dismissToast,
      loginWithGoogle,
      startGuestMode,
      exitGuestMode,
      logout,
      deleteAccount,
      completeOnboarding,
      updateProfileSettings,
      addSubject,
      updateSubject,
      deleteSubject,
      addMathChapter,
      updateMathChapter,
      deleteMathChapter,
      addGrade,
      updateGrade,
      deleteGrade,
      addTask,
      updateTask,
      deleteTask,
      addNote,
      updateNote,
      deleteNote,
      addEvent,
      updateEvent,
      deleteEvent,
      upsertTimetableEntry,
      deleteTimetableEntry,
      copyTimetableShift,
      addAbsence,
      updateAbsence,
      deleteAbsence,
      saveEnrollmentPlan,
      markNotificationRead,
      dismissNotification,
      markAllNotificationsRead,
      removeSampleData,
      addSampleData,
      resetAllData,
      importJsonData,
    ]
  );

  return <GradeBookContext.Provider value={value}>{children}</GradeBookContext.Provider>;
};

export function useGradeBook() {
  const ctx = useContext(GradeBookContext);
  if (!ctx) throw new Error('useGradeBook must be used inside GradeBookProvider');
  return ctx;
}
