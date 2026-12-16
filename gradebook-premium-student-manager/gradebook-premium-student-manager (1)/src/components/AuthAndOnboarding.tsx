import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  getSuggestedCatalogFor,
  PRIMARY_GRADE_LEVELS,
  SECONDARY_GRADE_LEVELS,
  SERBIAN_SUBJECTS_CATALOG,
} from '../lib/schoolSubjectsCatalog';
import {
  FIELD_LIMITS,
  SUBJECT_COLORS,
  type GradeValue,
  type SchoolType,
} from '../types/gradebook';
import { PWAInstallButton } from './PWAWidgets';
import { PrivacyModal } from './modals/PrivacyModal';

export const LoginScreen: React.FC = () => {
  const { loginWithGoogle, startGuestMode, script, setScript, t } = useGradeBook();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await loginWithGoogle();
    } catch {
      setError('Пријава путем Google налога није успела или је отказана.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[var(--bg-main)] text-[var(--text-primary)]">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="order-2 md:order-1 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[var(--sidebar-bg)] text-white border-t md:border-t-0 md:border-r border-[var(--sidebar-border)]">
          <div>
            <div className="hidden md:flex items-center gap-2.5 mb-6">
              <div className="w-6 h-6 rounded bg-[var(--accent)] border border-white/15 flex items-center justify-center text-white font-semibold text-[11px]">
                P+
              </div>
              <span className="text-sm font-display font-semibold tracking-tight text-white">
                Prosek+
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-display font-semibold tracking-tight text-white leading-snug">
              {t('Ученички дневник за основну и средњу школу')}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--sidebar-text)] mt-2.5 leading-relaxed">
              {t(
                'Приликом прве пријаве сами уносите своје предмете или бирате из каталога школа у Србији, а оцене и просек по предмету рачунају се истог тренутка.'
              )}
            </p>
          </div>

          <div className="divide-y divide-[var(--sidebar-border)] border-t border-[var(--sidebar-border)] text-xs text-[var(--sidebar-text)]">
            <div className="flex items-center gap-2.5 py-2.5">
              <Award className="w-4 h-4 text-[var(--sidebar-muted)] shrink-0" />
              <span>{t('Тренутни просек по предмету одмах након уписа оцене')}</span>
            </div>
            <div className="flex items-center gap-2.5 py-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--sidebar-muted)] shrink-0" />
              <span>{t('Приватни налог доступан искључиво вама на свим уређајима')}</span>
            </div>
            <div className="flex items-center gap-2.5 pt-2.5">
              <Smartphone className="w-4 h-4 text-[var(--sidebar-muted)] shrink-0" />
              <span>{t('Ради као веб и мобилна апликација на свим уређајима')}</span>
            </div>
          </div>
        </div>

        <div className="order-1 md:order-2 p-6 sm:p-8 flex flex-col justify-center gap-4 bg-[var(--bg-card)]">
          <div className="flex items-center justify-between gap-2 md:hidden pb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-[var(--accent)] flex items-center justify-center text-white font-semibold text-[11px]">
                P+
              </div>
              <span className="text-sm font-display font-semibold tracking-tight text-[var(--text-primary)]">
                Prosek+
              </span>
            </div>
            <button
              type="button"
              onClick={() => void setScript(script === 'sr-Cyrl' ? 'sr-Latn' : 'sr-Cyrl')}
              title={t('Промени писмо (Ћирилица / Латиница)')}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[11px] font-mono-num font-semibold text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              {script === 'sr-Cyrl' ? 'Ћир → Lat' : 'Lat → Ћир'}
            </button>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {t('Пријава у дневник')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {t('Користите исти Google налог на свим уређајима за аутоматску синхронизацију.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void setScript(script === 'sr-Cyrl' ? 'sr-Latn' : 'sr-Cyrl')}
              title={t('Промени писмо (Ћирилица / Латиница)')}
              className="hidden md:inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-card)] px-2 py-1 text-[11px] font-mono-num font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              {script === 'sr-Cyrl' ? 'Ћир' : 'Lat'}
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z" />
              </svg>
              {loading ? t('Повезивање...') : t('Пријави се помоћу Google налога')}
            </button>

            <button
              type="button"
              onClick={startGuestMode}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] px-4 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <UserCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
              {t('Пробај одмах без налога (локално)')}
            </button>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            {t(
              'У локалном режиму подаци остају у вашем прегледачу. Можете их касније једним кликом пренети на Google налог.'
            )}
          </p>

          {error && <p className="text-xs text-[var(--status-error)]">{t(error)}</p>}

          <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              {t('Политика приватности')}
            </button>
          </div>
        </div>
      </div>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
};

interface DraftSubject {
  localId: string;
  name: string;
  description: string;
  color: string;
  countsTowardAverage: boolean;
  isMathematics: boolean;
  initialGrades: GradeValue[];
}

export const OnboardingScreen: React.FC = () => {
  const { user, isGuest, exitGuestMode, completeOnboarding, script, setScript, t } = useGradeBook();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [schoolType, setSchoolType] = useState<SchoolType>('Средња школа');
  const [gradeLevel, setGradeLevel] = useState<string>('III разред');
  const [includeSampleData, setIncludeSampleData] = useState(false);

  // Custom subject composer state
  const [draftName, setDraftName] = useState('');
  const [draftColor, setDraftColor] = useState(SUBJECT_COLORS[0]);
  const [draftCounts, setDraftCounts] = useState(true);
  const [draftGrades, setDraftGrades] = useState<GradeValue[]>([]);
  const [customSubjects, setCustomSubjects] = useState<DraftSubject[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const availableGradeLevels =
    schoolType === 'Основна школа' ? PRIMARY_GRADE_LEVELS : SECONDARY_GRADE_LEVELS;

  const handleSchoolTypeChange = (nextType: SchoolType) => {
    setSchoolType(nextType);
    const allowed: readonly string[] =
      nextType === 'Основна школа' ? PRIMARY_GRADE_LEVELS : SECONDARY_GRADE_LEVELS;
    if (!allowed.includes(gradeLevel)) {
      setGradeLevel(nextType === 'Основна школа' ? 'VIII разред' : 'I разред');
    }
  };

  // Filtered Serbian school subject suggestions based on typed query and school type
  const catalogSuggestions = useMemo(() => {
    const q = draftName.trim().toLowerCase();
    const addedNames = new Set(customSubjects.map((s) => s.name.trim().toLowerCase()));
    return SERBIAN_SUBJECTS_CATALOG.filter((item) => {
      if (addedNames.has(item.name.toLowerCase())) return false;
      if (!q) return item.schoolTypes.includes(schoolType);
      return (
        item.name.toLowerCase().includes(q) ||
        t(item.name).toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }).slice(0, 6);
  }, [draftName, schoolType, customSubjects, t]);

  const draftPreviewAvg = useMemo(() => {
    if (draftGrades.length === 0) return null;
    const sum = draftGrades.reduce((a, b) => a + b, 0);
    return sum / draftGrades.length;
  }, [draftGrades]);

  const overallPreviewAvg = useMemo(() => {
    const avgs: number[] = [];
    for (const s of customSubjects) {
      if (!s.countsTowardAverage || s.initialGrades.length === 0) continue;
      const sum = s.initialGrades.reduce((a, b) => a + b, 0);
      avgs.push(sum / s.initialGrades.length);
    }
    if (avgs.length === 0) return null;
    return avgs.reduce((a, b) => a + b, 0) / avgs.length;
  }, [customSubjects]);

  const addDraftSubject = (override?: {
    name: string;
    description?: string;
    color?: string;
    countsTowardAverage?: boolean;
    isMathematics?: boolean;
  }) => {
    const rawName = (override ? override.name : draftName).trim();
    if (!rawName) {
      setError('Унесите назив предмета пре додавања.');
      return;
    }
    if (customSubjects.some((s) => s.name.toLowerCase() === rawName.toLowerCase())) {
      setError(`Предмет „${rawName}“ је већ на листи.`);
      return;
    }
    setError('');

    const isMath =
      override?.isMathematics ??
      (rawName.toLowerCase().includes('математика') ||
        rawName.toLowerCase().includes('matematika'));
    const nextColor =
      override?.color ||
      SUBJECT_COLORS[(customSubjects.length + 1) % SUBJECT_COLORS.length] ||
      draftColor;

    setCustomSubjects((prev) => [
      ...prev,
      {
        localId: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: rawName.slice(0, FIELD_LIMITS.subjectName),
        description: override?.description || '',
        color: override ? nextColor : draftColor,
        countsTowardAverage: override?.countsTowardAverage ?? draftCounts,
        isMathematics: isMath,
        initialGrades: override ? [] : [...draftGrades],
      },
    ]);

    if (!override) {
      setDraftName('');
      setDraftGrades([]);
      setDraftCounts(true);
      setDraftColor(SUBJECT_COLORS[(customSubjects.length + 1) % SUBJECT_COLORS.length]);
    }
  };

  const handleLoadSuggestedForGrade = () => {
    const suggested = getSuggestedCatalogFor(schoolType, gradeLevel);
    const existing = new Set(customSubjects.map((s) => s.name.toLowerCase()));
    const additions: DraftSubject[] = suggested
      .filter((s) => !existing.has(s.name.toLowerCase()))
      .map((s, idx) => ({
        localId: `cat_${s.id}_${Date.now()}_${idx}`,
        name: s.name,
        description: s.description,
        color: s.color,
        countsTowardAverage: s.countsTowardAverage,
        isMathematics: s.isMathematics,
        initialGrades: [],
      }));
    if (additions.length > 0) {
      setCustomSubjects((prev) => [...prev, ...additions]);
      setError('');
    }
  };

  const appendGradeToSubject = (localId: string, val: GradeValue) => {
    setCustomSubjects((prev) =>
      prev.map((s) =>
        s.localId === localId ? { ...s, initialGrades: [...s.initialGrades, val] } : s
      )
    );
  };

  const removeGradeFromSubject = (localId: string, gradeIndex: number) => {
    setCustomSubjects((prev) =>
      prev.map((s) =>
        s.localId === localId
          ? { ...s, initialGrades: s.initialGrades.filter((_, i) => i !== gradeIndex) }
          : s
      )
    );
  };

  const removeDraftSubject = (localId: string) => {
    setCustomSubjects((prev) => prev.filter((s) => s.localId !== localId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Унесите ваше име.');
      return;
    }

    const finalSubjects = [...customSubjects];
    if (
      draftName.trim() &&
      !finalSubjects.some((s) => s.name.toLowerCase() === draftName.trim().toLowerCase())
    ) {
      finalSubjects.push({
        localId: 'pending',
        name: draftName.trim().slice(0, FIELD_LIMITS.subjectName),
        description: '',
        color: draftColor,
        countsTowardAverage: draftCounts,
        isMathematics:
          draftName.trim().toLowerCase().includes('математика') ||
          draftName.trim().toLowerCase().includes('matematika'),
        initialGrades: [...draftGrades],
      });
    }

    if (finalSubjects.length === 0) {
      setError('Додајте бар један предмет или учитајте предложене предмете за ваш разред.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await completeOnboarding({
        displayName,
        schoolType,
        gradeLevel,
        customSubjects: finalSubjects.map((s) => ({
          name: s.name,
          description: s.description,
          color: s.color,
          countsTowardAverage: s.countsTowardAverage,
          isMathematics: s.isMathematics,
          initialGrades: s.initialGrades,
        })),
        includeSampleData,
      });
    } catch {
      setError('Дошло је до грешке при подешавању профила. Покушајте поново.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-5 bg-[var(--bg-main)] text-[var(--text-primary)]">
      <div className="w-full max-w-3xl rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 space-y-5">
        <div className="pb-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono-num uppercase tracking-wider text-[var(--accent)] font-medium">
              {isGuest && !user
                ? t('Локални режим · Школска 2026/2027')
                : t('Почетно подешавање · Школска 2026/2027')}
            </span>
            <h1 className="text-lg sm:text-xl font-display font-semibold mt-0.5">
              {t('Подесите ваш дневник')}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              {t(
                'Изаберите школу и разред, додајте предмете и по жељи упишите тренутне оцене — просек се рачуна одмах.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void setScript(script === 'sr-Cyrl' ? 'sr-Latn' : 'sr-Cyrl')}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1 text-[11px] font-mono-num font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {script === 'sr-Cyrl' ? 'Ћир' : 'Lat'}
            </button>
            {isGuest && !user && (
              <button
                type="button"
                onClick={exitGuestMode}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('Назад')}
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name + School Type + Grade Level */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t('Ваше име *')}
              </label>
              <input
                type="text"
                value={displayName}
                maxLength={FIELD_LIMITS.displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t('Нпр. Ђурађ')}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t('Врста школе')}
              </label>
              <select
                value={schoolType}
                onChange={(e) => handleSchoolTypeChange(e.target.value as SchoolType)}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="Основна школа">{t('Основна школа')}</option>
                <option value="Средња школа">{t('Средња школа')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t('Разред')}
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                {availableGradeLevels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {t(lvl)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Custom Subject Entry Section */}
          <div className="border-y border-[var(--border-subtle)] py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('Унос предмета и почетних оцена')}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {t('Упишите назив предмета или изаберите предлог из каталога за Србију.')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadSuggestedForGrade}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                {t(`Учитај предмете за ${gradeLevel}`)}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={draftName}
                maxLength={FIELD_LIMITS.subjectName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addDraftSubject();
                  }
                }}
                placeholder={t('Нпр. Математика, Српски језик, Физика...')}
                className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => addDraftSubject()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                {t('Додај предмет')}
              </button>
            </div>

            {/* Optional quick grades + color + countsTowardAverage */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-[var(--text-muted)] mr-1">{t('Почетне оцене:')}</span>
                {([1, 2, 3, 4, 5] as GradeValue[]).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDraftGrades((prev) => [...prev, val])}
                    className="w-7 h-7 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-xs font-mono-num font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                    title={t(`Додај оцену ${val}`)}
                  >
                    +{val}
                  </button>
                ))}
                {draftGrades.length > 0 && (
                  <span className="ml-2 text-xs font-mono-num text-[var(--text-secondary)]">
                    [{draftGrades.join(', ')}] · {t('Просек:')}{' '}
                    <strong className="text-[var(--status-success)]">
                      {draftPreviewAvg?.toFixed(2)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setDraftGrades([])}
                      className="ml-1.5 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                      aria-label={t('Обриши оцене')}
                    >
                      ×
                    </button>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {SUBJECT_COLORS.slice(0, 6).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraftColor(c)}
                      aria-label={t(`Боја ${c}`)}
                      className={`w-4 h-4 rounded-sm cursor-pointer ${
                        draftColor === c ? 'ring-2 ring-[var(--text-primary)]' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftCounts}
                    onChange={(e) => setDraftCounts(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  {t('Улази у просек')}
                </label>
              </div>
            </div>

            {/* Catalog quick suggestions */}
            {catalogSuggestions.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-subtle)]">
                <span className="block text-[11px] text-[var(--text-muted)] mb-1.5">
                  {t(`Брзи предлози из базе предмета (${schoolType}):`)}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {catalogSuggestions.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        addDraftSubject({
                          name: cat.name,
                          description: cat.description,
                          color: cat.color,
                          countsTowardAverage: cat.countsTowardAverage,
                          isMathematics: cat.isMathematics,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      + {t(cat.name)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Added subjects list with immediate per-subject average */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {t(`Ваши предмети (${customSubjects.length})`)}
                {overallPreviewAvg !== null && (
                  <span className="ml-2 font-mono-num text-[var(--text-primary)]">
                    · {t('Општи тренутни просек:')}{' '}
                    <strong className="text-[var(--status-success)]">
                      {overallPreviewAvg.toFixed(2)}
                    </strong>
                  </span>
                )}
              </div>
              {customSubjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomSubjects([])}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                >
                  {t('Обриши све')}
                </button>
              )}
            </div>

            {customSubjects.length === 0 ? (
              <div className="border-y border-[var(--border-subtle)] py-6 text-center text-xs text-[var(--text-muted)]">
                {t(
                  `Још нисте додали ниједан предмет. Унесите назив изнад или кликните „Учитај предмете за ${gradeLevel}“.`
                )}
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto rounded border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                {customSubjects.map((s) => {
                  const avg =
                    s.initialGrades.length > 0
                      ? s.initialGrades.reduce((a, b) => a + b, 0) / s.initialGrades.length
                      : null;
                  return (
                    <div
                      key={s.localId}
                      className="px-3.5 py-2 flex flex-col gap-1.5 bg-[var(--bg-card)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: s.color }}
                          />
                          <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {t(s.name)}
                          </span>
                          {!s.countsTowardAverage && (
                            <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                              {t('(ван просека)')}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-[var(--text-muted)]">
                            {t('Просек:')}{' '}
                            <strong className="font-mono-num text-sm text-[var(--text-primary)]">
                              {avg !== null ? avg.toFixed(2) : '—'}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => removeDraftSubject(s.localId)}
                            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                            aria-label={t(`Уклони ${s.name}`)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1">
                          {s.initialGrades.length === 0 ? (
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {t('Без почетних оцена (кликните десно за брз упис)')}
                            </span>
                          ) : (
                            s.initialGrades.map((g, idx) => (
                              <button
                                key={`${s.localId}_g_${idx}`}
                                type="button"
                                onClick={() => removeGradeFromSubject(s.localId, idx)}
                                title={t('Кликните за уклањање оцене')}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-mono-num font-semibold text-[var(--text-primary)] hover:border-[var(--status-error)] cursor-pointer"
                              >
                                {g}
                                <X className="w-2.5 h-2.5 text-[var(--text-muted)]" />
                              </button>
                            ))
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {([1, 2, 3, 4, 5] as GradeValue[]).map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => appendGradeToSubject(s.localId, val)}
                              className="w-6 h-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent)] text-[11px] font-mono-num font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              +{val}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={includeSampleData}
              onChange={(e) => setIncludeSampleData(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            <span>
              {t('Додај и неколико пример обавеза, бележака и догађаја за упознавање са апликацијом')}
            </span>
          </label>

          {error && <p className="text-xs text-[var(--status-error)]">{t(error)}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-md text-sm font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? t('Чување предмета и просека...') : t('Покрени Prosek+')}
          </button>
        </form>
      </div>
    </div>
  );
};
