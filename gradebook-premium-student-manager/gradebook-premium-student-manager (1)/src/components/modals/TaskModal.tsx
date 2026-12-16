import React, { useEffect, useState } from 'react';
import { useGradeBook } from '../../context/GradeBookContext';
import { todayIso } from '../../lib/calculations';
import {
  FIELD_LIMITS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
} from '../../types/gradebook';
import { Modal } from './Modal';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultSubjectId?: string | null;
  defaultDeadline?: string;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  onClose,
  editingTask,
  defaultSubjectId = null,
  defaultDeadline,
}) => {
  const { subjects, addTask, updateTask, t } = useGradeBook();
  const activeSubjects = subjects.filter((s) => !s.archived);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [category, setCategory] = useState<TaskCategory>('Домаћи задатак');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState(todayIso());
  const [priority, setPriority] = useState<TaskPriority>('Средњи');
  const [status, setStatus] = useState<TaskStatus>('Није започето');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTask) {
      setTitle(editingTask.title);
      setSubjectId(editingTask.subjectId || '');
      setCategory(editingTask.category);
      setDescription(editingTask.description || '');
      setDeadline(editingTask.deadline);
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
    } else {
      setTitle('');
      setSubjectId(defaultSubjectId || '');
      setCategory('Домаћи задатак');
      setDescription('');
      setDeadline(defaultDeadline || todayIso());
      setPriority('Средњи');
      setStatus('Није започето');
    }
  }, [open, editingTask, defaultSubjectId, defaultDeadline]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t('Унесите назив обавезе.'));
      return;
    }
    if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      setError(t('Унесите исправан рок.'));
      return;
    }
    setSaving(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.id, {
          title,
          subjectId: subjectId || null,
          category,
          description,
          deadline,
          priority,
          status,
        });
      } else {
        await addTask({
          title,
          subjectId: subjectId || null,
          category,
          description,
          deadline,
          priority,
          status,
        });
      }
      onClose();
    } catch {
      setError(t('Грешка при чувању обавезе.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? t('Измени обавезу') : t('Додај обавезу')}
      subtitle={t('Обавезе са роком аутоматски се приказују у календару')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Назив обавезе *')}
          </label>
          <input
            type="text"
            value={title}
            maxLength={FIELD_LIMITS.taskTitle}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('Нпр. Контролни из математике или Збирка страна 45')}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Предмет')}
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="">{t('Општа обавеза')}</option>
              {activeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.name)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Категорија *')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(c)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Рок *')}
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Приоритет')}
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(p)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Статус')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {TASK_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t(st)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Опис (опционо)')}
          </label>
          <textarea
            value={description}
            maxLength={FIELD_LIMITS.taskDescription}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder={t('Детаљи, градиво за припрему, линкови...')}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
          />
        </div>

        {error && <p className="text-xs text-[var(--status-error)]">{error}</p>}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          >
            {t('Откажи')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? t('Чување...') : editingTask ? t('Сачувај измене') : t('Додај обавезу')}
          </button>
        </div>
      </form>
    </Modal>
  );
};
