import React, { useEffect, useMemo, useState } from 'react';
import { Save, Sparkles } from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  calculateFacultyPoints,
  calculateMalaMaturaPoints,
  getOverallFinalAverage,
  getOverallProvisionalAverage,
} from '../lib/calculations';
import type { EnrollmentMode } from '../types/gradebook';

const ELECTIVE_OPTIONS = ['Биологија', 'Географија', 'Историја', 'Физика', 'Хемија'];

export const EnrollmentPointsPage: React.FC = () => {
  const {
    profile,
    subjects,
    grades,
    enrollmentPlan,
    saveEnrollmentPlan,
    t,
  } = useGradeBook();

  const defaultMode: EnrollmentMode =
    enrollmentPlan?.mode || (profile?.schoolType === 'Основна школа' ? 'mala_matura' : 'fakultet');

  const [mode, setMode] = useState<EnrollmentMode>(defaultMode);
  const [primaryAvg6, setPrimaryAvg6] = useState<number>(enrollmentPlan?.primaryAvg6 ?? 4.5);
  const [primaryAvg7, setPrimaryAvg7] = useState<number>(enrollmentPlan?.primaryAvg7 ?? 4.5);
  const [primaryAvg8, setPrimaryAvg8] = useState<number>(enrollmentPlan?.primaryAvg8 ?? 4.5);
  const [serbianPoints, setSerbianPoints] = useState<number>(enrollmentPlan?.serbianPoints ?? 11);
  const [mathPoints, setMathPoints] = useState<number>(enrollmentPlan?.mathPoints ?? 11);
  const [electivePoints, setElectivePoints] = useState<number>(enrollmentPlan?.electivePoints ?? 10);
  const [electiveSubject, setElectiveSubject] = useState<string>(
    enrollmentPlan?.electiveSubject || 'Биологија'
  );

  const [highAvg1, setHighAvg1] = useState<number>(enrollmentPlan?.highAvg1 ?? 4.5);
  const [highAvg2, setHighAvg2] = useState<number>(enrollmentPlan?.highAvg2 ?? 4.5);
  const [highAvg3, setHighAvg3] = useState<number>(enrollmentPlan?.highAvg3 ?? 4.5);
  const [highAvg4, setHighAvg4] = useState<number>(enrollmentPlan?.highAvg4 ?? 4.5);
  const [entrancePoints, setEntrancePoints] = useState<number>(
    enrollmentPlan?.entrancePoints ?? 45
  );
  const [targetThreshold, setTargetThreshold] = useState<number>(
    enrollmentPlan?.targetThreshold ?? 85
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!enrollmentPlan) return;
    setMode(enrollmentPlan.mode);
    setPrimaryAvg6(enrollmentPlan.primaryAvg6);
    setPrimaryAvg7(enrollmentPlan.primaryAvg7);
    setPrimaryAvg8(enrollmentPlan.primaryAvg8);
    setSerbianPoints(enrollmentPlan.serbianPoints);
    setMathPoints(enrollmentPlan.mathPoints);
    setElectivePoints(enrollmentPlan.electivePoints);
    setElectiveSubject(enrollmentPlan.electiveSubject || 'Биологија');
    setHighAvg1(enrollmentPlan.highAvg1);
    setHighAvg2(enrollmentPlan.highAvg2);
    setHighAvg3(enrollmentPlan.highAvg3);
    setHighAvg4(enrollmentPlan.highAvg4);
    setEntrancePoints(enrollmentPlan.entrancePoints);
    setTargetThreshold(enrollmentPlan.targetThreshold);
  }, [enrollmentPlan]);

  const currentGradeBookAvg = useMemo(() => {
    const finalRes = getOverallFinalAverage(subjects);
    if (finalRes.average !== null) return Number(finalRes.average.toFixed(2));
    const prov = getOverallProvisionalAverage(subjects, grades);
    return prov !== null ? Number(prov.toFixed(2)) : null;
  }, [subjects, grades]);

  const malaMatura = useMemo(
    () =>
      calculateMalaMaturaPoints({
        avg6: primaryAvg6,
        avg7: primaryAvg7,
        avg8: primaryAvg8,
        serbian: serbianPoints,
        math: mathPoints,
        elective: electivePoints,
      }),
    [primaryAvg6, primaryAvg7, primaryAvg8, serbianPoints, mathPoints, electivePoints]
  );

  const faculty = useMemo(
    () =>
      calculateFacultyPoints({
        avg1: highAvg1,
        avg2: highAvg2,
        avg3: highAvg3,
        avg4: highAvg4,
        entrance: entrancePoints,
      }),
    [highAvg1, highAvg2, highAvg3, highAvg4, entrancePoints]
  );

  const activeTotal = mode === 'mala_matura' ? malaMatura.totalPoints : faculty.totalPoints;
  const activeSchool = mode === 'mala_matura' ? malaMatura.schoolPoints : faculty.schoolPoints;
  const activeExam = mode === 'mala_matura' ? malaMatura.examPoints : faculty.entrancePoints;
  const diffToTarget = Number((activeTotal - targetThreshold).toFixed(2));

  const applyCurrentAvgToCurrentGrade = () => {
    if (currentGradeBookAvg === null) return;
    const lvl = profile?.gradeLevel || '';
    if (mode === 'mala_matura') {
      if (lvl.includes('VI') && !lvl.includes('VII')) setPrimaryAvg6(currentGradeBookAvg);
      else if (lvl.includes('VII') && !lvl.includes('VIII')) setPrimaryAvg7(currentGradeBookAvg);
      else setPrimaryAvg8(currentGradeBookAvg);
    } else {
      if (lvl.startsWith('I ')) setHighAvg1(currentGradeBookAvg);
      else if (lvl.startsWith('II ')) setHighAvg2(currentGradeBookAvg);
      else if (lvl.startsWith('III ')) setHighAvg3(currentGradeBookAvg);
      else setHighAvg4(currentGradeBookAvg);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveEnrollmentPlan({
        mode,
        primaryAvg6,
        primaryAvg7,
        primaryAvg8,
        serbianPoints,
        mathPoints,
        electivePoints,
        electiveSubject,
        highAvg1,
        highAvg2,
        highAvg3,
        highAvg4,
        entrancePoints,
        targetThreshold,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Mode Bar */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setMode('mala_matura')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
              mode === 'mala_matura'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            {t('Мала матура (Средња школа)')}
          </button>
          <button
            type="button"
            onClick={() => setMode('fakultet')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
              mode === 'fakultet'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            {t('Упис на факултет')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentGradeBookAvg !== null && (
            <button
              type="button"
              onClick={applyCurrentAvgToCurrentGrade}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              {t(`Повуци просек (${currentGradeBookAvg.toFixed(2)})`)}
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {t('Сачувај прорачун')}
          </button>
        </div>
      </div>

      {/* Ruled Score Summary */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Укупно бодова')}
          </div>
          <div className="mt-1 text-2xl font-mono-num font-bold text-[var(--accent)]">
            {activeTotal.toFixed(2)} <span className="text-sm font-normal text-[var(--text-muted)]">/ 100</span>
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {mode === 'mala_matura' ? t('Упис у средњу школу') : t('Упис на факултет')}
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Успех из школе')}
          </div>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
            {activeSchool.toFixed(2)}{' '}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              / {mode === 'mala_matura' ? 60 : 40}
            </span>
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {mode === 'mala_matura' ? t('6, 7. и 8. разред × 4') : t('I–IV разред × 2')}
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {mode === 'mala_matura' ? t('Завршни испит') : t('Пријемни испит')}
          </div>
          <div className="mt-1 text-2xl font-mono-num font-semibold text-[var(--text-primary)]">
            {activeExam.toFixed(2)}{' '}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              / {mode === 'mala_matura' ? 40 : 60}
            </span>
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {mode === 'mala_matura' ? t('Српски + Матем. + Изборни') : t('Резултат теста')}
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Однос према прагу')}
          </div>
          <div
            className={`mt-1 text-2xl font-mono-num font-semibold ${
              diffToTarget >= 0 ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
            }`}
          >
            {diffToTarget >= 0 ? `+${diffToTarget.toFixed(2)}` : diffToTarget.toFixed(2)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {t('Циљни праг')}: <span className="font-mono-num">{targetThreshold.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Form Panels */}
      {mode === 'mala_matura' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t('Школски успех (до 60 поена)')}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {t('Сваки разред носи просек × 4 поена (максимално 20 по разреду).')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('6. разред просек')}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={5}
                  value={primaryAvg6}
                  onChange={(e) => setPrimaryAvg6(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
                <span className="text-[11px] font-mono-num text-[var(--text-muted)] mt-1 block">
                  {(Math.min(5, Math.max(0, primaryAvg6 || 0)) * 4).toFixed(2)} {t('бод.')}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('7. разред просек')}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={5}
                  value={primaryAvg7}
                  onChange={(e) => setPrimaryAvg7(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
                <span className="text-[11px] font-mono-num text-[var(--text-muted)] mt-1 block">
                  {(Math.min(5, Math.max(0, primaryAvg7 || 0)) * 4).toFixed(2)} {t('бод.')}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('8. разред просек')}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={5}
                  value={primaryAvg8}
                  onChange={(e) => setPrimaryAvg8(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
                <span className="text-[11px] font-mono-num text-[var(--text-muted)] mt-1 block">
                  {(Math.min(5, Math.max(0, primaryAvg8 || 0)) * 4).toFixed(2)} {t('бод.')}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t('Завршни испит (до 40 поена)')}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {t('Унесите поене са тестова (Српски 0–14, Математика 0–14, Изборни 0–12).')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('Српски / матерњи (0–14)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={14}
                  value={serbianPoints}
                  onChange={(e) => setSerbianPoints(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('Математика (0–14)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={14}
                  value={mathPoints}
                  onChange={(e) => setMathPoints(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('Изабрани предмет')}
                </label>
                <select
                  value={electiveSubject}
                  onChange={(e) => setElectiveSubject(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {ELECTIVE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {t(opt)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('Поени изборни (0–12)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={12}
                  value={electivePoints}
                  onChange={(e) => setElectivePoints(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)]">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t('Циљни праг жељене школе (нпр. прошлогодишњи минимум)')}
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={100}
                value={targetThreshold}
                onChange={(e) => setTargetThreshold(Number(e.target.value))}
                className="w-full sm:w-52 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-sm font-mono-num text-[var(--text-primary)]"
              />
            </div>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t('Успех из средње школе (до 40 поена)')}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {t('Збир просека од I до IV разреда помножен са 2 (макс. 10 по разреду).')}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'I разред', val: highAvg1, set: setHighAvg1 },
                { label: 'II разред', val: highAvg2, set: setHighAvg2 },
                { label: 'III разред', val: highAvg3, set: setHighAvg3 },
                { label: 'IV разред', val: highAvg4, set: setHighAvg4 },
              ].map((item) => (
                <div key={item.label}>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    {t(item.label)}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={5}
                    value={item.val}
                    onChange={(e) => item.set(Number(e.target.value))}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                  />
                  <span className="text-[11px] font-mono-num text-[var(--text-muted)] mt-1 block">
                    {(Math.min(5, Math.max(0, item.val || 0)) * 2).toFixed(2)} {t('бод.')}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t('Пријемни испит и циљни праг (до 60 поена)')}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {t('Унесите очекиване или освојене бодове са пријемног и праг за буџет / упис.')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('Пријемни испит (0–60)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={60}
                  value={entrancePoints}
                  onChange={(e) => setEntrancePoints(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t('Циљни праг (нпр. буџет)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  value={targetThreshold}
                  onChange={(e) => setTargetThreshold(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3 text-xs text-[var(--text-secondary)]">
              {t('Потребно на пријемном за циљни праг')}:{' '}
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {Math.max(0, Math.min(60, targetThreshold - faculty.schoolPoints)).toFixed(2)} / 60
              </span>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
