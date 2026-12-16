import type {
  Absence,
  CalendarEvent,
  EnrollmentPlan,
  Grade,
  MathChapter,
  Note,
  NotificationItem,
  Subject,
  Task,
  TimetableEntry,
  UserProfile,
} from '../types/gradebook';

const GUEST_ACTIVE_KEY = 'gb_guest_active_v1';
const GUEST_DATA_KEY = 'gb_guest_data_v1';

export interface GuestState {
  profile: UserProfile | null;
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
}

export function emptyGuestState(): GuestState {
  return {
    profile: null,
    subjects: [],
    mathChapters: [],
    grades: [],
    tasks: [],
    notes: [],
    events: [],
    notifications: [],
    timetable: [],
    absences: [],
    enrollmentPlan: null,
  };
}

export function isGuestActive(): boolean {
  try {
    return localStorage.getItem(GUEST_ACTIVE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setGuestActive(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(GUEST_ACTIVE_KEY, '1');
    } else {
      localStorage.removeItem(GUEST_ACTIVE_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

export function loadGuestState(): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_DATA_KEY);
    if (!raw) return emptyGuestState();
    const parsed = JSON.parse(raw) as Partial<GuestState>;
    return {
      profile: parsed.profile ?? null,
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
      mathChapters: Array.isArray(parsed.mathChapters) ? parsed.mathChapters : [],
      grades: Array.isArray(parsed.grades) ? parsed.grades : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      timetable: Array.isArray(parsed.timetable) ? parsed.timetable : [],
      absences: Array.isArray(parsed.absences) ? parsed.absences : [],
      enrollmentPlan: parsed.enrollmentPlan ?? null,
    };
  } catch {
    return emptyGuestState();
  }
}

export function saveGuestState(state: GuestState): void {
  try {
    localStorage.setItem(GUEST_DATA_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/storage error
  }
}

export function clearGuestState(): void {
  try {
    localStorage.removeItem(GUEST_DATA_KEY);
    localStorage.removeItem(GUEST_ACTIVE_KEY);
  } catch {
    // Ignore storage error
  }
}

export function hasPendingGuestMigration(): boolean {
  const st = loadGuestState();
  return Boolean(st.profile?.onboardingCompleted);
}
