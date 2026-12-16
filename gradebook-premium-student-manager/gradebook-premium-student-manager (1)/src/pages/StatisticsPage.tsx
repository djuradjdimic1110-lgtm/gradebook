import React, { useMemo, useState } from 'react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  getOverallFinalAverage,
  getOverallProvisionalAverage,
  getSubjectAverage,
} from '../lib/calculations';
import { GRADE_TYPES } from '../types/gradebook';
import {
  GradeDistributionChart,
  GradeProgressionChart,
  SubjectAveragesChart,
  TaskStatusChart,
} from '../components/charts/AcademicCharts';

type PeriodFilter = 'year' | 'sem1' | 'sem2' | 'custom';

export const StatisticsPage: React.FC = () => {
  const { profile, subjects, grades, tasks, t } = useGradeBook();
  const [period, setPeriod] = useState<PeriodFilter>('year');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const sem1End = profile?.semester1End || '2026-12-30';
  const sem2Start = profile?.semester2Start || '2027-01-18';
  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';

  const filteredGrades = useMemo(() => {
    return grades.filter((g) => {
      if (period === 'sem1') return g.date <= sem1End;
      if (period === 'sem2') return g.date >= sem2Start;
      if (period === 'custom') {
        if (customFrom && g.date < customFrom) return false;
        if (customTo && g.date > customTo) return false;
      }
      return true;
    });
  }, [grades, period, sem1End, sem2Start, customFrom, customTo]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (period === 'sem1') return task.deadline <= sem1End;
      if (period === 'sem2') return task.deadline >= sem2Start;
      if (period === 'custom') {
        if (customFrom && task.deadline < customFrom) return false;
        if (customTo && task.deadline > customTo) return false;
      }
      return true;
    });
  }, [tasks, period, sem1End, sem2Start, customFrom, customTo]);

  const provisionalAvg = useMemo(
    () => getOverallProvisionalAverage(subjects, filteredGrades),
    [subjects, filteredGrades]
  );

  const finalSummary = useMemo(() => getOverallFinalAverage(subjects), [subjects]);

  const subjectExtremes = useMemo(() => {
    const active = subjects.filter((s) => !s.archived && s.countsTowardAverage);
    const list = active
      .map((s) => ({ subject: s, avg: getSubjectAverage(s.id, filteredGrades) }))
      .filter((x): x is { subject: typeof active[number]; avg: number } => x.avg !== null);

    if (list.length === 0) return { highest: null, lowest: null };
    list.sort((a, b) => b.avg - a.avg);
    return {
      highest: list[0],
      lowest: list[list.length - 1],
    };
  }, [subjects, filteredGrades]);

  const gradesByType = useMemo(() => {
    return GRADE_TYPES.map((gt) => ({
      type: gt,
      count: filteredGrades.filter((g) => g.type === gt).length,
    })).filter((x) => x.count > 0);
  }, [filteredGrades]);

  const completedTasksCount = filteredTasks.filter((task) => task.status === 'Завршено').length;
  const pendingTasksCount = filteredTasks.length - completedTasksCount;

  return (
    <div className="space-y-4">
      {/* Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          {(
            [
              { id: 'year', label: 'Цела школска година' },
              { id: 'sem1', label: 'Прво полугодиште' },
              { id: 'sem2', label: 'Друго полугодиште' },
              { id: 'custom', label: 'Прилагођено' },
            ] as { id: PeriodFilter; label: string }[]
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                period === p.id
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {p.label ? t(p.label) : ''}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <span className="text-xs text-[var(--text-muted)]">—</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
          </div>
        )}
      </div>

      {/* KPI Metrics Ruled Band */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] overflow-hidden">
        <div className="p-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Тренутни просек')}
          </span>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
            {provisionalAvg !== null ? provisionalAvg.toFixed(2) : '—'}
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {t('Општи закључни')}: {finalSummary.average !== null ? finalSummary.average.toFixed(2) : '—'}
          </p>
        </div>

        <div className="p-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Највиши просек предмета')}
          </span>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--status-success)]">
            {subjectExtremes.highest ? subjectExtremes.highest.avg.toFixed(2) : '—'}
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
            {subjectExtremes.highest ? t(subjectExtremes.highest.subject.name) : t('Нема оцена')}
          </p>
        </div>

        <div className="p-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Најнижи просек предмета')}
          </span>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--status-warning)]">
            {subjectExtremes.lowest ? subjectExtremes.lowest.avg.toFixed(2) : '—'}
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
            {subjectExtremes.lowest ? t(subjectExtremes.lowest.subject.name) : t('Нема оцена')}
          </p>
        </div>

        <div className="p-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Оцене и обавезе')}
          </span>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
            {filteredGrades.length}
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {t('Завршено обавеза')}: {completedTasksCount} · {t('Активно')}: {pendingTasksCount}
          </p>
        </div>
      </div>

      {/* 4 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
            {t('1. Напредак оцена кроз време')}
          </h3>
          <GradeProgressionChart grades={filteredGrades} height={190} dateFormat={dateFmt} />
        </section>

        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
            {t('2. Просек по предметима')}
          </h3>
          <SubjectAveragesChart subjects={subjects} grades={filteredGrades} />
        </section>

        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
            {t('3. Расподела оцена (1–5)')}
          </h3>
          <GradeDistributionChart grades={filteredGrades} />
        </section>

        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-5">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
              {t('4. Завршене и незавршене обавезе')}
            </h3>
            <TaskStatusChart tasks={filteredTasks} />
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <h4 className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] mb-2">
              {t('Број оцена по типу провере')}
            </h4>
            {gradesByType.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">{t('Нема евидентираних оцена.')}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-xs">
                {gradesByType.map((item) => (
                  <div
                    key={item.type}
                    className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)]"
                  >
                    <span className="text-[var(--text-secondary)] truncate">{t(item.type)}</span>
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
