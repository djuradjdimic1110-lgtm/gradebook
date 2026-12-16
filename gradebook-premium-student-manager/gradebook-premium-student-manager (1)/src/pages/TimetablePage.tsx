import React, { useMemo, useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  FIELD_LIMITS,
  type TimetableEntry,
  type TimetableShift,
} from '../types/gradebook';
import { Modal } from '../components/modals/Modal';

const DAY_LABELS: { day: number; label: string; short: string }[] = [
  { day: 1, label: 'Понедељак', short: 'Пон' },
  { day: 2, label: 'Уторак', short: 'Уто' },
  { day: 3, label: 'Среда', short: 'Сре' },
  { day: 4, label: 'Четвртак', short: 'Чет' },
  { day: 5, label: 'Петак', short: 'Пет' },
  { day: 6, label: 'Субота', short: 'Суб' },
];

const DEFAULT_BELLS: Record<TimetableShift, [string, string][]> = {
  Преподне: [
    ['08:00', '08:45'],
    ['08:50', '09:35'],
    ['09:55', '10:40'],
    ['10:45', '11:30'],
    ['11:40', '12:25'],
    ['12:30', '13:15'],
    ['13:20', '14:05'],
    ['14:10', '14:55'],
  ],
  Поподне: [
    ['14:00', '14:45'],
    ['14:50', '15:35'],
    ['15:55', '16:40'],
    ['16:45', '17:30'],
    ['17:40', '18:25'],
    ['18:30', '19:15'],
    ['19:20', '20:05'],
    ['20:10', '20:55'],
  ],
};

export const TimetablePage: React.FC = () => {
  const {
    subjects,
    timetable,
    upsertTimetableEntry,
    deleteTimetableEntry,
    copyTimetableShift,
    t,
  } = useGradeBook();

  const [shift, setShift] = useState<TimetableShift>(() => {
    const h = new Date().getHours();
    return h >= 13 ? 'Поподне' : 'Преподне';
  });
  const [showSaturday, setShowSaturday] = useState(false);
  const [showEighthPeriod, setShowEighthPeriod] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimetableEntry | null>(null);
  const [slotDay, setSlotDay] = useState(1);
  const [slotPeriod, setSlotPeriod] = useState(1);
  const [subjectId, setSubjectId] = useState<string>('');
  const [customTitle, setCustomTitle] = useState('');
  const [room, setRoom] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('08:45');
  const [saving, setSaving] = useState(false);

  const activeSubjects = useMemo(() => subjects.filter((s) => !s.archived), [subjects]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const shiftEntries = useMemo(
    () => timetable.filter((e) => e.shift === shift),
    [timetable, shift]
  );

  const entryLookup = useMemo(() => {
    const map = new Map<string, TimetableEntry>();
    for (const item of shiftEntries) {
      map.set(`${item.dayOfWeek}-${item.period}`, item);
    }
    return map;
  }, [shiftEntries]);

  const visibleDays = useMemo(
    () => (showSaturday ? DAY_LABELS : DAY_LABELS.slice(0, 5)),
    [showSaturday]
  );
  const periodCount = showEighthPeriod ? 8 : 7;
  const periods = useMemo(() => Array.from({ length: periodCount }, (_, i) => i + 1), [periodCount]);

  // JS getDay(): 0=Sun, 1=Mon..6=Sat
  const jsDay = new Date().getDay();
  const todayDayNum = jsDay === 0 ? -1 : jsDay;

  const openSlotModal = (day: number, period: number) => {
    const existing = entryLookup.get(`${day}-${period}`) || null;
    const bell = DEFAULT_BELLS[shift][period - 1] || ['', ''];
    setEditingEntry(existing);
    setSlotDay(day);
    setSlotPeriod(period);
    setSubjectId(existing?.subjectId || '');
    setCustomTitle(existing?.customTitle || '');
    setRoom(existing?.room || '');
    setStartTime(existing?.startTime || bell[0]);
    setEndTime(existing?.endTime || bell[1]);
    setModalOpen(true);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId && !customTitle.trim()) return;
    setSaving(true);
    try {
      await upsertTimetableEntry({
        id: editingEntry?.id,
        shift,
        dayOfWeek: slotDay,
        period: slotPeriod,
        subjectId: subjectId || null,
        customTitle: customTitle.trim(),
        room: room.trim(),
        startTime: startTime.trim(),
        endTime: endTime.trim(),
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleClearSlot = async () => {
    if (!editingEntry) return;
    setSaving(true);
    try {
      await deleteTimetableEntry(editingEntry.id);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const otherShift: TimetableShift = shift === 'Преподне' ? 'Поподне' : 'Преподне';

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
            {(['Преподне', 'Поподне'] as TimetableShift[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setShift(s)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                  shift === s
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                {t(s === 'Преподне' ? 'Преподневна смена' : 'Поподневна смена')}
              </button>
            ))}
          </div>

          <span className="text-xs text-[var(--text-muted)] font-mono-num px-1">
            {shiftEntries.length} {t('уписаних часова')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50">
            <input
              type="checkbox"
              checked={showSaturday}
              onChange={(e) => setShowSaturday(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            {t('Субота')}
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50">
            <input
              type="checkbox"
              checked={showEighthPeriod}
              onChange={(e) => setShowEighthPeriod(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            {t('8. час')}
          </label>
          {shiftEntries.length > 0 && (
            <button
              type="button"
              onClick={() => copyTimetableShift(shift, otherShift)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {t(`Копирај у ${otherShift === 'Преподне' ? 'преподневну' : 'поподневну'}`)}
            </button>
          )}
        </div>
      </div>

      {/* Institutional Weekly Grid */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 px-3 font-semibold w-28 border-r border-[var(--border-subtle)]">
                  {t('Час / Време')}
                </th>
                {visibleDays.map((d) => {
                  const isToday = d.day === todayDayNum;
                  return (
                    <th
                      key={d.day}
                      className={`py-2.5 px-3 font-semibold border-r last:border-r-0 border-[var(--border-subtle)] ${
                        isToday ? 'text-[var(--accent)] bg-[var(--accent)]/5' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{t(d.label)}</span>
                        {isToday && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent)]/10 text-[var(--accent)]">
                            {t('Данас')}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {periods.map((period) => {
                const bell = DEFAULT_BELLS[shift][period - 1] || ['', ''];
                return (
                  <tr key={period} className="hover:bg-[var(--bg-secondary)]/20">
                    <td className="py-2.5 px-3 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]/30 align-top">
                      <div className="font-mono-num font-semibold text-[var(--text-primary)]">
                        {period}. {t('час')}
                      </div>
                      <div className="font-mono-num text-[11px] text-[var(--text-muted)] mt-0.5">
                        {bell[0]}–{bell[1]}
                      </div>
                    </td>
                    {visibleDays.map((d) => {
                      const entry = entryLookup.get(`${d.day}-${period}`);
                      const subj = entry?.subjectId ? subjectMap.get(entry.subjectId) : undefined;
                      const label = subj?.name || entry?.customTitle || '';
                      const isToday = d.day === todayDayNum;

                      return (
                        <td
                          key={d.day}
                          onClick={() => openSlotModal(d.day, period)}
                          className={`p-2 border-r last:border-r-0 border-[var(--border-subtle)] align-top cursor-pointer transition-colors hover:bg-[var(--bg-secondary)]/60 ${
                            isToday ? 'bg-[var(--accent)]/[0.02]' : ''
                          }`}
                        >
                          {entry && label ? (
                            <div
                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 min-h-[46px] flex flex-col justify-between"
                              style={{
                                borderLeftWidth: '3px',
                                borderLeftColor: subj?.color || 'var(--accent)',
                              }}
                            >
                              <div className="font-medium text-[var(--text-primary)] truncate">
                                {t(label)}
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] mt-0.5">
                                <span className="truncate">{entry.room || '—'}</span>
                                {entry.startTime && (
                                  <span className="font-mono-num shrink-0">{entry.startTime}</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="min-h-[46px] rounded border border-dashed border-transparent hover:border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)]/40 hover:text-[var(--text-muted)]">
                              <Plus className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slot Editor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${t(DAY_LABELS.find((d) => d.day === slotDay)?.label || '')} · ${slotPeriod}. ${t('час')} (${t(shift)})`}
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Предмет')}
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="">{t('— Изабери предмет или унеси слободан назив —')}</option>
              {activeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.name)}
                </option>
              ))}
            </select>
          </div>

          {!subjectId && (
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Слободан назив (нпр. Час одељењског старешине)')}
              </label>
              <input
                type="text"
                value={customTitle}
                maxLength={FIELD_LIMITS.timetableCustomTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={t('Нпр. ЧОС, Секција, Додатна настава...')}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Кабинет / учионица')}
              </label>
              <input
                type="text"
                value={room}
                maxLength={FIELD_LIMITS.timetableRoom}
                onChange={(e) => setRoom(e.target.value)}
                placeholder={t('Нпр. Каб. 14')}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Почетак')}
              </label>
              <input
                type="text"
                value={startTime}
                maxLength={FIELD_LIMITS.timetableTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="08:00"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t('Крај')}
              </label>
              <input
                type="text"
                value={endTime}
                maxLength={FIELD_LIMITS.timetableTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="08:45"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            {editingEntry ? (
              <button
                type="button"
                onClick={handleClearSlot}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-[var(--status-error)]/30 text-[var(--status-error)] hover:bg-[var(--status-error)]/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('Уклони час')}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
              >
                {t('Откажи')}
              </button>
              <button
                type="submit"
                disabled={saving || (!subjectId && !customTitle.trim())}
                className="px-4 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer disabled:opacity-50"
              >
                {t('Сачувај')}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
