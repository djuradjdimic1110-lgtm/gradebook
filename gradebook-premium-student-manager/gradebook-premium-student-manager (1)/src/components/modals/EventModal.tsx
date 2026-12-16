import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useGradeBook } from '../../context/GradeBookContext';
import { todayIso } from '../../lib/calculations';
import {
  EVENT_TYPES,
  FIELD_LIMITS,
  type CalendarEvent,
  type EventType,
} from '../../types/gradebook';
import { Modal } from './Modal';

interface EventModalProps {
  open: boolean;
  onClose: () => void;
  editingEvent?: CalendarEvent | null;
  defaultDate?: string;
}

export const EventModal: React.FC<EventModalProps> = ({
  open,
  onClose,
  editingEvent,
  defaultDate,
}) => {
  const { subjects, addEvent, updateEvent, deleteEvent, t } = useGradeBook();
  const activeSubjects = subjects.filter((s) => !s.archived);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [type, setType] = useState<EventType>('Тест');
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingEvent) {
      setTitle(editingEvent.title);
      setSubjectId(editingEvent.subjectId || '');
      setType(editingEvent.type);
      setDate(editingEvent.date);
      setTime(editingEvent.time || '');
      setDescription(editingEvent.description || '');
    } else {
      setTitle('');
      setSubjectId('');
      setType('Тест');
      setDate(defaultDate || todayIso());
      setTime('');
      setDescription('');
    }
  }, [open, editingEvent, defaultDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t('Унесите назив догађаја.'));
      return;
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError(t('Унесите исправан датум.'));
      return;
    }
    setSaving(true);
    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, {
          title,
          subjectId: subjectId || null,
          type,
          date,
          time,
          description,
        });
      } else {
        await addEvent({
          title,
          subjectId: subjectId || null,
          type,
          date,
          time,
          description,
        });
      }
      onClose();
    } catch {
      setError(t('Грешка при чувању догађаја.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingEvent) return;
    setSaving(true);
    try {
      await deleteEvent(editingEvent.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEvent ? t('Уреди догађај') : t('Додај догађај у календар')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Назив догађаја *')}
          </label>
          <input
            type="text"
            value={title}
            maxLength={FIELD_LIMITS.eventTitle}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('Нпр. Писмени из српског или Консултације')}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Тип догађаја')}
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as EventType)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {EVENT_TYPES.map((evType) => (
                <option key={evType} value={evType}>
                  {t(evType)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Предмет (опционо)')}
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="">{t('Лични / општи догађај')}</option>
              {activeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.name)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Датум *')}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Време (опционо)')}
            </label>
            <input
              type="time"
              value={time}
              maxLength={FIELD_LIMITS.eventTime}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Напомена')}
          </label>
          <textarea
            value={description}
            maxLength={FIELD_LIMITS.eventDescription}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder={t('Учионица, градиво или кратка белешка...')}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
          />
        </div>

        {error && <p className="text-xs text-[var(--status-error)]">{error}</p>}

        <div className="flex items-center justify-between gap-2 pt-2">
          {editingEvent ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-[var(--status-error)] hover:bg-[var(--status-error)]/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {t('Обриши')}
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2.5">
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
              {saving ? t('Чување...') : editingEvent ? t('Сачувај') : t('Додај')}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
