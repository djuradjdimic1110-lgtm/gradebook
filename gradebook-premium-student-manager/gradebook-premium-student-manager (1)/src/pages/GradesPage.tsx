import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import { useDebounce } from '../hooks/useDebounce';
import {
  formatDateDisplay,
  getOverallFinalAverage,
  getOverallProvisionalAverage,
  getSubjectAverage,
} from '../lib/calculations';
import { GRADE_TYPES, type Grade, type GradeValue, type PageId } from '../types/gradebook';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';

interface GradesPageProps {
  onOpenAddGrade: (subjectId?: string) => void;
  onEditGrade: (grade: Grade) => void;
  onNavigate: (page: PageId, subjectId?: string) => void;
}

const PAGE_SIZE = 20;

export const GradesPage: React.FC<GradesPageProps> = ({
  onOpenAddGrade,
  onEditGrade,
  onNavigate,
}) => {
  const { subjects, grades, mathChapters, profile, deleteGrade, updateSubject, t } = useGradeBook();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 160).trim().toLowerCase();

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [page, setPage] = useState(1);
  const [deletingGrade, setDeletingGrade] = useState<Grade | null>(null);
  const [showFinalTable, setShowFinalTable] = useState(false);

  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';
  const activeSubjects = useMemo(() => subjects.filter((s) => !s.archived), [subjects]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const chapterMap = useMemo(() => new Map(mathChapters.map((c) => [c.id, c])), [mathChapters]);

  const provisionalAvg = useMemo(
    () => getOverallProvisionalAverage(subjects, grades),
    [subjects, grades]
  );
  const finalSummary = useMemo(() => getOverallFinalAverage(subjects), [subjects]);

  const filtered = useMemo(() => {
    const list = grades.filter((g) => {
      if (subjectFilter !== 'all' && g.subjectId !== subjectFilter) return false;
      if (typeFilter !== 'all' && g.type !== typeFilter) return false;
      if (dateFrom && g.date < dateFrom) return false;
      if (dateTo && g.date > dateTo) return false;
      if (debouncedSearch) {
        const subName = subjectMap.get(g.subjectId)?.name.toLowerCase() || '';
        const chName = g.chapterId ? chapterMap.get(g.chapterId)?.name.toLowerCase() || '' : '';
        const match =
          subName.includes(debouncedSearch) ||
          chName.includes(debouncedSearch) ||
          g.type.toLowerCase().includes(debouncedSearch) ||
          g.description.toLowerCase().includes(debouncedSearch) ||
          g.teacherComment.toLowerCase().includes(debouncedSearch) ||
          String(g.value) === debouncedSearch;
        if (!match) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortOrder === 'newest') return b.date.localeCompare(a.date);
      if (sortOrder === 'oldest') return a.date.localeCompare(b.date);
      if (sortOrder === 'highest') return b.value - a.value || b.date.localeCompare(a.date);
      return a.value - b.value || b.date.localeCompare(a.date);
    });
  }, [grades, subjectFilter, typeFilter, dateFrom, dateTo, debouncedSearch, sortOrder, subjectMap, chapterMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Average Summary Ruled Ledger */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] overflow-hidden">
        <div className="p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Тренутни просек (из оцена)')}
          </span>
          <div className="mt-1.5 text-2xl font-mono-num font-bold text-[var(--text-primary)]">
            {provisionalAvg !== null ? provisionalAvg.toFixed(2) : '—'}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {t('Аритметичка средина просека активних предмета')}
          </p>
        </div>

        <div className="p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Општи закључни просек')}
          </span>
          <div className="mt-1.5 text-2xl font-mono-num font-bold text-[var(--status-success)]">
            {finalSummary.average !== null ? finalSummary.average.toFixed(2) : '—'}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {t('Унето закључних')}: {finalSummary.completedCount} / {finalSummary.totalCountingSubjects}
          </p>
        </div>

        <div className="p-4 flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {t('Закључне оцене и унос')}
            </span>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {t('Закључна оцена се уноси ручно и одвојена је од тренутног просека.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              onClick={() => onOpenAddGrade(subjectFilter !== 'all' ? subjectFilter : undefined)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Додај оцену')}
            </button>
            <button
              type="button"
              onClick={() => setShowFinalTable((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] text-[var(--text-secondary)] transition-colors cursor-pointer"
            >
              {showFinalTable ? t('Сакриј закључне') : t('Уреди закључне оцене')}
            </button>
          </div>
        </div>
      </div>

      {/* Manual Final Grades Editor */}
      {showFinalTable && (
        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('Закључне оцене по предметима')}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {t('Поредите тренутни просек са ручно унетом закључном оценом')}
            </p>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {activeSubjects.map((s) => {
              const avg = getSubjectAverage(s.id, grades);
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('subject-detail', s.id)}
                    className="flex items-center gap-2 text-sm text-[var(--text-primary)] hover:underline cursor-pointer text-left"
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                    <span>{t(s.name)}</span>
                    {!s.countsTowardAverage && (
                      <span className="text-xs text-[var(--text-muted)]">· {t('Не улази у просек')}</span>
                    )}
                  </button>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono-num text-[var(--text-secondary)]">
                      {t('Просек')}: {avg !== null ? avg.toFixed(2) : '—'}
                    </span>
                    <select
                      value={s.finalGrade ?? ''}
                      onChange={(e) => {
                        const val = e.target.value ? (Number(e.target.value) as GradeValue) : null;
                        updateSubject(s.id, { finalGrade: val });
                      }}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="">{t('Закључна: —')}</option>
                      <option value="5">{t('Закључна: 5')}</option>
                      <option value="4">{t('Закључна: 4')}</option>
                      <option value="3">{t('Закључна: 3')}</option>
                      <option value="2">{t('Закључна: 2')}</option>
                      <option value="1">{t('Закључна: 1')}</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('Претражи оцене, предмете, напомене...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-9 pr-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви предмети')}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name)}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви типови')}</option>
            {GRADE_TYPES.map((gt) => (
              <option key={gt} value={gt}>
                {t(gt)}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label={t('Од датума')}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          />

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="newest">{t('Најновије')}</option>
              <option value="oldest">{t('Најстарије')}</option>
              <option value="highest">{t('Највиша оцена')}</option>
              <option value="lowest">{t('Најнижа оцена')}</option>
            </select>
          </div>
        </div>
        {(dateFrom || dateTo || subjectFilter !== 'all' || typeFilter !== 'all' || search) && (
          <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t(`Приказано: ${filtered.length} оцена`)}</span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSubjectFilter('all');
                setTypeFilter('all');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className="text-[var(--accent)] hover:underline cursor-pointer"
            >
              {t('Поништи филтере')}
            </button>
          </div>
        )}
      </div>

      {/* Grades Table */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {grades.length === 0 ? t('Још увек немате унетих оцена') : t('Нема оцена по изабраним филтерима')}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {grades.length === 0
                ? t('Додајте прву оцену како бисте пратили тренутни просек и напредак.')
                : t('Промените или поништите критеријуме претраге.')}
            </p>
            {grades.length === 0 && (
              <button
                type="button"
                onClick={() => onOpenAddGrade()}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('Додај прву оцену')}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2.5 px-4 font-semibold">{t('Оцена')}</th>
                    <th className="py-2.5 px-4 font-semibold">{t('Предмет')}</th>
                    <th className="py-2.5 px-4 font-semibold">{t('Тип оцене')}</th>
                    <th className="py-2.5 px-4 font-semibold">{t('Датум')}</th>
                    <th className="py-2.5 px-4 font-semibold">{t('Напомена')}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{t('Акције')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {paged.map((g) => {
                    const subj = subjectMap.get(g.subjectId);
                    const ch = g.chapterId ? chapterMap.get(g.chapterId) : null;
                    return (
                      <tr key={g.id} className="hover:bg-[var(--bg-secondary)]/40 transition-colors">
                        <td className="py-3 px-4 font-mono-num font-bold text-base">
                          <span
                            className={
                              g.value >= 4
                                ? 'text-[var(--status-success)]'
                                : g.value >= 2
                                ? 'text-[var(--status-warning)]'
                                : 'text-[var(--status-error)]'
                            }
                          >
                            {g.value}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onNavigate('subject-detail', g.subjectId)}
                            className="font-medium text-[var(--text-primary)] hover:underline text-left cursor-pointer"
                          >
                            {t(subj?.name || 'Предмет')}
                          </button>
                          {g.programType === 'elective' && (
                            <div className="text-xs text-[var(--text-muted)]">
                              {t('Изборни програм')}{ch ? ` · ${t(ch.name)}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[var(--text-secondary)]">{t(g.type)}</td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {formatDateDisplay(g.date, dateFmt)}
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--text-secondary)] max-w-xs">
                          <div className="truncate">{g.description || '—'}</div>
                          {g.teacherComment && (
                            <div className="text-[var(--text-muted)] truncate mt-0.5">
                              {g.teacherComment}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onEditGrade(g)}
                            aria-label={t('Измени оцену')}
                            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingGrade(g)}
                            aria-label={t('Обриши оцену')}
                            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--status-error)] hover:bg-[var(--status-error)]/10 transition-colors cursor-pointer ml-1"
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

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <span className="font-mono-num">
                  {t(`Страна ${currentPage} од ${totalPages}`)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-md border border-[var(--border-subtle)] disabled:opacity-40 hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    {t('Претходна')}
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1 rounded-md border border-[var(--border-subtle)] disabled:opacity-40 hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    {t('Следећа')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deletingGrade)}
        onClose={() => setDeletingGrade(null)}
        onConfirm={async () => {
          if (deletingGrade) {
            await deleteGrade(deletingGrade.id);
            setDeletingGrade(null);
          }
        }}
        title={t('Обриши оцену')}
        message={t('Да ли сте сигурни да желите трајно да обришете ову оцену? Просек предмета биће одмах прерачунат.')}
      />
    </div>
  );
};
