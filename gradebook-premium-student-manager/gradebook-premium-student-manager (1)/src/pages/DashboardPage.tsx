import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  CloudUpload,
  Plus,
  Trash2,
} from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  addDaysIso,
  formatDateDisplay,
  getAcademicStandingLabel,
  getOverallFinalAverage,
  getOverallProvisionalAverage,
  getSubjectAverage,
  isTaskOverdue,
  isTaskUpcomingExam,
  todayIso,
} from '../lib/calculations';
import type { Grade, PageId, Task } from '../types/gradebook';
import { GradeProgressionChart } from '../components/charts/AcademicCharts';

interface DashboardPageProps {
  onNavigate: (page: PageId, subjectId?: string) => void;
  onOpenAddGrade: (subjectId?: string) => void;
  onOpenAddTask: (subjectId?: string) => void;
  onOpenAddSubject: () => void;
  onEditTask: (task: Task) => void;
  onEditGrade: (grade: Grade) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  onOpenAddGrade,
  onOpenAddTask,
  onOpenAddSubject,
  onEditTask,
  onEditGrade,
}) => {
  const {
    user,
    isGuest,
    loginWithGoogle,
    profile,
    subjects,
    grades,
    tasks,
    events,
    timetable,
    absences,
    updateTask,
    removeSampleData,
    t,
  } = useGradeBook();

  const today = todayIso();
  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';

  const activeSubjects = useMemo(() => subjects.filter((s) => !s.archived), [subjects]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const provisionalAvg = useMemo(
    () => getOverallProvisionalAverage(subjects, grades),
    [subjects, grades]
  );

  const finalSummary = useMemo(() => getOverallFinalAverage(subjects), [subjects]);

  // Comparison with 14 days ago
  const prevPeriodDelta = useMemo(() => {
    if (grades.length < 2) return null;
    const cutoff = addDaysIso(today, -14);
    const olderGrades = grades.filter((g) => g.date <= cutoff);
    if (olderGrades.length === 0) return null;
    const oldAvg = getOverallProvisionalAverage(subjects, olderGrades);
    if (oldAvg === null || provisionalAvg === null) return null;
    return Number((provisionalAvg - oldAvg).toFixed(2));
  }, [grades, subjects, provisionalAvg, today]);

  const activeTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'Завршено'),
    [tasks]
  );

  const overdueCount = useMemo(
    () => activeTasks.filter((t) => isTaskOverdue(t, today)).length,
    [activeTasks, today]
  );

  const upcomingExamCount = useMemo(() => {
    const taskExams = activeTasks.filter((t) => isTaskUpcomingExam(t, today)).length;
    const eventExams = events.filter(
      (ev) =>
        ev.date >= today &&
        (ev.type === 'Тест' || ev.type === 'Усмено одговарање')
    ).length;
    return taskExams + eventExams;
  }, [activeTasks, events, today]);

  const recentGrades = useMemo(() => grades.slice(0, 7), [grades]);
  const upcomingTasks = useMemo(() => activeTasks.slice(0, 6), [activeTasks]);

  const toggleTaskComplete = (task: Task) => {
    updateTask(task.id, {
      status: task.status === 'Завршено' ? 'Није започето' : 'Завршено',
    });
  };

  const compact = profile?.density === 'compact';

  return (
    <div className="space-y-4">
      {isGuest && !user && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/5 px-4 py-2.5">
          <div className="text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">{t('Локални режим (без налога)')}</span>
            <span className="mx-1.5 text-[var(--text-muted)]">·</span>
            <span>
              {t('Подаци се чувају у овом уређају. Повежите Google налог за синхронизацију.')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <CloudUpload className="w-3.5 h-3.5" />
            {t('Повежи Google')}
          </button>
        </div>
      )}

      {profile?.hasSampleData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5">
          <div className="text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">{t('Активни пример подаци')}</span>
            <span className="mx-1.5 text-[var(--text-muted)]">·</span>
            <span>
              {t('Пример оцена и обавеза је одвојен и можете га уклонити у сваком тренутку.')}
            </span>
          </div>
          <button
            type="button"
            onClick={removeSampleData}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5 text-[var(--status-error)]" />
            {t('Уклони пример податке')}
          </button>
        </div>
      )}

      {/* Greeting & Focused Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-display font-semibold text-[var(--text-primary)]">
            {t('Добро дошли')}, {profile?.displayName || t('Ученик')}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {profile?.schoolType ? `${t(profile.schoolType)} · ` : ''}
            {t(profile?.gradeLevel || 'III разред')} · {t('Школска')} {profile?.schoolYear || '2026/2027'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAddTask()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('Додај обавезу')}
          </button>
          <button
            type="button"
            onClick={() => onOpenAddGrade()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('Додај оцену')}
          </button>
        </div>
      </div>

      {/* 4-Column Ruled Summary Ledger */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] overflow-hidden">
        <div className={compact ? 'p-3.5' : 'p-4'}>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Тренутни просек')}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
              {provisionalAvg !== null ? provisionalAvg.toFixed(2) : '—'}
            </span>
            {prevPeriodDelta !== null && prevPeriodDelta !== 0 && (
              <span
                className={`text-xs font-mono-num font-medium ${
                  prevPeriodDelta > 0 ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'
                }`}
              >
                {prevPeriodDelta > 0 ? `+${prevPeriodDelta.toFixed(2)}` : prevPeriodDelta.toFixed(2)} (14{t('д')})
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {finalSummary.average !== null
              ? `${t('Општи закључни')}: ${finalSummary.average.toFixed(2)}`
              : t(getAcademicStandingLabel(provisionalAvg))}
          </p>
        </div>

        <div className={compact ? 'p-3.5' : 'p-4'}>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Број оцена')}
          </div>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
            {grades.length}
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {t(`Унето кроз ${activeSubjects.length} активних предмета`)}
          </p>
        </div>

        <div className={compact ? 'p-3.5' : 'p-4'}>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Активне обавезе')}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
              {activeTasks.length}
            </span>
            {overdueCount > 0 && (
              <span className="text-xs font-medium text-[var(--status-error)]">
                {overdueCount} {t('касни')}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {t('Завршено')}: {tasks.length - activeTasks.length}
          </p>
        </div>

        <div className={compact ? 'p-3.5' : 'p-4'}>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Предстојећи тестови')}
          </div>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
            {upcomingExamCount}
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {t('Контролни, писмени и усмене провере')}
          </p>
        </div>
      </div>

      {/* Quick Tools Bar (Timetable, Absences, Enrollment Points) */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={() => onNavigate('timetable')}
            className="hover:text-[var(--accent)] cursor-pointer transition-colors"
          >
            {t('Распоред часова')}:{' '}
            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
              {timetable.length}
            </span>
          </button>
          <span className="text-[var(--border-subtle)]">|</span>
          <button
            type="button"
            onClick={() => onNavigate('absences')}
            className="hover:text-[var(--accent)] cursor-pointer transition-colors"
          >
            {t('Изостанци')}:{' '}
            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
              {absences.reduce((sum, a) => sum + a.lessonCount, 0)}
            </span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('enrollment-points')}
          className="font-medium text-[var(--accent)] hover:underline cursor-pointer"
        >
          {t('Калкулатор поена за упис →')}
        </button>
      </div>

      {/* Dense Subject Averages Ledger */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
          <div className="flex items-baseline gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t('Предмети и просеци')}
            </h3>
            <span className="text-xs font-mono-num text-[var(--text-muted)]">
              ({activeSubjects.length})
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenAddSubject}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              + {t('Нови предмет')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              {t('Сви предмети')}
            </button>
          </div>
        </div>

        {activeSubjects.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <p className="text-sm text-[var(--text-secondary)]">{t('Још нема додатих предмета.')}</p>
            <button
              type="button"
              onClick={onOpenAddSubject}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Додај предмет')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y divide-[var(--border-subtle)] md:divide-x">
            {activeSubjects.map((s) => {
              const subGrades = grades.filter((g) => g.subjectId === s.id);
              const avg = getSubjectAverage(s.id, grades) ?? s.currentAverage ?? null;
              const pct = avg !== null ? (avg / 5) * 100 : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate('subject-detail', s.id)}
                  className="text-left px-4 py-2.5 hover:bg-[var(--bg-secondary)]/50 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-sm shrink-0"
                          style={{ backgroundColor: s.color }}
                        />
                        <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                          {t(s.name)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5 pl-4">
                        {subGrades.length}{' '}
                        {t(subGrades.length === 1 ? 'оцена' : subGrades.length >= 2 && subGrades.length <= 4 ? 'оцене' : 'оцена')}
                        {!s.countsTowardAverage && ` · ${t('Ван просека')}`}
                        {s.finalGrade !== null && ` · ${t('Закључна')}: ${s.finalGrade}`}
                      </p>
                    </div>
                    <span className="text-sm font-mono-num font-semibold text-[var(--text-primary)] shrink-0">
                      {avg !== null ? avg.toFixed(2) : '—'}
                    </span>
                  </div>

                  <div className="h-[3px] w-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div
                      className="h-full transition-all duration-200"
                      style={{ width: `${pct}%`, backgroundColor: s.color }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main 2-column grid: Recent Grades + Upcoming Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Grades */}
        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t('Последње оцене')}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('grades')}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              {t('Све оцене')}
            </button>
          </div>
          <div className="p-3.5 flex-1">
            {recentGrades.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-[var(--text-secondary)]">{t('Још нема унетих оцена.')}</p>
                <button
                  type="button"
                  onClick={() => onOpenAddGrade()}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('Додај прву оцену')}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentGrades.map((g) => {
                  const subj = subjectMap.get(g.subjectId);
                  return (
                    <div
                      key={g.id}
                      onClick={() => onEditGrade(g)}
                      className="flex items-center justify-between gap-3 py-2 px-1.5 hover:bg-[var(--bg-secondary)]/50 rounded transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: subj?.color || 'var(--accent)' }}
                          />
                          <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                            {t(subj?.name || 'Предмет')}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5 pl-4 truncate">
                          {t(g.type)}
                          <span className="mx-1.5">·</span>
                          {formatDateDisplay(g.date, dateFmt)}
                          {g.programType === 'elective' && ` · ${t('Изборни програм')}`}
                        </div>
                      </div>
                      <span
                        className={`text-sm font-mono-num font-semibold shrink-0 w-7 text-right ${
                          g.value >= 4
                            ? 'text-[var(--status-success)]'
                            : g.value >= 2
                            ? 'text-[var(--status-warning)]'
                            : 'text-[var(--status-error)]'
                        }`}
                      >
                        {g.value}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Upcoming Tasks */}
        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t('Предстојеће обавезе')}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              {t('Све обавезе')}
            </button>
          </div>
          <div className="p-3.5 flex-1">
            {upcomingTasks.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  {t('Нема активних обавеза у плану.')}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAddTask()}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('Додај прву обавезу')}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {upcomingTasks.map((task) => {
                  const subj = task.subjectId ? subjectMap.get(task.subjectId) : null;
                  const overdue = isTaskOverdue(task, today);
                  return (
                    <div
                      key={task.id}
                      className="flex items-start justify-between gap-3 py-2 px-1.5 hover:bg-[var(--bg-secondary)]/50 rounded transition-colors"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleTaskComplete(task)}
                          aria-label={t('Означи обавезу као завршену')}
                          className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--status-success)] transition-colors cursor-pointer shrink-0"
                        >
                          {task.status === 'Завршено' ? (
                            <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                        <div
                          onClick={() => onEditTask(task)}
                          className="min-w-0 cursor-pointer"
                        >
                          <p className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                            {subj ? t(subj.name) : t('Општа обавеза')}
                            <span className="mx-1.5">·</span>
                            {t(task.priority)} {t('приоритет')}
                            <span className="mx-1.5">·</span>
                            {t(task.status)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-mono-num shrink-0 mt-0.5 ${
                          overdue ? 'text-[var(--status-error)] font-medium' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {overdue ? `${t('Касни')} · ` : ''}
                        {formatDateDisplay(task.deadline, dateFmt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Academic Progress Chart */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t('Академски напредак кроз време')}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('statistics')}
            className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            {t('Детаљна статистика')}
          </button>
        </div>
        <div className="p-4">
          <GradeProgressionChart grades={grades} height={170} dateFormat={dateFmt} />
        </div>
      </section>
    </div>
  );
};
