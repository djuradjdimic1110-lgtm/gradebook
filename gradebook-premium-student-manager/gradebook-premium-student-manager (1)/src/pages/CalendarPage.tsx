import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  addDaysIso,
  formatDateDisplay,
  getWeekBounds,
  SERBIAN_MONTHS,
  SERBIAN_WEEKDAYS_SHORT,
  todayIso,
} from '../lib/calculations';
import type { CalendarEvent, Task } from '../types/gradebook';

interface CalendarPageProps {
  onOpenAddEvent: (defaultDate?: string) => void;
  onEditEvent: (ev: CalendarEvent) => void;
  onEditTask: (task: Task) => void;
}

type CalendarView = 'month' | 'week' | 'day';

interface CalendarItem {
  id: string;
  kind: 'event' | 'task';
  title: string;
  date: string;
  time?: string;
  typeLabel: string;
  color: string;
  subjectName?: string;
  completed?: boolean;
  rawEvent?: CalendarEvent;
  rawTask?: Task;
}

function getEventColor(type: string): string {
  if (type === 'Тест' || type === 'Контролни' || type === 'Писмени задатак') return '#B83535';
  if (type === 'Усмено одговарање') return '#B06A0C';
  if (type === 'Пројекат' || type === 'Презентација') return '#1D7A4C';
  if (type === 'Домаћи' || type === 'Домаћи задатак') return '#1B3B6F';
  return '#475569';
}

export const CalendarPage: React.FC<CalendarPageProps> = ({
  onOpenAddEvent,
  onEditEvent,
  onEditTask,
}) => {
  const { subjects, events, tasks, profile, t } = useGradeBook();
  const [view, setView] = useState<CalendarView>('month');
  const [cursorDate, setCursorDate] = useState(todayIso());
  const [subjectFilter, setSubjectFilter] = useState('all');

  const today = todayIso();
  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  // Synchronize both CalendarEvents and Tasks with deadlines
  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    const push = (item: CalendarItem) => {
      if (subjectFilter !== 'all') {
        const subId = item.rawEvent?.subjectId || item.rawTask?.subjectId || null;
        if (subId !== subjectFilter) return;
      }
      const list = map.get(item.date) || [];
      list.push(item);
      map.set(item.date, list);
    };

    for (const ev of events) {
      push({
        id: `ev_${ev.id}`,
        kind: 'event',
        title: ev.title,
        date: ev.date,
        time: ev.time,
        typeLabel: ev.type,
        color: getEventColor(ev.type),
        subjectName: ev.subjectId ? subjectMap.get(ev.subjectId)?.name : undefined,
        rawEvent: ev,
      });
    }

    for (const task of tasks) {
      if (!task.deadline) continue;
      push({
        id: `task_${task.id}`,
        kind: 'task',
        title: task.title,
        date: task.deadline,
        typeLabel: task.category,
        color: getEventColor(task.category),
        subjectName: task.subjectId ? subjectMap.get(task.subjectId)?.name : undefined,
        completed: task.status === 'Завршено',
        rawTask: task,
      });
    }

    return map;
  }, [events, tasks, subjectFilter, subjectMap]);

  const [curYear, curMonth] = cursorDate.split('-').map(Number);

  const monthCells = useMemo(() => {
    const firstOfMonth = new Date(curYear, curMonth - 1, 1);
    const startOffset = firstOfMonth.getDay() === 0 ? 6 : firstOfMonth.getDay() - 1;
    const gridStart = new Date(curYear, curMonth - 1, 1 - startOffset);
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      cells.push({
        iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`,
        day: d.getDate(),
        inMonth: d.getMonth() === curMonth - 1,
      });
    }
    return cells;
  }, [curYear, curMonth]);

  const weekDays = useMemo(() => getWeekBounds(cursorDate).days, [cursorDate]);

  const stepPeriod = (dir: -1 | 1) => {
    if (view === 'month') {
      const d = new Date(curYear, curMonth - 1 + dir, 1);
      setCursorDate(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
      );
    } else if (view === 'week') {
      setCursorDate(addDaysIso(cursorDate, dir * 7));
    } else {
      setCursorDate(addDaysIso(cursorDate, dir));
    }
  };

  const handleItemClick = (item: CalendarItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.kind === 'event' && item.rawEvent) onEditEvent(item.rawEvent);
    if (item.kind === 'task' && item.rawTask) onEditTask(item.rawTask);
  };

  const headerTitle =
    view === 'month'
      ? `${t(SERBIAN_MONTHS[curMonth - 1])} ${curYear}.`
      : view === 'week'
      ? `${formatDateDisplay(weekDays[0], dateFmt)} – ${formatDateDisplay(weekDays[6], dateFmt)}`
      : formatDateDisplay(cursorDate, dateFmt);

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              aria-label={t('Претходни период')}
              className="p-1 rounded hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(today)}
              className="px-2.5 py-1 rounded text-xs font-medium hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] cursor-pointer"
            >
              {t('Данас')}
            </button>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              aria-label={t('Следећи период')}
              className="p-1 rounded hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] px-1.5">
            {headerTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви предмети')}</option>
            {subjects
              .filter((s) => !s.archived)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.name)}
                </option>
              ))}
          </select>

          <div className="flex items-center p-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            {(
              [
                { id: 'month', label: 'Месец' },
                { id: 'week', label: 'Недеља' },
                { id: 'day', label: 'Дан' },
              ] as { id: CalendarView; label: string }[]
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                  view === v.id
                    ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t(v.label)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenAddEvent(cursorDate)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('Нови догађај')}
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
        {[
          { label: 'Тест / Контролни', color: '#B83535' },
          { label: 'Усмено одговарање', color: '#B06A0C' },
          { label: 'Домаћи задатак', color: '#1B3B6F' },
          { label: 'Пројекат / Презентација', color: '#1D7A4C' },
          { label: 'Лични догађај', color: '#475569' },
        ].map((l) => (
          <span key={l.label} className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: l.color }} />
            {t(l.label)}
          </span>
        ))}
      </div>

      {/* Monthly Grid */}
      {view === 'month' && (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40">
            {SERBIAN_WEEKDAYS_SHORT.map((d) => (
              <div
                key={d}
                className="py-2.5 px-2 text-center text-xs font-medium text-[var(--text-muted)]"
              >
                {t(d)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-subtle)]">
            {monthCells.map((cell) => {
              const items = itemsByDate.get(cell.iso) || [];
              const isToday = cell.iso === today;
              return (
                <div
                  key={cell.iso}
                  onClick={() => onOpenAddEvent(cell.iso)}
                  className={`min-h-[86px] sm:min-h-[112px] p-1.5 sm:p-2 transition-colors cursor-pointer hover:bg-[var(--bg-secondary)]/40 ${
                    !cell.inMonth ? 'opacity-45 bg-[var(--bg-main)]/40' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-mono-num w-6 h-6 flex items-center justify-center rounded-md ${
                        isToday
                          ? 'bg-[var(--accent)] text-white font-semibold'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {cell.day}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {items.slice(0, 3).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={(e) => handleItemClick(item, e)}
                        className={`w-full text-left px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 hover:border-[var(--text-muted)] text-[11px] text-[var(--text-primary)] truncate block transition-colors cursor-pointer ${
                          item.completed ? 'line-through opacity-60' : ''
                        }`}
                      >
                        <span
                          className="inline-block w-1.5 h-1.5 rounded-sm mr-1 align-middle"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.title}
                      </button>
                    ))}
                    {items.length > 3 && (
                      <div className="text-[10px] text-[var(--text-muted)] pl-1">
                        +{items.length - 3} {t('више')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Weekly View */}
      {view === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((iso, idx) => {
            const items = itemsByDate.get(iso) || [];
            const isToday = iso === today;
            return (
              <div
                key={iso}
                onClick={() => onOpenAddEvent(iso)}
                className={`rounded-md border bg-[var(--bg-card)] p-3 min-h-[220px] flex flex-col gap-2 cursor-pointer hover:border-[var(--text-muted)] transition-colors ${
                  isToday ? 'border-[var(--accent)]' : 'border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {t(SERBIAN_WEEKDAYS_SHORT[idx])}
                  </span>
                  <span
                    className={`text-xs font-mono-num ${
                      isToday ? 'text-[var(--accent)] font-bold' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {formatDateDisplay(iso, dateFmt)}
                  </span>
                </div>
                <div className="space-y-1.5 flex-1">
                  {items.length === 0 ? (
                    <p className="text-[11px] text-[var(--text-muted)] pt-2">{t('Нема догађаја')}</p>
                  ) : (
                    items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={(e) => handleItemClick(item, e)}
                        className="w-full text-left p-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 hover:border-[var(--text-muted)] text-xs transition-colors cursor-pointer"
                        style={{ borderLeftWidth: '3px', borderLeftColor: item.color }}
                      >
                        <div className="font-medium text-[var(--text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                          {t(item.typeLabel)}
                          {item.time ? ` · ${item.time}` : ''}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily View */}
      {view === 'day' && (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('Распоред за')} {formatDateDisplay(cursorDate, dateFmt)}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {t('Кликните на ставку за измену или додајте нови догађај')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAddEvent(cursorDate)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Додај за овај дан')}
            </button>
          </div>

          {(itemsByDate.get(cursorDate) || []).length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              {t('Нема обавеза нити догађаја за изабрани дан.')}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {(itemsByDate.get(cursorDate) || []).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => handleItemClick(item, e)}
                  className="w-full flex items-center justify-between gap-4 py-2.5 px-2 rounded hover:bg-[var(--bg-secondary)]/50 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium text-[var(--text-primary)] truncate ${
                          item.completed ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {t(item.typeLabel)}
                        {item.subjectName ? ` · ${t(item.subjectName)}` : ''}
                        {item.kind === 'task' ? ` · ${t('Обавеза')}` : ` · ${t('Догађај')}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono-num text-[var(--text-secondary)] shrink-0">
                    {item.time || t('Цео дан')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
