import React, { useMemo, useState } from 'react';
import { useGradeBook } from '../../context/GradeBookContext';
import { formatDateDisplay, getGradeDistribution, getGradeProgressionSeries } from '../../lib/calculations';
import type { Grade, Subject, Task } from '../../types/gradebook';

export const GradeProgressionChart: React.FC<{
  grades: Grade[];
  height?: number;
  dateFormat?: 'dd.MM.yyyy' | 'yyyy-MM-dd';
}> = ({ grades, height = 220, dateFormat = 'dd.MM.yyyy' }) => {
  const { t } = useGradeBook();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const series = useMemo(() => getGradeProgressionSeries(grades, 25), [grades]);

  if (series.length < 2) {
    return (
      <div
        className="flex items-center justify-center text-center border-y border-[var(--border-subtle)] p-6"
        style={{ height }}
      >
        <div>
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {t('Недовољно података за графикон напретка')}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {t('Потребне су најмање 2 унете оцене за приказ кривуље тренутног просека.')}
          </p>
        </div>
      </div>
    );
  }

  const width = 640;
  const padL = 32;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xPos = (i: number) =>
    series.length === 1 ? padL + plotW / 2 : padL + (i / (series.length - 1)) * plotW;
  const yPos = (val: number) => padT + ((5 - val) / 4) * plotH;

  const avgPath = series
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(pt.runningAvg).toFixed(1)}`)
    .join(' ');

  const areaPath = `${avgPath} L ${xPos(series.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xPos(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : series[series.length - 1];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[var(--accent)] inline-block" />
            {t('Тренутни просек')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full border border-[var(--status-success)] bg-[var(--bg-card)] inline-block" />
            {t('Појединачна оцена')}
          </span>
        </div>
        {activePoint && (
          <div className="font-mono-num text-[var(--text-primary)]">
            {formatDateDisplay(activePoint.date, dateFormat)} · {t('Оцена')} {activePoint.value} ·{' '}
            {t('Просек')} {activePoint.runningAvg.toFixed(2)}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible select-none"
        style={{ height }}
      >
        {[1, 2, 3, 4, 5].map((tick) => {
          const y = yPos(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="11"
                className="font-mono-num"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="var(--accent)" opacity="0.09" />
        <path
          d={avgPath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {series.map((pt, idx) => {
          const cx = xPos(idx);
          const cyGrade = yPos(pt.value);
          const cyAvg = yPos(pt.runningAvg);
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={`${pt.date}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={cx} cy={cyGrade} r={isHovered ? 5 : 3.5} fill="var(--bg-card)" stroke="var(--status-success)" strokeWidth="1.8" />
              <circle cx={cx} cy={cyAvg} r={isHovered ? 4.5 : 2.5} fill="var(--accent)" />
              <rect x={cx - 12} y={padT} width={24} height={plotH} fill="transparent" />
            </g>
          );
        })}

        <text
          x={padL}
          y={height - 6}
          fill="var(--text-muted)"
          fontSize="10"
          className="font-mono-num"
        >
          {formatDateDisplay(series[0].date, dateFormat)}
        </text>
        <text
          x={width - padR}
          y={height - 6}
          textAnchor="end"
          fill="var(--text-muted)"
          fontSize="10"
          className="font-mono-num"
        >
          {formatDateDisplay(series[series.length - 1].date, dateFormat)}
        </text>
      </svg>
    </div>
  );
};

export const SubjectAveragesChart: React.FC<{
  subjects: Subject[];
  grades: Grade[];
}> = ({ subjects, grades }) => {
  const { t } = useGradeBook();
  const rows = useMemo(() => {
    return subjects
      .filter((s) => !s.archived)
      .map((s) => {
        const subGrades = grades.filter((g) => g.subjectId === s.id);
        const avg =
          subGrades.length > 0
            ? subGrades.reduce((a, b) => a + b.value, 0) / subGrades.length
            : null;
        return { subject: s, avg, count: subGrades.length };
      })
      .filter((r) => r.avg !== null);
  }, [subjects, grades]);

  if (rows.length === 0) {
    return (
      <div className="border-y border-[var(--border-subtle)] p-6 text-center">
        <p className="text-sm text-[var(--text-secondary)]">{t('Нема унетих оцена по предметима.')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map(({ subject, avg, count }) => {
        const pct = ((avg ?? 0) / 5) * 100;
        return (
          <div key={subject.id} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-primary)] truncate font-medium">
                {t(subject.name)}
              </span>
              <span className="font-mono-num text-[var(--text-secondary)] shrink-0">
                {avg?.toFixed(2)} ({count})
              </span>
            </div>
            <div className="h-1.5 w-full rounded-[2px] bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className="h-full rounded-[2px] transition-all duration-200"
                style={{ width: `${pct}%`, backgroundColor: subject.color || 'var(--accent)' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const GradeDistributionChart: React.FC<{ grades: Grade[] }> = ({ grades }) => {
  const { t } = useGradeBook();
  const dist = useMemo(() => getGradeDistribution(grades), [grades]);
  const total = grades.length;
  const maxCount = Math.max(1, ...Object.values(dist));

  const colors: Record<number, string> = {
    5: 'var(--status-success)',
    4: '#1B3B6F',
    3: 'var(--status-warning)',
    2: '#B06A0C',
    1: 'var(--status-error)',
  };

  if (total === 0) {
    return (
      <div className="border-y border-[var(--border-subtle)] p-6 text-center">
        <p className="text-sm text-[var(--text-secondary)]">{t('Нема оцена за приказ расподеле.')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {([5, 4, 3, 2, 1] as const).map((val) => {
        const count = dist[val];
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        const widthPct = (count / maxCount) * 100;
        return (
          <div key={val} className="flex items-center gap-3">
            <span className="w-5 text-xs font-mono-num font-semibold text-[var(--text-primary)]">
              {val}
            </span>
            <div className="flex-1 h-2 rounded-[2px] bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className="h-full rounded-[2px] transition-all duration-200"
                style={{ width: `${widthPct}%`, backgroundColor: colors[val] }}
              />
            </div>
            <span className="w-20 text-right text-xs font-mono-num text-[var(--text-secondary)]">
              {count} ({pct}%)
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const TaskStatusChart: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const { t } = useGradeBook();
  const done = tasks.filter((task) => task.status === 'Завршено').length;
  const inProgress = tasks.filter((task) => task.status === 'У току').length;
  const todo = tasks.filter((task) => task.status === 'Није започето').length;
  const total = tasks.length;

  if (total === 0) {
    return (
      <div className="border-y border-[var(--border-subtle)] p-6 text-center">
        <p className="text-sm text-[var(--text-secondary)]">{t('Нема унетих обавеза.')}</p>
      </div>
    );
  }

  const pctDone = (done / total) * 100;
  const pctProg = (inProgress / total) * 100;
  const pctTodo = (todo / total) * 100;

  return (
    <div className="space-y-4">
      <div className="h-2.5 w-full rounded-sm bg-[var(--bg-secondary)] overflow-hidden flex">
        {pctDone > 0 && (
          <div style={{ width: `${pctDone}%`, backgroundColor: 'var(--status-success)' }} />
        )}
        {pctProg > 0 && (
          <div style={{ width: `${pctProg}%`, backgroundColor: 'var(--status-warning)' }} />
        )}
        {pctTodo > 0 && (
          <div style={{ width: `${pctTodo}%`, backgroundColor: 'var(--text-muted)' }} />
        )}
      </div>

      <div className="rounded-md border border-[var(--border-subtle)] grid grid-cols-3 divide-x divide-[var(--border-subtle)] text-xs">
        <div className="p-3">
          <span className="text-[var(--text-muted)] block">{t('Завршено')}</span>
          <span className="text-lg font-mono-num font-semibold text-[var(--status-success)]">
            {done}
          </span>
        </div>
        <div className="p-3">
          <span className="text-[var(--text-muted)] block">{t('У току')}</span>
          <span className="text-lg font-mono-num font-semibold text-[var(--status-warning)]">
            {inProgress}
          </span>
        </div>
        <div className="p-3">
          <span className="text-[var(--text-muted)] block">{t('Није започето')}</span>
          <span className="text-lg font-mono-num font-semibold text-[var(--text-primary)]">
            {todo}
          </span>
        </div>
      </div>
    </div>
  );
};
