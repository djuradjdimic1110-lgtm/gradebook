import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Circle,
  Edit2,
  FileText,
  FolderPlus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import {
  formatDateDisplay,
  getChapterAverage,
  getSubjectAverage,
  getWhatIfGradeAnalysis,
  todayIso,
} from '../lib/calculations';
import {
  FIELD_LIMITS,
  type Grade,
  type GradeValue,
  type MathChapter,
  type PageId,
  type Subject,
  type Task,
} from '../types/gradebook';
import { GradeProgressionChart } from '../components/charts/AcademicCharts';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';
import { Modal } from '../components/modals/Modal';

interface SubjectDetailPageProps {
  subjectId: string;
  onBack: () => void;
  onNavigate: (page: PageId) => void;
  onOpenAddGrade: (
    subjectId: string,
    programType?: 'regular' | 'elective',
    chapterId?: string | null
  ) => void;
  onEditGrade: (grade: Grade) => void;
  onOpenAddTask: (subjectId: string) => void;
  onEditTask: (task: Task) => void;
  onEditSubject: (subject: Subject) => void;
}

export const SubjectDetailPage: React.FC<SubjectDetailPageProps> = ({
  subjectId,
  onBack,
  onOpenAddGrade,
  onEditGrade,
  onOpenAddTask,
  onEditTask,
  onEditSubject,
}) => {
  const {
    subjects,
    grades,
    tasks,
    notes,
    mathChapters,
    profile,
    updateSubject,
    addGrade,
    deleteGrade,
    updateTask,
    addNote,
    deleteNote,
    addMathChapter,
    updateMathChapter,
    deleteMathChapter,
    t,
  } = useGradeBook();

  const subject = subjects.find((s) => s.id === subjectId);
  const dateFmt = profile?.dateFormat || 'dd.MM.yyyy';

  const [mathTab, setMathTab] = useState<'regular' | 'elective'>('regular');
  const [simulatedGrades, setSimulatedGrades] = useState<GradeValue[]>([]);
  const [deletingGrade, setDeletingGrade] = useState<Grade | null>(null);
  const [deletingChapter, setDeletingChapter] = useState<MathChapter | null>(null);
  const [quickBusy, setQuickBusy] = useState(false);

  // Quick note modal inside Subject Detail
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // Chapter modal
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<MathChapter | null>(null);
  const [chapterName, setChapterName] = useState('');
  const [chapterNotes, setChapterNotes] = useState('');
  const [chapterProgress, setChapterProgress] = useState(0);

  const subjectGrades = useMemo(
    () => grades.filter((g) => g.subjectId === subjectId),
    [grades, subjectId]
  );

  const regularGrades = useMemo(
    () =>
      subject?.isMathematics
        ? subjectGrades.filter((g) => g.programType !== 'elective')
        : subjectGrades,
    [subject?.isMathematics, subjectGrades]
  );

  const electiveGrades = useMemo(
    () => subjectGrades.filter((g) => g.programType === 'elective'),
    [subjectGrades]
  );

  const subjectChapters = useMemo(
    () => mathChapters.filter((c) => c.subjectId === subjectId),
    [mathChapters, subjectId]
  );

  const subjectTasks = useMemo(
    () => tasks.filter((t) => t.subjectId === subjectId),
    [tasks, subjectId]
  );
  const upcomingTasks = subjectTasks.filter((t) => t.status !== 'Завршено');
  const completedTasks = subjectTasks.filter((t) => t.status === 'Завршено');

  const subjectNotes = useMemo(
    () => notes.filter((n) => n.subjectId === subjectId),
    [notes, subjectId]
  );

  const whatIfAnalysis = useMemo(
    () =>
      getWhatIfGradeAnalysis(
        grades,
        subjectId,
        subject?.isMathematics ? mathTab : undefined,
        simulatedGrades
      ),
    [grades, subjectId, subject?.isMathematics, mathTab, simulatedGrades]
  );

  if (!subject) {
    return (
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
        <p className="text-sm text-[var(--text-secondary)]">{t('Предмет није пронађен.')}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 px-4 py-1.5 rounded-md text-xs font-medium bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] cursor-pointer"
        >
          {t('Назад на предмете')}
        </button>
      </div>
    );
  }

  const overallSubjectAvg = getSubjectAverage(subject.id, grades) ?? subject.currentAverage ?? null;
  const regularAvg = getSubjectAverage(subject.id, grades, 'regular');
  const electiveAvg = getSubjectAverage(subject.id, grades, 'elective');

  const handleQuickGrade = async (val: GradeValue) => {
    setQuickBusy(true);
    try {
      await addGrade({
        subjectId: subject.id,
        chapterId: null,
        programType: subject.isMathematics ? mathTab : 'regular',
        value: val,
        date: todayIso(),
        type: 'Усмено одговарање',
        description: 'Брзи унос оцене',
        teacherComment: '',
      });
    } finally {
      setQuickBusy(false);
    }
  };

  const openNewChapterModal = () => {
    setEditingChapter(null);
    setChapterName('');
    setChapterNotes('');
    setChapterProgress(0);
    setChapterModalOpen(true);
  };

  const openEditChapterModal = (ch: MathChapter) => {
    setEditingChapter(ch);
    setChapterName(ch.name);
    setChapterNotes(ch.notes);
    setChapterProgress(ch.progress);
    setChapterModalOpen(true);
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterName.trim()) return;
    if (editingChapter) {
      await updateMathChapter(editingChapter.id, {
        name: chapterName,
        notes: chapterNotes,
        progress: chapterProgress,
        completed: chapterProgress === 100,
      });
    } else {
      await addMathChapter({
        subjectId: subject.id,
        name: chapterName,
        notes: chapterNotes,
        progress: chapterProgress,
      });
    }
    setChapterModalOpen(false);
  };

  const handleSaveQuickNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await addNote({
      subjectId: subject.id,
      title: noteTitle,
      content: noteContent,
    });
    setNoteTitle('');
    setNoteContent('');
    setNoteModalOpen(false);
  };

  const displayedGrades = subject.isMathematics
    ? mathTab === 'regular'
      ? regularGrades
      : electiveGrades
    : subjectGrades;

  return (
    <div className="space-y-4">
      {/* Top Back + Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            aria-label={t('Назад на предмете')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: subject.color }}
              />
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t(subject.name)}</h2>
            </div>
            {subject.description && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{t(subject.description)}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAddGrade(subject.id, subject.isMathematics ? mathTab : 'regular')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('Додај оцену')}
          </button>
          <button
            type="button"
            onClick={() => onOpenAddTask(subject.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('Додај обавезу')}
          </button>
          <button
            type="button"
            onClick={() => setNoteModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            {t('Додај белешку')}
          </button>
          <button
            type="button"
            onClick={() => onEditSubject(subject)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            {t('Уреди')}
          </button>
        </div>
      </div>

      {/* Subject Key Metrics Ruled Band */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] overflow-hidden">
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {t('Тренутни просек')}
            </span>
            <div className="flex items-center gap-1">
              {([1, 2, 3, 4, 5] as GradeValue[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  disabled={quickBusy}
                  onClick={() => handleQuickGrade(val)}
                  title={t(`Брзи упис оцене ${val}`)}
                  className="w-6 h-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 hover:border-[var(--accent)] text-[11px] font-mono-num font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1.5 text-2xl font-mono-num font-bold text-[var(--text-primary)]">
            {overallSubjectAvg !== null ? overallSubjectAvg.toFixed(2) : '—'}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {subject.isMathematics
              ? t(`Редовна: ${regularAvg?.toFixed(2) ?? '—'} · Изборни: ${electiveAvg?.toFixed(2) ?? '—'}`)
              : t('Израчунато одмах након уписа оцене')}
          </p>
        </div>

        <div className="p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Закључна оцена (ручно)')}
          </span>
          <div className="mt-2">
            <select
              value={subject.finalGrade ?? ''}
              onChange={(e) => {
                const val = e.target.value ? (Number(e.target.value) as GradeValue) : null;
                updateSubject(subject.id, { finalGrade: val });
              }}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-sm font-mono-num font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="">{t('Није закључено')}</option>
              <option value="5">{t('5 — Одличан')}</option>
              <option value="4">{t('4 — Врло добар')}</option>
              <option value="3">{t('3 — Добар')}</option>
              <option value="2">{t('2 — Довољан')}</option>
              <option value="1">{t('1 — Недовољан')}</option>
            </select>
          </div>
        </div>

        <div className="p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t('Број оцена')}
          </span>
          <div className="mt-1.5 text-2xl font-mono-num font-bold text-[var(--text-primary)]">
            {subjectGrades.length}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {subject.countsTowardAverage ? t('Рачуна се у општи просек') : t('Искључен из општег просека')}
          </p>
        </div>
      </div>

      {/* What-If Target Grade Calculator & Simulator */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t('Шта ми треба за већу оцену и симулатор')}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[var(--text-muted)] mr-1">{t('Пробна оцена')}:</span>
            {([1, 2, 3, 4, 5] as GradeValue[]).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setSimulatedGrades((prev) => [...prev.slice(-11), val])}
                className="w-6 h-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 hover:border-[var(--accent)] text-[11px] font-mono-num font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                +{val}
              </button>
            ))}
            {simulatedGrades.length > 0 && (
              <button
                type="button"
                onClick={() => setSimulatedGrades([])}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer ml-1"
              >
                <RotateCcw className="w-3 h-3" />
                {t('Поништи')}
              </button>
            )}
          </div>
        </div>

        {simulatedGrades.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--accent)]/30 bg-[var(--accent)]/5 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--text-secondary)]">{t('Симулиране оцене')}:</span>
              {simulatedGrades.map((v, i) => (
                <button
                  key={`${v}-${i}`}
                  type="button"
                  onClick={() => setSimulatedGrades((prev) => prev.filter((_, idx) => idx !== i))}
                  title={t('Уклони пробну оцену')}
                  className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] font-mono-num font-semibold text-[var(--text-primary)] cursor-pointer hover:border-[var(--status-error)]"
                >
                  {v} ×
                </button>
              ))}
            </div>
            <div className="font-mono-num font-semibold text-[var(--text-primary)]">
              {t('Пројектовани просек')}:{' '}
              <span className="text-[var(--accent)]">
                {whatIfAnalysis.currentAvg !== null ? whatIfAnalysis.currentAvg.toFixed(2) : '—'}
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {whatIfAnalysis.targets.map((target) => (
            <div
              key={target.targetGrade}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/35 px-3 py-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">{t(target.label)}</span>
                <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                  ≥ {target.threshold.toFixed(2)}
                </span>
              </div>
              <div className="mt-1 text-xs">
                {whatIfAnalysis.count === 0 ? (
                  <span className="text-[var(--text-muted)]">{t('Унесите прву оцену')}</span>
                ) : target.achieved ? (
                  <span className="text-[var(--status-success)] font-medium">
                    {target.bufferFours !== null
                      ? target.bufferFours > 0
                        ? t(`Достигнуто (резерва: ${target.bufferFours}× оцена 4)`)
                        : t('Достигнуто (на граници 4.50)')
                      : t('Достигнуто')}
                  </span>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t('Треба')}{' '}
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {target.neededFives}× (5)
                    </span>
                    {target.neededFours !== null && (
                      <>
                        {' '}
                        {t('или')}{' '}
                        <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                          {target.neededFours}× (4)
                        </span>
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Mathematics Dual Section Switcher */}
      {subject.isMathematics && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5">
          <div className="flex items-center p-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setMathTab('regular')}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                mathTab === 'regular'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              {t(`Редовна настава (${regularGrades.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setMathTab('elective')}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                mathTab === 'elective'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              {t(`ИЗБОРНИ ПРОГРАМ (${subjectChapters.length} поглавља)`)}
            </button>
          </div>

          {mathTab === 'elective' && (
            <button
              type="button"
              onClick={openNewChapterModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              {t('Ново поглавље')}
            </button>
          )}
        </div>
      )}

      {/* Elective Mathematics Chapters Section */}
      {subject.isMathematics && mathTab === 'elective' && (
        <section className="space-y-4">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('ИЗБОРНИ ПРОГРАМ — Поглавља математике')}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {t('Поглавља изборног програма припадају предмету Математика и не рачунају се као посебан школски предмет у општем просеку.')}
            </p>
          </div>

          {subjectChapters.length === 0 ? (
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                {t('Још нема додатих поглавља у изборном програму.')}
              </p>
              <button
                type="button"
                onClick={openNewChapterModal}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {t('Додај прво поглавље')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {subjectChapters.map((ch) => {
                const chGrades = electiveGrades.filter((g) => g.chapterId === ch.id);
                const chAvg = getChapterAverage(ch.id, electiveGrades);
                return (
                  <div
                    key={ch.id}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateMathChapter(ch.id, {
                                completed: !ch.completed,
                                progress: !ch.completed ? 100 : ch.progress,
                              })
                            }
                            className="text-[var(--text-muted)] hover:text-[var(--status-success)] cursor-pointer shrink-0"
                            aria-label={t('Означи поглавље као завршено')}
                          >
                            {ch.completed ? (
                              <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" />
                            ) : (
                              <Circle className="w-4 h-4" />
                            )}
                          </button>
                          <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {t(ch.name)}
                          </h4>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-1 pl-6">
                          {t('Просек поглавља')}:{' '}
                          <span className="font-mono-num text-[var(--text-primary)] font-medium">
                            {chAvg !== null ? chAvg.toFixed(2) : '—'}
                          </span>{' '}
                          · {chGrades.length} {t('оцена')}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenAddGrade(subject.id, 'elective', ch.id)}
                          title={t('Додај оцену за поглавље')}
                          className="p-1.5 rounded text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditChapterModal(ch)}
                          title={t('Уреди поглавље')}
                          className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingChapter(ch)}
                          title={t('Обриши поглавље')}
                          className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--status-error)] hover:bg-[var(--status-error)]/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>{t('Напредак градива')}</span>
                        <span className="font-mono-num">{ch.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={ch.progress}
                        onChange={(e) => {
                          const p = Number(e.target.value);
                          updateMathChapter(ch.id, { progress: p, completed: p === 100 });
                        }}
                        className="w-full accent-[var(--accent)] cursor-pointer"
                      />
                    </div>

                    {ch.notes && (
                      <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-secondary)]/50 border border-[var(--border-subtle)] rounded p-2.5 whitespace-pre-wrap">
                        {ch.notes}
                      </p>
                    )}

                    {chGrades.length > 0 && (
                      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                        <div className="text-xs font-medium text-[var(--text-muted)]">
                          {t('Оцене поглавља')}
                        </div>
                        {chGrades.map((g) => (
                          <div
                            key={g.id}
                            onClick={() => onEditGrade(g)}
                            className="flex items-center justify-between text-xs py-1 px-2 rounded hover:bg-[var(--bg-secondary)] cursor-pointer"
                          >
                            <span className="text-[var(--text-secondary)]">
                              {t(g.type)} · {formatDateDisplay(g.date, dateFmt)}
                            </span>
                            <span className="font-mono-num font-bold text-[var(--text-primary)]">
                              {g.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Progression Chart */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
          {t(`Кретање оцена (${subject.isMathematics ? (mathTab === 'regular' ? 'Редовна настава' : 'Изборни програм') : subject.name})`)}
        </h3>
        <GradeProgressionChart grades={displayedGrades} height={175} dateFormat={dateFmt} />
      </section>

      {/* Grade History */}
      <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t(`Историја оцена (${displayedGrades.length})`)}
          </h3>
          <button
            type="button"
            onClick={() => onOpenAddGrade(subject.id, subject.isMathematics ? mathTab : 'regular')}
            className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            + {t('Додај оцену')}
          </button>
        </div>

        {displayedGrades.length === 0 ? (
          <div className="py-8 text-center text-sm text-[var(--text-muted)]">
            {t('Нема унетих оцена у овој секцији.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 px-4 font-semibold">{t('Оцена')}</th>
                  <th className="py-2.5 px-4 font-semibold">{t('Тип оцене')}</th>
                  <th className="py-2.5 px-4 font-semibold">{t('Датум')}</th>
                  <th className="py-2.5 px-4 font-semibold">{t('Напомена')}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{t('Акције')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {displayedGrades.map((g) => (
                  <tr key={g.id} className="hover:bg-[var(--bg-secondary)]/40">
                    <td className="py-3 px-4 font-mono-num font-bold text-base">{g.value}</td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">{t(g.type)}</td>
                    <td className="py-3 px-4 font-mono-num text-xs text-[var(--text-secondary)]">
                      {formatDateDisplay(g.date, dateFmt)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                      {g.description || g.teacherComment || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEditGrade(g)}
                        className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingGrade(g)}
                        className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tasks & Notes 2-col */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t(`Обавезе из предмета (${subjectTasks.length})`)}
            </h3>
            <button
              type="button"
              onClick={() => onOpenAddTask(subject.id)}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              + {t('Додај обавезу')}
            </button>
          </div>

          {subjectTasks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">{t('Нема обавеза за овај предмет.')}</p>
          ) : (
            <div className="space-y-4">
              {upcomingTasks.length > 0 && (
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] pb-1.5 border-b border-[var(--border-subtle)]">
                    {t('Предстојеће')}
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {upcomingTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-2 py-2.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => updateTask(task.id, { status: 'Завршено' })}
                            className="text-[var(--text-muted)] hover:text-[var(--status-success)] cursor-pointer"
                          >
                            <Circle className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="text-xs font-medium text-[var(--text-primary)] truncate text-left cursor-pointer hover:underline"
                          >
                            {task.title}
                          </button>
                        </div>
                        <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
                          {formatDateDisplay(task.deadline, dateFmt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {completedTasks.length > 0 && (
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] pb-1.5 border-b border-[var(--border-subtle)]">
                    {t('Завршене')}
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)] opacity-75">
                    {completedTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-2 py-2.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => updateTask(task.id, { status: 'Није започето' })}
                            className="text-[var(--status-success)] cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <span className="text-xs line-through text-[var(--text-secondary)] truncate">
                            {task.title}
                          </span>
                        </div>
                        <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
                          {formatDateDisplay(task.deadline, dateFmt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t(`Личне белешке (${subjectNotes.length})`)}
            </h3>
            <button
              type="button"
              onClick={() => setNoteModalOpen(true)}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              + {t('Додај белешку')}
            </button>
          </div>

          {subjectNotes.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">{t('Нема бележака за овај предмет.')}</p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
              {subjectNotes.map((n) => (
                <div key={n.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-[var(--text-primary)]">{n.title}</h4>
                    <button
                      type="button"
                      onClick={() => deleteNote(n.id)}
                      className="text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {n.content && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1 whitespace-pre-wrap line-clamp-4">
                      {n.content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Chapter Add/Edit Modal */}
      <Modal
        open={chapterModalOpen}
        onClose={() => setChapterModalOpen(false)}
        title={editingChapter ? t('Уреди поглавље') : t('Ново поглавље изборног програма')}
      >
        <form onSubmit={handleSaveChapter} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Назив поглавља *')}
            </label>
            <input
              type="text"
              value={chapterName}
              maxLength={FIELD_LIMITS.chapterName}
              onChange={(e) => setChapterName(e.target.value)}
              placeholder={t('Нпр. Комбинаторика или Математичка логика')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t(`Напредак (${chapterProgress}%)`)}
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={chapterProgress}
              onChange={(e) => setChapterProgress(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Белешке за поглавље')}
            </label>
            <textarea
              value={chapterNotes}
              maxLength={FIELD_LIMITS.chapterNotes}
              onChange={(e) => setChapterNotes(e.target.value)}
              rows={4}
              placeholder={t('Кључне дефиниције, теореме, задаци за вежбање...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setChapterModalOpen(false)}
              className="px-4 py-2 rounded-md text-sm border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
            >
              {t('Откажи')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
            >
              {t('Сачувај')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Note Modal */}
      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title={`${t('Нова белешка')} — ${t(subject.name)}`}
      >
        <form onSubmit={handleSaveQuickNote} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Наслов *')}
            </label>
            <input
              type="text"
              value={noteTitle}
              maxLength={FIELD_LIMITS.noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder={t('Наслов белешке...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              {t('Садржај')}
            </label>
            <textarea
              value={noteContent}
              maxLength={FIELD_LIMITS.noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              rows={5}
              placeholder={t('Упишите белешке...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteModalOpen(false)}
              className="px-4 py-2 rounded-md text-sm border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
            >
              {t('Откажи')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
            >
              {t('Сачувај белешку')}
            </button>
          </div>
        </form>
      </Modal>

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
        message={t('Да ли сте сигурни да желите трајно да обришете ову оцену?')}
      />

      <ConfirmDialog
        open={Boolean(deletingChapter)}
        onClose={() => setDeletingChapter(null)}
        onConfirm={async () => {
          if (deletingChapter) {
            await deleteMathChapter(deletingChapter.id);
            setDeletingChapter(null);
          }
        }}
        title={t('Обриши поглавље')}
        message={t(`Да ли сте сигурни да желите да обришете поглавље „${deletingChapter?.name || ''}“?`)}
      />
    </div>
  );
};
