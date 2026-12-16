import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Edit2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import { useDebounce } from '../hooks/useDebounce';
import {
  formatDateDisplay,
  getWeekBounds,
  isTaskOverdue,
  todayIso,
} from '../lib/calculations';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types/gradebook';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';

interface TasksPageProps {
  onOpenAddTask: (subjectId?: string) => void;
  onEditTask: (task: Task) => void;
}

type TaskViewTab = 'all' | 'today' | 'week' | 'upcoming' | 'completed';

const PAGE_SIZE = 20;

export const TasksPage: React.FC<TasksPageProps> = ({ onOpenAddTask, onEditTask }) => {
  const { subjects, tasks, profile, updateTask, deleteTask, t } = useGradeBook();

  const [activeTab, setActiveTab] = useState<TaskViewTab>('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 160).trim().toLowerCase();
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deadlineFilter, setDeadlineFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const today = todayIso();
  const week = useMemo(() => getWeekBounds(today), [today]);
  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filtered = useMemo(() => {
    return tasks.filter((task) => {
      if (activeTab === 'today' && (task.deadline !== today || task.status === 'Завршено')) {
        return false;
      }
      if (
        activeTab === 'week' &&
        (task.deadline < week.start || task.deadline > week.end || task.status === 'Завршено')
      ) {
        return false;
      }
      if (activeTab === 'upcoming' && (task.deadline < today || task.status === 'Завршено')) {
        return false;
      }
      if (activeTab === 'completed' && task.status !== 'Завршено') {
        return false;
      }

      if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (deadlineFilter && task.deadline !== deadlineFilter) return false;

      if (debouncedSearch) {
        const subName = task.subjectId ? subjectMap.get(task.subjectId)?.name.toLowerCase() || '' : '';
        const matches =
          task.title.toLowerCase().includes(debouncedSearch) ||
          task.description.toLowerCase().includes(debouncedSearch) ||
          task.category.toLowerCase().includes(debouncedSearch) ||
          subName.includes(debouncedSearch);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    tasks,
    activeTab,
    today,
    week,
    subjectFilter,
    priorityFilter,
    statusFilter,
    deadlineFilter,
    debouncedSearch,
    subjectMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const tabs: { id: TaskViewTab; label: string }[] = [
    { id: 'all', label: t('Све обавезе') },
    { id: 'today', label: t('Данас') },
    { id: 'week', label: t('Ове недеље') },
    { id: 'upcoming', label: t('Предстојеће') },
    { id: 'completed', label: t('Завршене') },
  ];

  const getPriorityTone = (p: TaskPriority) => {
    if (p === 'Хитан') return 'text-[var(--status-error)]';
    if (p === 'Висок') return 'text-[var(--status-warning)]';
    if (p === 'Средњи') return 'text-[var(--text-secondary)]';
    return 'text-[var(--text-muted)]';
  };

  return (
    <div className="space-y-4">
      {/* Views + Add CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onOpenAddTask()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer self-start lg:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {t('Додај обавезу')}
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('Претражи обавезе...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-9 pr-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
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

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви приоритети')}</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {t(p)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви статуси')}</option>
            {TASK_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t(st)}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={deadlineFilter}
            onChange={(e) => {
              setDeadlineFilter(e.target.value);
              setPage(1);
            }}
            aria-label={t('Филтер по року')}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Tasks List */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {tasks.length === 0
                ? t('Немате унетих школских обавеза')
                : t('Нема обавеза за изабрани приказ')}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {t('Додајте домаће задатке, контролне или пројекте са роковима.')}
            </p>
            <button
              type="button"
              onClick={() => onOpenAddTask()}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Додај прву обавезу')}
            </button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[var(--border-subtle)]">
              {paged.map((task) => {
                const subj = task.subjectId ? subjectMap.get(task.subjectId) : null;
                const overdue = isTaskOverdue(task, today);
                const done = task.status === 'Завршено';
                return (
                  <div
                    key={task.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                      overdue ? 'bg-[var(--status-error)]/5' : 'hover:bg-[var(--bg-secondary)]/40'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateTask(task.id, { status: done ? 'Није започето' : 'Завршено' })
                        }
                        aria-label={done ? t('Означи као незавршено') : t('Означи као завршено')}
                        className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--status-success)] transition-colors cursor-pointer shrink-0"
                      >
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-[var(--status-success)]" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className={`text-sm font-medium text-left hover:underline cursor-pointer ${
                            done
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </button>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] mt-1">
                          {subj && (
                            <>
                              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: subj.color }}
                                />
                                {t(subj.name)}
                              </span>
                              <span>·</span>
                            </>
                          )}
                          <span>{t(task.category)}</span>
                          <span>·</span>
                          <span className={getPriorityTone(task.priority)}>{t(task.priority)}</span>
                          {overdue && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--status-error)] font-semibold">
                                {t('Прекорачен рок')}
                              </span>
                            </>
                          )}
                        </div>
                        {task.description && (
                          <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-8 sm:pl-0 shrink-0">
                      <span
                        className={`text-xs font-mono-num ${
                          overdue
                            ? 'text-[var(--status-error)] font-medium'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {formatDateDisplay(task.deadline, dateFmt)}
                      </span>

                      <select
                        value={task.priority}
                        onChange={(e) =>
                          updateTask(task.id, { priority: e.target.value as TaskPriority })
                        }
                        aria-label={t('Промени приоритет')}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                      >
                        {TASK_PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {t(p)}
                          </option>
                        ))}
                      </select>

                      <select
                        value={task.status}
                        onChange={(e) =>
                          updateTask(task.id, { status: e.target.value as TaskStatus })
                        }
                        aria-label={t('Промени статус')}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                      >
                        {TASK_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {t(st)}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        aria-label={t('Измени обавезу')}
                        className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTask(task)}
                        aria-label={t('Обриши обавезу')}
                        className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--status-error)] hover:bg-[var(--status-error)]/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <span className="font-mono-num">
                  {t(`Страна ${currentPage} од ${totalPages}`)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-md border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
                  >
                    {t('Претходна')}
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1 rounded-md border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
                  >
                    {t('Следећа')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (deletingTask) {
            await deleteTask(deletingTask.id);
            setDeletingTask(null);
          }
        }}
        title={t('Обриши обавезу')}
        message={t(`Да ли сте сигурни да желите да обришете обавезу „${deletingTask?.title || ''}“?`)}
      />
    </div>
  );
};
