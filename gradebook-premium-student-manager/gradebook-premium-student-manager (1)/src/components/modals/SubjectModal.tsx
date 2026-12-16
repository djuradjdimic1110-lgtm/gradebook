import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useGradeBook } from '../../context/GradeBookContext';
import { SERBIAN_SUBJECTS_CATALOG } from '../../lib/schoolSubjectsCatalog';
import {
  FIELD_LIMITS,
  SUBJECT_COLORS,
  type GradeValue,
  type Subject,
} from '../../types/gradebook';
import { Modal } from './Modal';

interface SubjectModalProps {
  open: boolean;
  onClose: () => void;
  editingSubject?: Subject | null;
}

export const SubjectModal: React.FC<SubjectModalProps> = ({
  open,
  onClose,
  editingSubject,
}) => {
  const { subjects, profile, addSubject, updateSubject, t } = useGradeBook();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [countsTowardAverage, setCountsTowardAverage] = useState(true);
  const [archived, setArchived] = useState(false);
  const [initialGrades, setInitialGrades] = useState<GradeValue[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setInitialGrades([]);
    if (editingSubject) {
      setName(editingSubject.name);
      setDescription(editingSubject.description || '');
      setColor(editingSubject.color || SUBJECT_COLORS[0]);
      setCountsTowardAverage(editingSubject.countsTowardAverage);
      setArchived(editingSubject.archived);
    } else {
      setName('');
      setDescription('');
      setColor(SUBJECT_COLORS[0]);
      setCountsTowardAverage(true);
      setArchived(false);
    }
  }, [open, editingSubject]);

  const catalogSuggestions = useMemo(() => {
    if (editingSubject) return [];
    const q = name.trim().toLowerCase();
    const existingNames = new Set(subjects.map((s) => s.name.trim().toLowerCase()));
    const schoolType = profile?.schoolType || 'Средња школа';
    return SERBIAN_SUBJECTS_CATALOG.filter((item) => {
      if (existingNames.has(item.name.toLowerCase())) return false;
      if (!q) return item.schoolTypes.includes(schoolType);
      return item.name.toLowerCase().includes(q);
    }).slice(0, 6);
  }, [editingSubject, name, subjects, profile?.schoolType]);

  const previewAverage = useMemo(() => {
    if (initialGrades.length === 0) return null;
    const sum = initialGrades.reduce((a, b) => a + b, 0);
    return sum / initialGrades.length;
  }, [initialGrades]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t('Назив предмета је обавезан.'));
      return;
    }
    setSaving(true);
    try {
      if (editingSubject) {
        await updateSubject(editingSubject.id, {
          name,
          description,
          color,
          countsTowardAverage,
          archived,
        });
      } else {
        await addSubject({
          name,
          description,
          color,
          countsTowardAverage,
          initialGrades,
        });
      }
      onClose();
    } catch {
      setError(t('Грешка при чувању предмета.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSubject ? t('Уреди предмет') : t('Додај нови предмет')}
      subtitle={t('Сви предмети се могу уређивати, архивирати или искључити из просека')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Назив предмета *')}
          </label>
          <input
            type="text"
            value={name}
            maxLength={FIELD_LIMITS.subjectName}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('Нпр. Физика или Грађанско васпитање')}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            required
          />

          {!editingSubject && catalogSuggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {catalogSuggestions.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setName(cat.name);
                    setDescription(cat.description);
                    setColor(cat.color);
                    setCountsTowardAverage(cat.countsTowardAverage);
                  }}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 hover:border-[var(--accent)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  {t(cat.name)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Опис предмета (опционо)')}
          </label>
          <textarea
            value={description}
            maxLength={FIELD_LIMITS.subjectDescription}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder={t('Кратак опис градива, наставник или напомена...')}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            {t('Боја предмета')}
          </label>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`${t('Изабери боју')} ${c}`}
                className={`w-7 h-7 rounded-md transition-transform cursor-pointer ${
                  color === c
                    ? 'ring-2 ring-offset-2 ring-[var(--text-primary)] ring-offset-[var(--bg-card)] scale-105'
                    : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {!editingSubject && (
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t('Почетне оцене (опционо)')}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {t('Тренутни просек')}:{' '}
                <strong className="font-mono-num text-[var(--text-primary)]">
                  {previewAverage !== null ? previewAverage.toFixed(2) : '—'}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {([1, 2, 3, 4, 5] as GradeValue[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setInitialGrades((prev) => [...prev, val])}
                  className="w-8 h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-xs font-mono-num font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  +{val}
                </button>
              ))}
            </div>

            {initialGrades.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {initialGrades.map((g, idx) => (
                  <button
                    key={`init_g_${idx}`}
                    type="button"
                    onClick={() =>
                      setInitialGrades((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-mono-num font-semibold text-[var(--text-primary)] hover:border-[var(--status-error)] cursor-pointer"
                  >
                    {g}
                    <X className="w-3 h-3 text-[var(--text-muted)]" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <label className="flex items-start gap-3 p-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 cursor-pointer">
          <input
            type="checkbox"
            checked={countsTowardAverage}
            onChange={(e) => setCountsTowardAverage(e.target.checked)}
            className="mt-0.5 rounded accent-[var(--accent)]"
          />
          <div>
            <span className="block text-sm font-medium text-[var(--text-primary)]">
              {t('Рачуна се у општи и тренутни просек')}
            </span>
            <span className="block text-xs text-[var(--text-muted)] mt-0.5">
              {t('Искључите за изборне предмете који се не оцењују бројчано у просеку (нпр. Грађанско / Верска настава).')}
            </span>
          </div>
        </label>

        {editingSubject && (
          <label className="flex items-center gap-3 p-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 cursor-pointer">
            <input
              type="checkbox"
              checked={archived}
              onChange={(e) => setArchived(e.target.checked)}
              className="rounded accent-[var(--accent)]"
            />
            <div>
              <span className="block text-sm font-medium text-[var(--text-primary)]">
                {t('Архивиран предмет')}
              </span>
              <span className="block text-xs text-[var(--text-muted)]">
                {t('Архивирани предмети се скривају из активног прегледа и просека.')}
              </span>
            </div>
          </label>
        )}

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
            {saving ? t('Чување...') : editingSubject ? t('Сачувај измене') : t('Додај предмет')}
          </button>
        </div>
      </form>
    </Modal>
  );
};
