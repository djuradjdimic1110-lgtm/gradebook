import React, { useMemo, useState } from 'react';
import { Archive, ChevronRight, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import { useDebounce } from '../hooks/useDebounce';
import { getSubjectAverage, getWhatIfGradeAnalysis, todayIso } from '../lib/calculations';
import type { CivicsOrReligionChoice, GradeValue, PageId, Subject } from '../types/gradebook';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';

interface SubjectsPageProps {
  onNavigate: (page: PageId, subjectId?: string) => void;
  onOpenAddSubject: () => void;
  onEditSubject: (subject: Subject) => void;
}

export const SubjectsPage: React.FC<SubjectsPageProps> = ({
  onNavigate,
  onOpenAddSubject,
  onEditSubject,
}) => {
  const {
    subjects,
    grades,
    profile,
    addGrade,
    updateSubject,
    deleteSubject,
    updateProfileSettings,
    t,
  } = useGradeBook();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 160).trim().toLowerCase();
  const [showArchived, setShowArchived] = useState(false);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);
  const [quickBusySubjectId, setQuickBusySubjectId] = useState<string | null>(null);

  const handleQuickGrade = async (subjectId: string, val: GradeValue) => {
    setQuickBusySubjectId(subjectId);
    try {
      await addGrade({
        subjectId,
        chapterId: null,
        programType: 'regular',
        value: val,
        date: todayIso(),
        type: 'Усмено одговарање',
        description: 'Брзи унос оцене',
        teacherComment: '',
      });
    } finally {
      setQuickBusySubjectId(null);
    }
  };

  const filtered = useMemo(() => {
    return subjects.filter((s) => {
      if (!showArchived && s.archived) return false;
      if (showArchived && !s.archived) return false;
      if (debouncedSearch) {
        return (
          s.name.toLowerCase().includes(debouncedSearch) ||
          s.description.toLowerCase().includes(debouncedSearch)
        );
      }
      return true;
    });
  }, [subjects, showArchived, debouncedSearch]);

  const civicsSlot = useMemo(
    () =>
      subjects.find(
        (s) =>
          s.name.includes('Грађанско') ||
          s.name.includes('Верска') ||
          s.name.includes('верска')
      ),
    [subjects]
  );

  const handleCivicsChoice = async (choice: CivicsOrReligionChoice) => {
    await updateProfileSettings({ civicsOrReligionChoice: choice });
    if (civicsSlot) {
      await updateSubject(civicsSlot.id, { name: choice });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Претражи предмете...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-9 pr-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex items-center p-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                !showArchived
                  ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('Активни')}
            </button>
            <button
              type="button"
              onClick={() => setShowArchived(true)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showArchived
                  ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('Архивирани')}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddSubject}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('Додај предмет')}
        </button>
      </div>

      {/* Civics / Religious instruction alternative slot */}
      {!showArchived && civicsSlot && (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
              {t('Обавезни изборни предмет: Грађанско васпитање / Верска настава')}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {t('Подразумевано је искључен из нумеричког општег просека. Изаберите програм који похађате.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
            {(
              [
                'Грађанско васпитање',
                'Верска настава',
                'Грађанско/верска настава',
              ] as CivicsOrReligionChoice[]
            ).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleCivicsChoice(opt)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  (profile?.civicsOrReligionChoice || civicsSlot.name) === opt
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt === 'Грађанско/верска настава' ? t('Оба / комбиновано') : t(opt)}
              </button>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] py-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {showArchived ? t('Нема архивираних предмета.') : t('Нема пронађених предмета.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((s) => {
            const subGrades = grades.filter((g) => g.subjectId === s.id);
            const avg = getSubjectAverage(s.id, grades) ?? s.currentAverage ?? null;
            const analysis = getWhatIfGradeAnalysis(grades, s.id);
            const nextUp = analysis.targets.find((item) => !item.achieved);
            return (
              <div
                key={s.id}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--text-muted)]/60 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate('subject-detail', s.id)}
                      className="flex items-center gap-2 text-left group cursor-pointer min-w-0"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:underline truncate">
                        {t(s.name)}
                      </span>
                    </button>

                    <div className="text-right shrink-0">
                      <span className="text-base font-mono-num font-semibold text-[var(--text-primary)] block leading-tight">
                        {avg !== null ? avg.toFixed(2) : '—'}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">{t('просек')}</span>
                    </div>
                  </div>

                  {s.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-2 line-clamp-2">
                      {t(s.description)}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] mt-3">
                    <span>{subGrades.length} {t('оцена')}</span>
                    <span>·</span>
                    <span>
                      {s.countsTowardAverage ? t('Улази у просек') : t('Ван нумеричког просека')}
                    </span>
                    {s.isMathematics && (
                      <>
                        <span>·</span>
                        <span className="text-[var(--status-warning)]">{t('Има изборни програм')}</span>
                      </>
                    )}
                    {s.finalGrade !== null && (
                      <>
                        <span>·</span>
                        <span className="text-[var(--status-success)] font-medium">
                          {t('Закључна')}: {s.finalGrade}
                        </span>
                      </>
                    )}
                  </div>

                  {subGrades.length > 0 && s.countsTowardAverage && nextUp && (
                    <div className="mt-2 text-[11px] text-[var(--text-secondary)]">
                      {t('За')} {nextUp.threshold.toFixed(2)} ({nextUp.targetGrade}):{' '}
                      <span className="font-mono-num font-semibold text-[var(--accent)]">
                        {nextUp.neededFives}× (5)
                      </span>
                    </div>
                  )}

                  {!s.archived && (
                    <div className="mt-3 pt-3 border-t border-[var(--border-subtle)]/60 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--text-muted)]">{t('Брз унос оцене')}:</span>
                      <div className="flex items-center gap-1">
                        {([1, 2, 3, 4, 5] as GradeValue[]).map((val) => (
                          <button
                            key={val}
                            type="button"
                            disabled={quickBusySubjectId === s.id}
                            onClick={() => handleQuickGrade(s.id, val)}
                            title={`${t('Упиши оцену')} ${val} ${t('за')} ${t(s.name)}`}
                            className="w-6 h-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 hover:border-[var(--accent)] hover:text-[var(--text-primary)] text-[11px] font-mono-num font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            +{val}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => onNavigate('subject-detail', s.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {t('Детаљи предмета')}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateSubject(s.id, { archived: !s.archived })}
                      title={s.archived ? t('Врати из архиве') : t('Архивирај')}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditSubject(s)}
                      title={t('Уреди предмет')}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingSubject(s)}
                      title={t('Обриши предмет')}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--status-error)] hover:bg-[var(--status-error)]/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        onConfirm={async () => {
          if (deletingSubject) {
            await deleteSubject(deletingSubject.id);
            setDeletingSubject(null);
          }
        }}
        title={t('Обриши предмет')}
        message={t(`Да ли сте сигурни да желите да обришете предмет „${deletingSubject?.name || ''}“? Све оцене повезане са овим предметом биће трајно обрисане.`)}
      />
    </div>
  );
};
