export type PageId =
  | 'dashboard'
  | 'grades'
  | 'subjects'
  | 'subject-detail'
  | 'tasks'
  | 'calendar'
  | 'timetable'
  | 'absences'
  | 'enrollment-points'
  | 'statistics'
  | 'notes'
  | 'settings';

export type GradeValue = 1 | 2 | 3 | 4 | 5;

export const GRADE_TYPES = [
  'Усмено одговарање',
  'Писмени задатак',
  'Контролни задатак',
  'Тест',
  'Практичан рад',
  'Пројекат',
  'Активност',
  'Остало',
] as const;
export type GradeType = (typeof GRADE_TYPES)[number];

export const TASK_CATEGORIES = [
  'Домаћи задатак',
  'Контролни',
  'Писмени задатак',
  'Усмено одговарање',
  'Пројекат',
  'Презентација',
  'Практичан рад',
  'Остало',
] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_PRIORITIES = ['Низак', 'Средњи', 'Висок', 'Хитан'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_STATUSES = ['Није започето', 'У току', 'Завршено'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const EVENT_TYPES = [
  'Тест',
  'Усмено одговарање',
  'Домаћи',
  'Пројекат',
  'Лични догађај',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export type CivicsOrReligionChoice =
  | 'Грађанско васпитање'
  | 'Верска настава'
  | 'Грађанско/верска настава';

export type SchoolType = 'Основна школа' | 'Средња школа';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  schoolType?: SchoolType;
  gradeLevel: string;
  schoolYear: string;
  gradingScale: number;
  semester1End: string;
  semester2Start: string;
  theme: 'dark' | 'light';
  accentColor: string;
  density: 'comfortable' | 'compact';
  language: 'sr-Cyrl' | 'sr-Latn';
  dateFormat: 'dd.MM.yyyy' | 'yyyy-MM-dd';
  notificationsEnabled: boolean;
  onboardingCompleted: boolean;
  hasSampleData: boolean;
  civicsOrReligionChoice: CivicsOrReligionChoice;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  userId: string;
  name: string;
  description: string;
  color: string;
  countsTowardAverage: boolean;
  currentAverage?: number | null;
  gradesCount?: number;
  finalGrade: GradeValue | null;
  archived: boolean;
  order: number;
  isMathematics: boolean;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MathChapter {
  id: string;
  userId: string;
  subjectId: string;
  name: string;
  notes: string;
  progress: number;
  completed: boolean;
  order: number;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Grade {
  id: string;
  userId: string;
  subjectId: string;
  chapterId: string | null;
  programType: 'regular' | 'elective';
  value: GradeValue;
  date: string;
  type: GradeType;
  description: string;
  teacherComment: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Task {
  id: string;
  userId: string;
  subjectId: string | null;
  title: string;
  category: TaskCategory;
  description: string;
  deadline: string;
  priority: TaskPriority;
  status: TaskStatus;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Note {
  id: string;
  userId: string;
  subjectId: string | null;
  title: string;
  content: string;
  pinned: boolean;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CalendarEvent {
  id: string;
  userId: string;
  subjectId: string | null;
  title: string;
  type: EventType;
  date: string;
  time: string;
  description: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  sourceKey: string;
  title: string;
  message: string;
  category: 'test' | 'deadline' | 'overdue' | 'event';
  read: boolean;
  dismissed: boolean;
  targetDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TimetableShift = 'Преподне' | 'Поподне';
export const TIMETABLE_SHIFTS: readonly TimetableShift[] = ['Преподне', 'Поподне'] as const;

export interface TimetableEntry {
  id: string;
  userId: string;
  shift: TimetableShift;
  dayOfWeek: number; // 1=Пон .. 6=Суб
  period: number; // 1..8
  subjectId: string | null;
  customTitle: string;
  room: string;
  startTime: string;
  endTime: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const ABSENCE_STATUSES = ['Оправдан', 'Неоправдан', 'На чекању'] as const;
export type AbsenceStatus = (typeof ABSENCE_STATUSES)[number];

export interface Absence {
  id: string;
  userId: string;
  date: string;
  subjectId: string | null;
  lessonCount: number;
  status: AbsenceStatus;
  reason: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EnrollmentMode = 'mala_matura' | 'fakultet';

export interface EnrollmentPlan {
  id: string;
  userId: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const FIELD_LIMITS = {
  displayName: 100,
  subjectName: 120,
  subjectDescription: 500,
  chapterName: 150,
  chapterNotes: 2000,
  gradeDescription: 300,
  teacherComment: 500,
  taskTitle: 200,
  taskDescription: 1000,
  noteTitle: 200,
  noteContent: 10000,
  eventTitle: 200,
  eventDescription: 500,
  eventTime: 10,
  timetableCustomTitle: 80,
  timetableRoom: 40,
  timetableTime: 10,
  absenceReason: 300,
  electiveSubject: 60,
} as const;

export const SUBJECT_COLORS = [
  '#1B3B6F',
  '#2E6F5E',
  '#475569',
  '#9A6324',
  '#3B6998',
  '#2B6E7D',
  '#8C3B3B',
  '#4E6E4E',
  '#64748B',
  '#5B6573',
];

export const ACCENT_PRESETS = [
  { id: '#1B3B6F', hover: '#142D57', label: 'Тегет (Подразумевано)' },
  { id: '#244C82', hover: '#1B3B68', label: 'Краљевско плава' },
  { id: '#334155', hover: '#1E293B', label: 'Шкриљац сива' },
  { id: '#1F5F4A', hover: '#174B3A', label: 'Тамно зелена' },
  { id: '#7C2D36', hover: '#63222A', label: 'Бордо' },
];
