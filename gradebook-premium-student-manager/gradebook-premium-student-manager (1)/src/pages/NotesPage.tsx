import React, { useEffect, useMemo, useState } from 'react';
import { Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useGradeBook } from '../context/GradeBookContext';
import { useDebounce } from '../hooks/useDebounce';
import { FIELD_LIMITS, type Note } from '../types/gradebook';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';

export const NotesPage: React.FC = () => {
  const { subjects, notes, addNote, updateNote, deleteNote, t } = useGradeBook();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 160).trim().toLowerCase();
  const [subjectFilter, setSubjectFilter] = useState('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);

  const activeSubjects = useMemo(() => subjects.filter((s) => !s.archived), [subjects]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (subjectFilter !== 'all' && n.subjectId !== subjectFilter) return false;
      if (debounced) {
        return (
          n.title.toLowerCase().includes(debounced) ||
          n.content.toLowerCase().includes(debounced)
        );
      }
      return true;
    });
  }, [notes, subjectFilter, debounced]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) || null,
    [notes, selectedId]
  );

  useEffect(() => {
    if (isCreating) return;
    if (activeNote) {
      setTitle(activeNote.title);
      setContent(activeNote.content);
      setSubjectId(activeNote.subjectId || '');
      setPinned(activeNote.pinned);
    } else if (filteredNotes.length > 0 && !selectedId) {
      setSelectedId(filteredNotes[0].id);
    }
  }, [activeNote, isCreating, filteredNotes, selectedId]);

  const startNewNote = () => {
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setContent('');
    setSubjectId(subjectFilter !== 'all' ? subjectFilter : '');
    setPinned(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (isCreating || !activeNote) {
        await addNote({
          title,
          content,
          subjectId: subjectId || null,
          pinned,
        });
        setIsCreating(false);
      } else {
        await updateNote(activeNote.id, {
          title,
          content,
          subjectId: subjectId || null,
          pinned,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
      {/* Notes List Sidebar */}
      <div className="lg:col-span-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col overflow-hidden">
        <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('Белешке')} ({filteredNotes.length})
            </h3>
            <button
              type="button"
              onClick={startNewNote}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Нова')}
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Претражи белешке...')}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t('Сви предмети')}</option>
            {activeSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {filteredNotes.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-muted)]">
              {t('Нема сачуваних бележака. Кликните „Нова“ за писање.')}
            </div>
          ) : (
            filteredNotes.map((n) => {
              const subj = n.subjectId ? subjectMap.get(n.subjectId) : null;
              const isSelected = !isCreating && n.id === selectedId;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setSelectedId(n.id);
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[var(--bg-secondary)]' : 'hover:bg-[var(--bg-secondary)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {n.title}
                    </span>
                    {n.pinned && <Pin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                    {subj ? t(subj.name) : t('Општа белешка')}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Clean Writing Editor */}
      <div className="lg:col-span-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col">
        {!isCreating && !activeNote ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {t('Изаберите белешку или направите нову')}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {t('Чувајте формуле, тезе за контролне задатке и подсетнике по предметима.')}
            </p>
            <button
              type="button"
              onClick={startNewNote}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[var(--accent)] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Напиши белешку')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex-1 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">{t('Општа белешка (без предмета)')}</option>
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t(s.name)}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPinned((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    pinned
                      ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent)]/10'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  {pinned ? t('Закачено') : t('Закачи')}
                </button>

                {activeNote && !isCreating && (
                  <button
                    type="button"
                    onClick={() => setDeletingNote(activeNote)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] text-[var(--status-error)] hover:bg-[var(--status-error)]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t('Обриши')}
                  </button>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {saving ? t('Чување...') : t('Сачувај')}
                </button>
              </div>
            </div>

            <input
              type="text"
              value={title}
              maxLength={FIELD_LIMITS.noteTitle}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('Наслов белешке...')}
              className="w-full bg-transparent text-base sm:text-lg font-display font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-2 focus:outline-none focus:border-[var(--accent)]"
              required
            />

            <textarea
              value={content}
              maxLength={FIELD_LIMITS.noteContent}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t('Почните са писањем...')}
              className="flex-1 min-h-[300px] w-full bg-transparent text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none resize-none"
            />
          </form>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deletingNote)}
        onClose={() => setDeletingNote(null)}
        onConfirm={async () => {
          if (deletingNote) {
            await deleteNote(deletingNote.id);
            setDeletingNote(null);
            setSelectedId(null);
          }
        }}
        title={t('Обриши белешку')}
        message={t(`Да ли сте сигурни да желите да обришете белешку „${deletingNote?.title || ''}“?`)}
      />
    </div>
  );
};
