import type { Grade, Subject, Task } from '../types/gradebook';

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatDateDisplay(
  isoDate: string,
  format: 'dd.MM.yyyy' | 'yyyy-MM-dd' = 'dd.MM.yyyy'
): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  if (format === 'yyyy-MM-dd') return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}.`;
}

export const SERBIAN_MONTHS = [
  'Јануар',
  'Фебруар',
  'Март',
  'Април',
  'Мај',
  'Јун',
  'Јул',
  'Август',
  'Септембар',
  'Октобар',
  'Новембар',
  'Децембар',
];

export const SERBIAN_WEEKDAYS_SHORT = ['Пон', 'Уто', 'Сре', 'Чет', 'Пет', 'Суб', 'Нед'];
export const SERBIAN_WEEKDAYS_FULL = [
  'Недеља',
  'Понедељак',
  'Уторак',
  'Среда',
  'Четвртак',
  'Петак',
  'Субота',
];

export function formatSerbianHeaderDate(date = new Date()): string {
  const dayName = SERBIAN_WEEKDAYS_FULL[date.getDay()];
  const day = date.getDate();
  const month = SERBIAN_MONTHS[date.getMonth()].toLowerCase();
  const year = date.getFullYear();
  return `${dayName}, ${day}. ${month} ${year}.`;
}

export function getSubjectAverage(
  subjectId: string,
  grades: Grade[],
  programFilter?: 'regular' | 'elective'
): number | null {
  const filtered = grades.filter((g) => {
    if (g.subjectId !== subjectId) return false;
    if (programFilter && g.programType !== programFilter) return false;
    return true;
  });
  if (filtered.length === 0) return null;
  const sum = filtered.reduce((acc, g) => acc + g.value, 0);
  return sum / filtered.length;
}

export function getChapterAverage(chapterId: string, grades: Grade[]): number | null {
  const filtered = grades.filter((g) => g.chapterId === chapterId);
  if (filtered.length === 0) return null;
  const sum = filtered.reduce((acc, g) => acc + g.value, 0);
  return sum / filtered.length;
}

/**
 * Тренутни просек: arithmetic average of provisional subject averages
 * for all non-archived subjects where countsTowardAverage === true and grades exist.
 */
export function getOverallProvisionalAverage(
  subjects: Subject[],
  grades: Grade[]
): number | null {
  const countingSubjects = subjects.filter((s) => !s.archived && s.countsTowardAverage);
  const subjectAvgs: number[] = [];
  for (const subj of countingSubjects) {
    const avg = getSubjectAverage(subj.id, grades);
    if (avg !== null) {
      subjectAvgs.push(avg);
    }
  }
  if (subjectAvgs.length === 0) return null;
  return subjectAvgs.reduce((acc, v) => acc + v, 0) / subjectAvgs.length;
}

/**
 * Општи просек: arithmetic average of manually entered Закључна оцена
 * across all non-archived subjects where countsTowardAverage === true and finalGrade !== null.
 */
export function getOverallFinalAverage(subjects: Subject[]): {
  average: number | null;
  completedCount: number;
  totalCountingSubjects: number;
} {
  const countingSubjects = subjects.filter((s) => !s.archived && s.countsTowardAverage);
  const entered = countingSubjects.filter((s) => s.finalGrade !== null);
  if (entered.length === 0) {
    return {
      average: null,
      completedCount: 0,
      totalCountingSubjects: countingSubjects.length,
    };
  }
  const sum = entered.reduce((acc, s) => acc + (s.finalGrade ?? 0), 0);
  return {
    average: sum / entered.length,
    completedCount: entered.length,
    totalCountingSubjects: countingSubjects.length,
  };
}

export function getAcademicStandingLabel(avg: number | null): string {
  if (avg === null) return 'Нема оцена';
  if (avg >= 4.5) return 'Одличан успех';
  if (avg >= 3.5) return 'Врло добар успех';
  if (avg >= 2.5) return 'Добар успех';
  if (avg >= 1.5) return 'Довољан успех';
  return 'Недовољан успех';
}

export function getGradeSemanticTone(val: number): 'success' | 'warning' | 'error' | 'neutral' {
  if (val >= 4.5 || val === 5) return 'success';
  if (val >= 3.5 || val === 4) return 'success';
  if (val >= 2.5 || val === 3) return 'warning';
  if (val >= 1.5 || val === 2) return 'warning';
  return 'error';
}

export function isTaskOverdue(task: Task, today = todayIso()): boolean {
  return task.status !== 'Завршено' && task.deadline < today;
}

export function isTaskUpcomingExam(task: Task, today = todayIso()): boolean {
  if (task.status === 'Завршено') return false;
  const isExam =
    task.category === 'Контролни' ||
    task.category === 'Писмени задатак' ||
    task.category === 'Усмено одговарање';
  return isExam && task.deadline >= today;
}

export function getGradeProgressionSeries(
  grades: Grade[],
  limitPoints = 30
): { date: string; value: number; runningAvg: number; label: string }[] {
  const sorted = [...grades].sort((a, b) => a.date.localeCompare(b.date));
  let total = 0;
  const series = sorted.map((g, idx) => {
    total += g.value;
    return {
      date: g.date,
      value: g.value,
      runningAvg: Number((total / (idx + 1)).toFixed(2)),
      label: formatDateDisplay(g.date),
    };
  });
  return series.slice(-limitPoints);
}

export function getGradeDistribution(grades: Grade[]): Record<1 | 2 | 3 | 4 | 5, number> {
  const dist: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const g of grades) {
    if (g.value >= 1 && g.value <= 5) {
      dist[g.value] += 1;
    }
  }
  return dist;
}

export function getWeekBounds(refIso: string): { start: string; end: string; days: string[] } {
  const [y, m, d] = refIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const jsDay = dt.getDay(); // 0=Sun..6=Sat
  const diffToMon = jsDay === 0 ? -6 : 1 - jsDay;
  const mon = new Date(y, m - 1, d + diffToMon);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    days.push(
      `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`
    );
  }
  return { start: days[0], end: days[6], days };
}

export interface WhatIfTargetResult {
  targetGrade: 2 | 3 | 4 | 5;
  threshold: number;
  label: string;
  achieved: boolean;
  neededFives: number;
  neededFours: number | null;
  bufferFours: number | null;
}

export function getWhatIfGradeAnalysis(
  grades: Grade[],
  subjectId: string,
  programFilter?: 'regular' | 'elective',
  simulatedValues: number[] = []
): {
  count: number;
  sum: number;
  currentAvg: number | null;
  targets: WhatIfTargetResult[];
} {
  const real = grades.filter((g) => {
    if (g.subjectId !== subjectId) return false;
    if (programFilter && g.programType !== programFilter) return false;
    return true;
  });

  const allValues = [...real.map((g) => g.value), ...simulatedValues];
  const count = allValues.length;
  const sum = allValues.reduce((acc, v) => acc + v, 0);
  const currentAvg = count > 0 ? sum / count : null;

  const specs: { targetGrade: 2 | 3 | 4 | 5; threshold: number; label: string }[] = [
    { targetGrade: 5, threshold: 4.5, label: 'Одличан (5)' },
    { targetGrade: 4, threshold: 3.5, label: 'Врло добар (4)' },
    { targetGrade: 3, threshold: 2.5, label: 'Добар (3)' },
    { targetGrade: 2, threshold: 1.5, label: 'Довољан (2)' },
  ];

  const targets: WhatIfTargetResult[] = specs.map((spec) => {
    if (count === 0) {
      return {
        ...spec,
        achieved: false,
        neededFives: 1,
        neededFours: spec.targetGrade <= 4 ? 1 : null,
        bufferFours: null,
      };
    }

    const achieved = (currentAvg ?? 0) + 1e-9 >= spec.threshold;
    const neededFives = achieved
      ? 0
      : Math.max(1, Math.ceil((spec.threshold * count - sum) / (5 - spec.threshold) - 1e-9));

    let neededFours: number | null = null;
    if (!achieved && spec.threshold < 4) {
      neededFours = Math.max(
        1,
        Math.ceil((spec.threshold * count - sum) / (4 - spec.threshold) - 1e-9)
      );
    }

    let bufferFours: number | null = null;
    if (achieved && spec.targetGrade === 5) {
      bufferFours = Math.max(0, Math.floor((sum - spec.threshold * count) / 0.5 + 1e-9));
    }

    return {
      ...spec,
      achieved,
      neededFives,
      neededFours,
      bufferFours,
    };
  });

  return { count, sum, currentAvg, targets };
}

export function calculateMalaMaturaPoints(input: {
  avg6: number;
  avg7: number;
  avg8: number;
  serbian: number;
  math: number;
  elective: number;
}): {
  schoolPoints: number;
  examPoints: number;
  totalPoints: number;
} {
  const clampAvg = (n: number) => Math.max(0, Math.min(5, Number.isFinite(n) ? n : 0));
  const schoolPoints =
    (clampAvg(input.avg6) + clampAvg(input.avg7) + clampAvg(input.avg8)) * 4;
  const serbian = Math.max(0, Math.min(14, Number.isFinite(input.serbian) ? input.serbian : 0));
  const math = Math.max(0, Math.min(14, Number.isFinite(input.math) ? input.math : 0));
  const elective = Math.max(0, Math.min(12, Number.isFinite(input.elective) ? input.elective : 0));
  const examPoints = serbian + math + elective;
  return {
    schoolPoints: Number(schoolPoints.toFixed(2)),
    examPoints: Number(examPoints.toFixed(2)),
    totalPoints: Number((schoolPoints + examPoints).toFixed(2)),
  };
}

export function calculateFacultyPoints(input: {
  avg1: number;
  avg2: number;
  avg3: number;
  avg4: number;
  entrance: number;
}): {
  schoolPoints: number;
  entrancePoints: number;
  totalPoints: number;
} {
  const clampAvg = (n: number) => Math.max(0, Math.min(5, Number.isFinite(n) ? n : 0));
  const schoolPoints =
    (clampAvg(input.avg1) + clampAvg(input.avg2) + clampAvg(input.avg3) + clampAvg(input.avg4)) * 2;
  const entrancePoints = Math.max(
    0,
    Math.min(60, Number.isFinite(input.entrance) ? input.entrance : 0)
  );
  return {
    schoolPoints: Number(schoolPoints.toFixed(2)),
    entrancePoints: Number(entrancePoints.toFixed(2)),
    totalPoints: Number((schoolPoints + entrancePoints).toFixed(2)),
  };
}

