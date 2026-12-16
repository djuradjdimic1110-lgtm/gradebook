import React, { useEffect, useState } from 'react';
import { useGradeBook } from '../../context/GradeBookContext';
import { todayIso } from '../../lib/calculations';
import {
  FIELD_LIMITS,
  GRADE_TYPES,
  type Grade,
  type GradeType,
  type GradeValue,
} from '../../types/gradebook';
import { Modal } from './Modal';

interface GradeModalProps {
  open: boolean;
  onClose: () => void;
  editingGrade?: Grade | null;
  defaultSubjectId?: string;
  defaultProgramType?: 'regular' | 'elective';
  defaultChapterId?: string | null;
}

export const GradeModal: React.FC<GradeModalProps> = ({
  open,
  onClose,
  editingGrade,
  defaultSubjectId,
  defaultProgramType = 'regular',
  defaultChapterId = null,
}) => {
  const { subjects, mathChapters, addGrade, updateGrade, t } = useGradeBook();
  const activeSubjects = subjects.filter((s) => !s.archived);

  const [subjectId, setSubjectId] = useState('');
  const [programType, setProgramType] = useState<'regular' | 'elective'>('regular');
  const [chapterId, setChapterId] = useState<string>('');
  const [value, setValue] = useState<GradeValue>(5);
  const [date, setDate] = useState(todayIso());
  const [type, setType] = useState<GradeType>('Усмено одговарање');
  const [description, setDescription] = useState('');
  const [teacherComment, setTeacherComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingGrade) {
      setSubjectId(editingGrade.subjectId);
      setProgramType(editingGrade.programType || 'regular');
      setChapterId(editingGrade.chapterId || '');
      setValue(editingGrade.value);
      setDate(editingGrade.date);
      setType(editingGrade.type);
      setDescription(editingGrade.description || '');
      setTeacherComment(editingGrade.teacherComment || '');
    } else {
      setSubjectId(defaultSubjectId || activeSubjects[0]?.id || '');
      setProgramType(defaultProgramType);
      setChapterId(defaultChapterId || '');
      setValue(5);
      setDate(todayIso());
      setType('Усмено одговарање');
      setDescription('');
      setTeacherComment('');
    }
  }, [open, editingGrade, defaultSubjectId, defaultProgramType, defaultChapterId]);

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const subjectChapters = mathChapters.filter((c) => c.subjectId === subjectId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      setError(t('Изаберите предмет.'));
      return;
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError(t('Унесите исправан датум.'));
      return;
    }
    if (selectedSubject?.isMathematics && programType === 'elective' && subjectChapters.length > 0 && !chapterId) {
      setError(t('Изаберите поглавље изборног програма.'));
      return;
    }

    setSaving(true);
    try {
      const effectiveProgram = selectedSubject?.isMathematics ? programType : 'regular';
      const effectiveChapter =
        effectiveProgram === 'elective' && chapterId ? chapterId : null;

      if (editingGrade) {
        await updateGrade(editingGrade.id, {
          subjectId,
          programType: effectiveProgram,
          chapterId: effectiveChapter,
          value,
          date,
          type,
          description,
          teacherComment,
        });
      } else {
        await addGrade({
          subjectId,
          programType: effectiveProgram,
          chapterId: effectiveChapter,
          value,
          date,
          type,
          description,
          teacherComment,
        });
      }
      onClose();
    } catch {
      setError(t('Грешка при чувању оцене. Проверите везу.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingGrade ? t('Измени оцену') : t('Додај оцену')}
      subtitle={t('Оцена се аутоматски урачунава у тренутни просек предмета')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Предмет *')}
          </label>
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setProgramType('regular');
              setChapterId('');
            }}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            {activeSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name)}
              </option>
            ))}
          </select>
        </div>

        {selectedSubject?.isMathematics && (
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-3 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Део наставе (Математика)')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProgramType('regular');
                    setChapterId('');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    programType === 'regular'
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t('Редовна настава')}
                </button>
                <button
                  type="button"
                  onClick={() => setProgramType('elective')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    programType === 'elective'
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t('Изборни програм')}
                </button>
              </div>
            </div>

            {programType === 'elective' && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {t('Поглавље изборног програма')}
                </label>
                {subjectChapters.length > 0 ? (
                  <select
                    value={chapterId}
                    onChange={(e) => setChapterId(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="">{t('— Изабери поглавље —')}</option>
                    {subjectChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {t(c.name)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    {t('Још нема додатих поглавља у изборном програму. Оцена ће бити сачувана под изборним програмом.')}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Оцена (1–5) *')}
          </label>
          <div className="grid grid-cols-5 gap-2">
            {([1, 2, 3, 4, 5] as GradeValue[]).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setValue(num)}
                className={`py-2.5 rounded-md text-sm font-mono-num font-semibold border transition-colors cursor-pointer ${
                  value === num
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
                }`}
              >
                {num}
              </button>
            ))}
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
              {t('Тип оцене *')}
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as GradeType)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {GRADE_TYPES.map((gt) => (
                <option key={gt} value={gt}>
                  {t(gt)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Опис / област (опционо)')}
          </label>
          <input
            type="text"
            value={description}
            maxLength={FIELD_LIMITS.gradeDescription}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('Нпр. Тригонометријске функције или Лектира')}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {t('Напомена наставника (опционо)')}
          </label>
          <textarea
            value={teacherComment}
            maxLength={FIELD_LIMITS.teacherComment}
            onChange={(e) => setTeacherComment(e.target.value)}
            rows={2}
            placeholder={t('Додатни коментар или препорука за рад...')}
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
            {saving ? t('Чување...') : editingGrade ? t('Сачувај измене') : t('Сачувај оцену')}
          </button>
        </div>
      </form>
    </Modal>
  );
};
