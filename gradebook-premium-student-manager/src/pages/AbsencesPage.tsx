import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import { formatDateDisplay, todayIso } from '../lib/calculations';
import {
  ABSENCE_STATUSES,
  FIELD_LIMITS,
  type Absence,
  type AbsenceStatus,
} from '../types/gradebook';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';
import { Modal } from '../components/modals/Modal';

export const AbsencesPage: React.FC = () => {
  const {
    subjects,
    absences,
    profile,
    addAbsence,
    updateAbsence,
    deleteAbsence,
    t,
  } = useGradeBook();

  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [subjectId, setSubjectId] = useState('');
  const [lessonCount, setLessonCount] = useState(1);
  const [status, setStatus] = useState<AbsenceStatus>('На чекању');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Absence | null>(null);

  const summary = useMemo(() => {
    let total = 0;
    let justified = 0;
    let unjustified = 0;
    let pending = 0;
    for (const a of absences) {
      total += a.lessonCount;
      if (a.status === 'Оправдан') justified += a.lessonCount;
      else if (a.status === 'Неоправдан') unjustified += a.lessonCount;
      else pending += a.lessonCount;
    }
    return { total, justified, unjustified, pending };
  }, [absences]);

  const filtered = useMemo(() => {
    return absences.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (subjectFilter !== 'all' && (a.subjectId || 'general') !== subjectFilter) return false;
      return true;
    });
  }, [absences, statusFilter, subjectFilter]);

  const conductNote = useMemo(() => {
    if (summary.unjustified >= 25) return t('Упозорење: 25+ неоправданих (ризик по владање)');
    if (summary.unjustified >= 15) return t('Праг од 15+ неоправданих часова');
    if (summary.unjustified >= 9) return t('Праг од 9+ неоправданих часова');
    if (summary.unjustified >= 5) return t('Праг од 5+ неоправданих часова');
    return t('Уредно похађање наставе');
  }, [summary.unjustified, t]);

  const handleOpenAdd = () => {
    setDate(todayIso());
    setSubjectId('');
    setLessonCount(1);
    setStatus('На чекању');
    setReason('');
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addAbsence({
        date,
        subjectId: subjectId || null,
        lessonCount,
        status,
        reason,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Ruled Summary Band */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Укупно часова')}
          </div>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
            {summary.total}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {absences.length} {t('евидентираних уписа')}
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Оправдани')}
          </div>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--status-success)]">
            {summary.justified}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {t('Са оправдањем')}
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Неоправдани')}
          </div>
          <div
            className={`mt-1 text-2xl font-mono-num font-semibold ${
              summary.unjustified > 0 ? 'text-[var(--status-error)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {summary.unjustified}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5 truncate">{conductNote}</div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('На чекању')}
          </div>
          <div
            className={`mt-1 text-2xl font-mono-num font-semibold ${
              summary.pending > 0 ? 'text-[var(--status-warning)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {summary.pending}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {t('Чека се оправдање')}
          </div>
        </div>
      </div>

      {/* Filters & Action */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви статуси')}</option>
            {ABSENCE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(s)}
              </option>
            ))}
          </select>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви предмети')}</option>
            <option value="general">{t('Цео дан / опште')}</option>
            {subjects
              .filter((s) => !s.archived)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.name)}
                </option>
              ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('Додај изостанак')}
        </button>
      </div>

      {/* Absences Table */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--text-muted)]">
            {t('Нема евидентираних изостанака за изабрани филтер.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 px-4 font-semibold">{t('Датум')}</th>
                  <th className="py-2.5 px-4 font-semibold">{t('Предмет / Дан')}</th>
                  <th className="py-2.5 px-4 font-semibold">{t('Часова')}</th>
                  <th className="py-2.5 px-4 font-semibold">{t('Разлог / Напомена')}</th>
                  <th className="py-2.5 px-4 font-semibold">{t('Статус')}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{t('Акције')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {filtered.map((a) => {
                  const subj = a.subjectId ? subjectMap.get(a.subjectId) : null;
                  return (
                    <tr key={a.id} className="hover:bg-[var(--bg-secondary)]/30">
                      <td className="py-2.5 px-4 font-mono-num text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {formatDateDisplay(a.date, dateFmt)}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-medium text-[var(--text-primary)]">
                        {subj ? t(subj.name) : t('Цео дан / опште')}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-xs font-semibold text-[var(--text-primary)]">
                        {a.lessonCount}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[var(--text-secondary)] max-w-[260px] truncate">
                        {a.reason || '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          value={a.status}
                          onChange={(e) =>
                            updateAbsence(a.id, { status: e.target.value as AbsenceStatus })
                          }
                          className={`rounded border px-2 py-1 text-xs font-medium bg-[var(--bg-secondary)] cursor-pointer focus:outline-none ${
                            a.status === 'Оправдан'
                              ? 'border-[var(--status-success)]/40 text-[var(--status-success)]'
                              : a.status === 'Неоправдан'
                                ? 'border-[var(--status-error)]/40 text-[var(--status-error)]'
                                : 'border-[var(--status-warning)]/40 text-[var(--status-warning)]'
                          }`}
                        >
                          {ABSENCE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {t(st)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDeleting(a)}
                          className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                          title={t('Обриши изостанак')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Absence Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t('Нови изостанак')}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Датум')} *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Број часова (1–10)')} *
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={lessonCount}
                onChange={(e) => setLessonCount(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                required
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Предмет (опционо)')}
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">{t('Цео дан / опште')}</option>
                {subjects
                  .filter((s) => !s.archived)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {t(s.name)}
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
                onChange={(e) => setStatus(e.target.value as AbsenceStatus)}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                {ABSENCE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t(st)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Разлог / напомена')}
            </label>
            <input
              type="text"
              value={reason}
              maxLength={FIELD_LIMITS.absenceReason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('Нпр. Лекарско оправдање, такмичење...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
            >
              {t('Откажи')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer disabled:opacity-50"
            >
              {t('Сачувај')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) {
            await deleteAbsence(deleting.id);
            setDeleting(null);
          }
        }}
        title={t('Обриши изостанак')}
        message={t('Да ли сте сигурни да желите трајно да обришете овај упис?')}
      />
    </div>
  );
};
