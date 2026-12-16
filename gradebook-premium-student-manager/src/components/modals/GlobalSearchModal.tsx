import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Calendar, CheckSquare, FileText, Award, Search } from 'lucide-react';
import { useGradeBook } from '../../context/GradeBookContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateDisplay } from '../../lib/calculations';
import type { PageId } from '../../types/gradebook';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: PageId, subjectId?: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  const { subjects, grades, tasks, notes, events, profile, t } = useGradeBook();
  const [queryText, setQueryText] = useState('');
  const debounced = useDebounce(queryText, 140).trim().toLowerCase();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQueryText('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const results = useMemo(() => {
    if (!debounced) {
      return {
        subjects: subjects.filter((s) => !s.archived).slice(0, 4),
        grades: [] as typeof grades,
        tasks: tasks.filter((task) => task.status !== 'Завршено').slice(0, 4),
        notes: [] as typeof notes,
        events: [] as typeof events,
      };
    }

    return {
      subjects: subjects
        .filter(
          (s) =>
            s.name.toLowerCase().includes(debounced) ||
            s.description.toLowerCase().includes(debounced)
        )
        .slice(0, 5),
      grades: grades
        .filter((g) => {
          const subName = subjectMap.get(g.subjectId)?.name.toLowerCase() || '';
          return (
            subName.includes(debounced) ||
            g.type.toLowerCase().includes(debounced) ||
            g.description.toLowerCase().includes(debounced) ||
            String(g.value) === debounced
          );
        })
        .slice(0, 5),
      tasks: tasks
        .filter(
          (task) =>
            task.title.toLowerCase().includes(debounced) ||
            task.category.toLowerCase().includes(debounced) ||
            task.description.toLowerCase().includes(debounced)
        )
        .slice(0, 5),
      notes: notes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(debounced) ||
            n.content.toLowerCase().includes(debounced)
        )
        .slice(0, 5),
      events: events
        .filter(
          (ev) =>
            ev.title.toLowerCase().includes(debounced) ||
            ev.type.toLowerCase().includes(debounced) ||
            ev.description.toLowerCase().includes(debounced)
        )
        .slice(0, 5),
    };
  }, [debounced, subjects, grades, tasks, notes, events, subjectMap]);

  if (!open) return null;

  const hasAny =
    results.subjects.length +
      results.grades.length +
      results.tasks.length +
      results.notes.length +
      results.events.length >
    0;

  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/50"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-md overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={t('Претражи предмете, оцене, обавезе, белешке, догађаје...')}
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[11px] font-mono-num text-[var(--text-muted)] border border-[var(--border-subtle)] rounded">
            Esc
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {!hasAny && (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              {t(`Нема резултата за „${queryText}“.`)}
            </div>
          )}

          {results.subjects.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-medium text-[var(--text-muted)]">{t('Предмети')}</div>
              {results.subjects.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    onNavigate('subject-detail', s.id);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded text-left hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" style={{ color: s.color }} />
                  <span className="text-sm text-[var(--text-primary)] truncate">{t(s.name)}</span>
                </button>
              ))}
            </div>
          )}

          {results.grades.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-medium text-[var(--text-muted)]">{t('Оцене')}</div>
              {results.grades.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    onNavigate('subject-detail', g.subjectId);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded text-left hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Award className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span className="text-sm text-[var(--text-primary)] truncate">
                      {t(subjectMap.get(g.subjectId)?.name || 'Предмет')} · {t(g.type)}
                    </span>
                  </div>
                  <span className="text-xs font-mono-num text-[var(--text-secondary)] shrink-0">
                    {t('Оцена')} {g.value} · {formatDateDisplay(g.date, dateFmt)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.tasks.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-medium text-[var(--text-muted)]">{t('Обавезе')}</div>
              {results.tasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => {
                    onNavigate('tasks');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded text-left hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CheckSquare className="w-4 h-4 text-[var(--status-warning)] shrink-0" />
                    <span className="text-sm text-[var(--text-primary)] truncate">{task.title}</span>
                  </div>
                  <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
                    {formatDateDisplay(task.deadline, dateFmt)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.notes.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-medium text-[var(--text-muted)]">{t('Белешке')}</div>
              {results.notes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    onNavigate('notes');
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded text-left hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                  <span className="text-sm text-[var(--text-primary)] truncate">{n.title}</span>
                </button>
              ))}
            </div>
          )}

          {results.events.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-medium text-[var(--text-muted)]">
                {t('Календарски догађаји')}
              </div>
              {results.events.map((ev) => (
                <button
                  key={ev.id}
                  onClick={() => {
                    onNavigate('calendar');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded text-left hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Calendar className="w-4 h-4 text-[var(--status-success)] shrink-0" />
                    <span className="text-sm text-[var(--text-primary)] truncate">{ev.title}</span>
                  </div>
                  <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
                    {formatDateDisplay(ev.date, dateFmt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
