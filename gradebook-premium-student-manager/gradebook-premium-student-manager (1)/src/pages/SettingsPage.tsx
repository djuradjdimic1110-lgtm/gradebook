import React, { useRef, useState } from 'react';
import {
  CloudUpload,
  Download,
  ExternalLink,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  PRIMARY_GRADE_LEVELS,
  SECONDARY_GRADE_LEVELS,
} from '../lib/schoolSubjectsCatalog';
import {
  ACCENT_PRESETS,
  FIELD_LIMITS,
  type PageId,
  type SchoolType,
} from '../types/gradebook';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';
import { PrivacyModal } from '../components/modals/PrivacyModal';
import { PWAInstallButton } from '../components/PWAWidgets';

interface SettingsPageProps {
  onNavigate: (page: PageId) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
  const {
    user,
    isGuest,
    profile,
    subjects,
    mathChapters,
    grades,
    tasks,
    notes,
    events,
    updateProfileSettings,
    loginWithGoogle,
    logout,
    deleteAccount,
    removeSampleData,
    addSampleData,
    resetAllData,
    importJsonData,
    showToast,
    script,
    setScript,
    t,
  } = useGradeBook();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [schoolType, setSchoolType] = useState<SchoolType>(profile?.schoolType || 'Средња школа');
  const [gradeLevel, setGradeLevel] = useState(profile?.gradeLevel || 'III разред');
  const [schoolYear, setSchoolYear] = useState(profile?.schoolYear || '2026/2027');
  const [semester1End, setSemester1End] = useState(profile?.semester1End || '2026-12-30');
  const [semester2Start, setSemester2Start] = useState(profile?.semester2Start || '2027-01-18');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [confirmDeleteAccountOpen, setConfirmDeleteAccountOpen] = useState(false);
  const [deleteAccountLoading, setDeleteAccountLoading] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableGrades =
    schoolType === 'Основна школа' ? PRIMARY_GRADE_LEVELS : SECONDARY_GRADE_LEVELS;

  const handleSchoolTypeChange = (nextType: SchoolType) => {
    setSchoolType(nextType);
    const allowed: readonly string[] =
      nextType === 'Основна школа' ? PRIMARY_GRADE_LEVELS : SECONDARY_GRADE_LEVELS;
    if (!allowed.includes(gradeLevel)) {
      setGradeLevel(nextType === 'Основна школа' ? 'VIII разред' : 'I разред');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings({
      displayName,
      schoolType,
      gradeLevel,
      schoolYear,
      semester1End,
      semester2Start,
    });
  };

  const handleLinkGoogle = async () => {
    setLinkingGoogle(true);
    try {
      await loginWithGoogle();
    } finally {
      setLinkingGoogle(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Prosek+',
      profile,
      subjects,
      mathChapters,
      grades,
      tasks,
      notes,
      events,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prosek-plus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON резервна копија је преузета.');
  };

  const handleExportCsv = () => {
    const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
    const escapeCsv = (val: string | number) => {
      const s = String(val).replace(/"/g, '""');
      return `"${s}"`;
    };
    const header = [
      t('Предмет'),
      t('Оцена'),
      t('Тип оцене'),
      t('Датум'),
      t('Програм'),
      t('Опис'),
      t('Напомена наставника'),
    ];
    const rows = grades.map((g) => [
      escapeCsv(subjectMap.get(g.subjectId) || ''),
      g.value,
      escapeCsv(t(g.type)),
      escapeCsv(g.date),
      escapeCsv(t(g.programType === 'elective' ? 'Изборни програм' : 'Редовна настава')),
      escapeCsv(g.description),
      escapeCsv(g.teacherComment),
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prosek-plus-ocene-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV табела оцена је преузета.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importJsonData(text);
    } catch {
      showToast('Увоз није успео. Проверите да ли је фајл исправан JSON.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-4xl space-y-4">
      {/* Guest cloud upgrade banner */}
      {isGuest && !user && (
        <section className="rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/5 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('Користите локални режим без налога')}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t(
                'Ваши подаци се тренутно чувају само у овом прегледачу. Повежите Google налог да бисте их сачували у облаку и синхронизовали на свим уређајима.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLinkGoogle}
            disabled={linkingGoogle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <CloudUpload className="w-3.5 h-3.5" />
            {linkingGoogle ? t('Повезивање...') : t('Повежи Google налог')}
          </button>
        </section>
      )}

      {/* Profile & School Settings */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || t('Профил')}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-md object-cover border border-[var(--border-subtle)]"
              />
            ) : (
              <div className="w-10 h-10 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-sm font-semibold text-[var(--text-primary)]">
                {(profile?.displayName || t('У')).charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('Профил и школска година')}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {user?.email || t('Локални режим (сачувано у прегледачу)')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isGuest && !user ? t('Напусти режим') : t('Одјави се')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Име и презиме')}
            </label>
            <input
              type="text"
              value={displayName}
              maxLength={FIELD_LIMITS.displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Врста школе')}
            </label>
            <select
              value={schoolType}
              onChange={(e) => handleSchoolTypeChange(e.target.value as SchoolType)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="Основна школа">{t('Основна школа')}</option>
              <option value="Средња школа">{t('Средња школа')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Разред')}
            </label>
            <select
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {availableGrades.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {t(lvl)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Школска година')}
            </label>
            <input
              type="text"
              value={schoolYear}
              maxLength={20}
              onChange={(e) => setSchoolYear(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Скала оцењивања')}
            </label>
            <input
              type="text"
              value={t(`1–5 (${schoolType.toLowerCase()})`)}
              disabled
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 px-3 py-2 text-sm text-[var(--text-muted)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Крај првог полугодишта')}
            </label>
            <input
              type="date"
              value={semester1End}
              onChange={(e) => setSemester1End(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Почетак другог полугодишта')}
            </label>
            <input
              type="date"
              value={semester2Start}
              onChange={(e) => setSemester2Start(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            {t(`Управљај предметима (${subjects.length})`)}
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
          >
            {t('Сачувај профил и школу')}
          </button>
        </div>
      </form>

      {/* Appearance */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t('Изглед и интерфејс')}</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              {t('Тема апликације')}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => updateProfileSettings({ theme: 'light' })}
                className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                  (profile?.theme ?? 'light') === 'light'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] border border-transparent'
                }`}
              >
                {t('Светла (Подразумевана)')}
              </button>
              <button
                type="button"
                onClick={() => updateProfileSettings({ theme: 'dark' })}
                className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                  profile?.theme === 'dark'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] border border-transparent'
                }`}
              >
                {t('Тамна')}
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              {t('Густина приказа')}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => updateProfileSettings({ density: 'compact' })}
                className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                  (profile?.density ?? 'compact') === 'compact'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] border border-transparent'
                }`}
              >
                {t('Компактна')}
              </button>
              <button
                type="button"
                onClick={() => updateProfileSettings({ density: 'comfortable' })}
                className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                  profile?.density === 'comfortable'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] border border-transparent'
                }`}
              >
                {t('Удобна')}
              </button>
            </div>
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            {t('Акцентна боја')}
          </span>
          <div className="flex flex-wrap gap-2">
            {ACCENT_PRESETS.map((preset) => {
              const active =
                (profile?.accentColor || '#1B3B6F').toLowerCase() === preset.id.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateProfileSettings({ accentColor: preset.id })}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--text-primary)] bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-sm"
                    style={{ backgroundColor: preset.id }}
                  />
                  {t(preset.label)}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* General & Notifications */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t('Опште поставке')}</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Формат датума')}
            </label>
            <select
              value={profile?.dateFormat || 'dd.MM.yyyy'}
              onChange={(e) =>
                updateProfileSettings({
                  dateFormat: e.target.value as 'dd.MM.yyyy' | 'yyyy-MM-dd',
                })
              }
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="dd.MM.yyyy">{t('ДД.ММ.ГГГГ. (нпр. 14.12.2026.)')}</option>
              <option value="yyyy-MM-dd">{t('ГГГГ-ММ-ДД (2026-12-14)')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Језик и писмо')}
            </label>
            <select
              value={script}
              onChange={(e) => setScript(e.target.value as 'sr-Cyrl' | 'sr-Latn')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="sr-Cyrl">Српски (ћирилица)</option>
              <option value="sr-Latn">Srpski (latinica)</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] cursor-pointer">
          <div>
            <span className="block text-sm font-medium text-[var(--text-primary)]">
              {t('Обавештења и подсетници у апликацији')}
            </span>
            <span className="block text-xs text-[var(--text-muted)]">
              {t('Прати предстојеће тестове, рокове обавеза и прекорачене задатке.')}
            </span>
          </div>
          <input
            type="checkbox"
            checked={profile?.notificationsEnabled ?? true}
            onChange={(e) => updateProfileSettings({ notificationsEnabled: e.target.checked })}
            className="w-4 h-4 accent-[var(--accent)]"
          />
        </label>
      </section>

      {/* Data Management */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t('Управљање подацима')}</h3>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:opacity-90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t('Извези све у JSON')}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:opacity-90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t('Извези оцене у CSV')}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:opacity-90 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {t('Увези JSON податке')}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          {profile?.hasSampleData ? (
            <button
              type="button"
              onClick={removeSampleData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] text-[var(--status-warning)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('Уклони пример податке')}
            </button>
          ) : (
            <button
              type="button"
              onClick={addSampleData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t('Учитај пример податке')}
            </button>
          )}
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--status-error)]">
              {t('Ресетовање свих података')}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {t('Трајно брише све оцене, обавезе, догађаје и белешке и враћа почетне предмете.')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[var(--status-error)]/15 text-[var(--status-error)] hover:bg-[var(--status-error)]/25 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('Ресетуј податке')}
          </button>
        </div>
      </section>

      {/* Privacy Policy & Permanent Account Deletion */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('Приватност и налог')}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {t('Правила приватности, контрола података и трајно гашење налога.')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:opacity-90 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
              {t('Политика приватности')}
            </button>
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t('Јавна страница')}
            </a>
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--status-error)]">
              {isGuest && !user ? t('Трајно брисање локалних података') : t('Трајно брисање налога')}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {isGuest && !user
                ? t('Уклања све локално сачуване предмете, оцене и белешке из овог прегледача.')
                : t(
                    'Трајно брише ваш кориснички налог и комплетну базу оцена, предмета, обавеза, распореда и изостанака.'
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmDeleteAccountOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[var(--status-error)] text-white hover:opacity-90 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {isGuest && !user ? t('Обриши локалне податке') : t('Трајно обриши налог')}
          </button>
        </div>
      </section>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        loading={resetLoading}
        confirmLabel={t('Да, трајно ресетуј')}
        onConfirm={async () => {
          setResetLoading(true);
          try {
            await resetAllData();
            setConfirmResetOpen(false);
          } finally {
            setResetLoading(false);
          }
        }}
        title={t('Ресетуј све податке?')}
        message={t(
          'Ова радња ће трајно обрисати све ваше оцене, обавезе, белешке, поглавља и догађаје из базе података. Предложени предмети за ваш изабрани разред биће поново креирани.'
        )}
      />

      <ConfirmDialog
        open={confirmDeleteAccountOpen}
        onClose={() => setConfirmDeleteAccountOpen(false)}
        loading={deleteAccountLoading}
        confirmLabel={t('Да, трајно обриши све')}
        onConfirm={async () => {
          setDeleteAccountLoading(true);
          try {
            await deleteAccount();
            setConfirmDeleteAccountOpen(false);
          } finally {
            setDeleteAccountLoading(false);
          }
        }}
        title={isGuest && !user ? t('Обрисати све локалне податке?') : t('Трајно обрисати налог?')}
        message={
          isGuest && !user
            ? t(
                'Сви подаци сачувани у локалном режиму биће трајно уклоњени и неће моћи да се врате.'
              )
            : t(
                'Ова радња је неповратна. Ваш налог и сви сачувани подаци у облаку биће трајно уклоњени.'
              )
        }
      />
    </div>
  );
};
