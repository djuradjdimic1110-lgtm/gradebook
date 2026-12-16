import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  CloudUpload,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserX,
  X,
} from 'lucide-react';
import { GradeBookProvider, useGradeBook } from './context/GradeBookContext';
import { trackPageView } from './lib/analytics';
import { formatDateDisplay, formatSerbianHeaderDate } from './lib/calculations';
import { forceAppUpdate } from './lib/swUpdate';
import type { CalendarEvent, Grade, PageId, Subject, Task } from './types/gradebook';
import { LoginScreen, OnboardingScreen } from './components/AuthAndOnboarding';
import { OfflineIndicator, PWAInstallButton } from './components/PWAWidgets';
import { GradeModal } from './components/modals/GradeModal';
import { TaskModal } from './components/modals/TaskModal';
import { SubjectModal } from './components/modals/SubjectModal';
import { EventModal } from './components/modals/EventModal';
import { GlobalSearchModal } from './components/modals/GlobalSearchModal';
import { PrivacyModal } from './components/modals/PrivacyModal';
import { DashboardPage } from './pages/DashboardPage';
import { GradesPage } from './pages/GradesPage';
import { SubjectsPage } from './pages/SubjectsPage';

const SubjectDetailPage = lazy(() =>
  import('./pages/SubjectDetailPage').then((m) => ({ default: m.SubjectDetailPage }))
);
const TasksPage = lazy(() =>
  import('./pages/TasksPage').then((m) => ({ default: m.TasksPage }))
);
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const StatisticsPage = lazy(() =>
  import('./pages/StatisticsPage').then((m) => ({ default: m.StatisticsPage }))
);
const NotesPage = lazy(() =>
  import('./pages/NotesPage').then((m) => ({ default: m.NotesPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const TimetablePage = lazy(() =>
  import('./pages/TimetablePage').then((m) => ({ default: m.TimetablePage }))
);
const AbsencesPage = lazy(() =>
  import('./pages/AbsencesPage').then((m) => ({ default: m.AbsencesPage }))
);
const EnrollmentPointsPage = lazy(() =>
  import('./pages/EnrollmentPointsPage').then((m) => ({ default: m.EnrollmentPointsPage }))
);

const PageSkeleton: React.FC = () => (
  <div className="space-y-3">
    <div className="h-6 w-48 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)]" />
    <div className="h-20 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
    <div className="h-56 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
  </div>
);

interface NavItemDef {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { title: string; items: NavItemDef[] }[] = [
  {
    title: 'Преглед',
    items: [
      { id: 'dashboard', label: 'Контролна табла', icon: LayoutDashboard },
      { id: 'subjects', label: 'Предмети', icon: BookOpen },
      { id: 'grades', label: 'Оцене', icon: Award },
    ],
  },
  {
    title: 'Планирање',
    items: [
      { id: 'timetable', label: 'Распоред часова', icon: Clock },
      { id: 'tasks', label: 'Обавезе', icon: CheckSquare },
      { id: 'calendar', label: 'Календар', icon: Calendar },
      { id: 'absences', label: 'Изостанци', icon: UserX },
    ],
  },
  {
    title: 'Аналитика и алати',
    items: [
      { id: 'enrollment-points', label: 'Поени за упис', icon: Calculator },
      { id: 'statistics', label: 'Статистика', icon: BarChart3 },
      { id: 'notes', label: 'Белешке', icon: FileText },
      { id: 'settings', label: 'Подешавања', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS: NavItemDef[] = NAV_GROUPS.flatMap((g) => g.items);

const Workspace: React.FC = () => {
  const {
    authReady,
    user,
    isGuest,
    profile,
    profileLoaded,
    subjects,
    grades,
    tasks,
    absences,
    notifications,
    script,
    t,
    setScript,
    toasts,
    dismissToast,
    markNotificationRead,
    dismissNotification,
    markAllNotificationsRead,
    loginWithGoogle,
    logout,
  } = useGradeBook();

  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gb_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  // Modals state
  const [searchOpen, setSearchOpen] = useState(false);
  const [gradeModalState, setGradeModalState] = useState<{
    open: boolean;
    editing?: Grade | null;
    subjectId?: string;
    programType?: 'regular' | 'elective';
    chapterId?: string | null;
  }>({ open: false });

  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    editing?: Task | null;
    subjectId?: string | null;
    deadline?: string;
  }>({ open: false });

  const [subjectModalState, setSubjectModalState] = useState<{
    open: boolean;
    editing?: Subject | null;
  }>({ open: false });

  const [eventModalState, setEventModalState] = useState<{
    open: boolean;
    editing?: CalendarEvent | null;
    date?: string;
  }>({ open: false });

  // Popovers
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifShowHistory, setNotifShowHistory] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const quickAddRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('gb_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const navigateTo = useCallback((page: PageId, subjectId?: string) => {
    if (subjectId) setSelectedSubjectId(subjectId);
    setActivePage(page);
    setMobileMoreOpen(false);
  }, []);

  // Global keyboard shortcuts: Ctrl+K (search), N (quick-add task when not typing), Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        setQuickAddOpen(false);
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setMobileMoreOpen(false);
        return;
      }

      if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n') {
        if (
          !searchOpen &&
          !gradeModalState.open &&
          !taskModalState.open &&
          !subjectModalState.open &&
          !eventModalState.open
        ) {
          e.preventDefault();
          setTaskModalState({ open: true });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    searchOpen,
    gradeModalState.open,
    taskModalState.open,
    subjectModalState.open,
    eventModalState.open,
  ]);

  // Outside click for header dropdowns
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const targetNode = e.target as Node;
      if (quickAddRef.current && !quickAddRef.current.contains(targetNode)) setQuickAddOpen(false);
      if (notifRef.current && !notifRef.current.contains(targetNode)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(targetNode)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Analytics page view tracking (includes login & onboarding screens)
  const trackedView = useMemo(() => {
    if (!authReady) return null;
    if (!user && !isGuest) return 'login';
    if (!isGuest && !profileLoaded) return null;
    if (!profile || !profile.onboardingCompleted) return 'onboarding';
    return activePage;
  }, [authReady, user, isGuest, profileLoaded, profile, activePage]);

  useEffect(() => {
    if (trackedView) {
      trackPageView(trackedView);
    }
  }, [trackedView]);

  const headerDate = useMemo(() => t(formatSerbianHeaderDate(new Date())), [t]);
  const activeNotifications = useMemo(
    () => notifications.filter((n) => !n.dismissed),
    [notifications]
  );
  const unreadNotifCount = useMemo(
    () => activeNotifications.filter((n) => !n.read).length,
    [activeNotifications]
  );

  const activeSubjectsCount = useMemo(
    () => subjects.filter((s) => !s.archived).length,
    [subjects]
  );
  const openTasksCount = useMemo(
    () => tasks.filter((item) => item.status !== 'Завршено').length,
    [tasks]
  );
  const unresolvedAbsencesCount = useMemo(
    () =>
      absences
        .filter((a) => a.status !== 'Оправдан')
        .reduce((sum, a) => sum + a.lessonCount, 0),
    [absences]
  );

  const navCounts: Partial<Record<PageId, number>> = useMemo(
    () => ({
      subjects: activeSubjectsCount,
      grades: grades.length,
      tasks: openTasksCount,
      absences: unresolvedAbsencesCount,
    }),
    [activeSubjectsCount, grades.length, openTasksCount, unresolvedAbsencesCount]
  );

  const pageTitle = useMemo(() => {
    if (activePage === 'subject-detail') {
      return subjects.find((s) => s.id === selectedSubjectId)?.name || t('Детаљи предмета');
    }
    return t(ALL_NAV_ITEMS.find((i) => i.id === activePage)?.label || 'Prosek+');
  }, [activePage, selectedSubjectId, subjects, t]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] text-[var(--text-secondary)] text-sm">
        {t('Учитавање Prosek+ апликације...')}
      </div>
    );
  }

  if (!user && !isGuest) {
    return (
      <>
        <LoginScreen />
        <OfflineIndicator />
      </>
    );
  }

  if (!isGuest && !profileLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] p-6">
        <div className="w-full max-w-3xl">
          <PageSkeleton />
        </div>
      </div>
    );
  }

  if (!profile || !profile.onboardingCompleted) {
    return (
      <>
        <OnboardingScreen />
        <OfflineIndicator />
      </>
    );
  }

  const dateFmt = profile.dateFormat || 'dd.MM.yyyy';

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Desktop Collapsible Sidebar (Deep Navy Institutional) */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-[var(--sidebar-text)] transition-[width] duration-150 ${
          sidebarCollapsed ? 'w-[60px]' : 'w-[228px]'
        }`}
      >
        <div className="h-12 px-3.5 flex items-center justify-between border-b border-[var(--sidebar-border)]">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <div className="w-6 h-6 rounded bg-[var(--accent)] border border-white/15 flex items-center justify-center text-white font-semibold text-[11px] shrink-0">
              P+
            </div>
            {!sidebarCollapsed && (
              <span className="font-display font-semibold text-sm tracking-tight text-white truncate">
                Prosek+
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={t(sidebarCollapsed ? 'Прошири мени' : 'Скупи мени')}
            className="p-1 rounded text-[var(--sidebar-muted)] hover:text-white hover:bg-[var(--sidebar-hover)] transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)]">
                  {t(group.title)}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activePage === item.id ||
                  (activePage === 'subject-detail' && item.id === 'subjects');
                const badgeCount = navCounts[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    title={sidebarCollapsed ? t(item.label) : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[var(--sidebar-active)] text-[var(--sidebar-text-active)]'
                        : 'text-[var(--sidebar-text)] hover:text-white hover:bg-[var(--sidebar-hover)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-[var(--sidebar-muted)]'
                        }`}
                      />
                      {!sidebarCollapsed && <span className="truncate">{t(item.label)}</span>}
                    </span>
                    {!sidebarCollapsed && typeof badgeCount === 'number' && badgeCount > 0 && (
                      <span
                        className={`text-[11px] font-mono-num shrink-0 ${
                          isActive ? 'text-white/85' : 'text-[var(--sidebar-muted)]'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Profile Summary */}
        <div className="p-2.5 border-t border-[var(--sidebar-border)]">
          <button
            type="button"
            onClick={() => navigateTo('settings')}
            className="w-full flex items-center gap-2.5 p-1.5 rounded hover:bg-[var(--sidebar-hover)] transition-colors text-left cursor-pointer"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded object-cover border border-white/15 shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded bg-[var(--sidebar-active)] text-white flex items-center justify-center text-xs font-semibold shrink-0">
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {profile.displayName}
                </div>
                <div className="text-[11px] text-[var(--sidebar-muted)] truncate">
                  {isGuest && !user
                    ? t('Локални режим')
                    : `${profile.schoolType ? t(profile.schoolType === 'Основна школа' ? 'ОШ · ' : 'СШ · ') : ''}${t(profile.gradeLevel)} · ${profile.schoolYear}`}
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="h-12 px-4 sm:px-5 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden w-6 h-6 rounded bg-[var(--accent)] flex items-center justify-center text-white font-semibold text-[11px] shrink-0">
              P+
            </div>
            <div className="min-w-0 flex items-baseline gap-2.5">
              {activePage === 'subject-detail' ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigateTo('subjects')}
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                  >
                    {t('Предмети')}
                  </button>
                  <span className="text-xs text-[var(--text-muted)]">/</span>
                  <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {pageTitle}
                  </h1>
                </div>
              ) : (
                <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {pageTitle}
                </h1>
              )}
              <span className="hidden sm:inline text-[11px] font-mono-num text-[var(--text-muted)] truncate">
                {headerDate}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isGuest && !user && (
              <button
                type="button"
                onClick={() => void loginWithGoogle()}
                title={t('Повежи Google налог и сачувај податке у облаку')}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/10 hover:bg-[var(--accent)]/15 px-2 sm:px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <CloudUpload className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">{t('Сачувај')}</span>
                <span className="hidden sm:inline">{t('Повежи Google')}</span>
              </button>
            )}

            {/* Fast Cyrillic / Latinica Switcher */}
            <button
              type="button"
              onClick={() => void setScript(script === 'sr-Cyrl' ? 'sr-Latn' : 'sr-Cyrl')}
              title={t('Промени писмо (Ћирилица / Латиница)')}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] px-2 py-1.5 text-[11px] font-mono-num font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {script === 'sr-Cyrl' ? 'Ћир' : 'Lat'}
            </button>

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] px-2.5 sm:px-3 py-1.5 text-xs text-[var(--text-secondary)] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('Претрага...')}</span>
              <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono-num text-[var(--text-muted)] border border-[var(--border-subtle)] rounded">
                Ctrl K
              </kbd>
            </button>

            {/* Quick-add dropdown */}
            <div className="relative" ref={quickAddRef}>
              <button
                type="button"
                onClick={() => setQuickAddOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('Брзи унос')}</span>
                <ChevronDown className="w-3 h-3 hidden sm:inline" />
              </button>

              {quickAddOpen && (
                <div className="absolute right-0 mt-1.5 w-48 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-md p-1 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddOpen(false);
                      setGradeModalState({ open: true });
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    {t('Додај оцену')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddOpen(false);
                      setTaskModalState({ open: true });
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    {t('Додај обавезу (N)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddOpen(false);
                      setSubjectModalState({ open: true });
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    {t('Додај предмет')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddOpen(false);
                      setEventModalState({ open: true });
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    {t('Додај догађај')}
                  </button>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={t('Обавештења')}
                className="relative p-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded bg-[var(--accent)] text-white text-[10px] font-mono-num flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 sm:w-96 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-md overflow-hidden z-40">
                  <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-subtle)]">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {t('Обавештења и подсетници')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setNotifShowHistory((h) => !h)}
                        className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {t(notifShowHistory ? 'Активна' : 'Историја')}
                      </button>
                      {unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          {t('Означи прочитано')}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {(notifShowHistory ? notifications : activeNotifications).length === 0 ? (
                      <div className="py-7 px-4 text-center text-xs text-[var(--text-muted)]">
                        {t(notifShowHistory ? 'Нема сачуваних подсетника.' : 'Нема нових подсетника.')}
                      </div>
                    ) : (
                      (notifShowHistory ? notifications : activeNotifications).map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 flex items-start justify-between gap-2.5 ${
                            !n.read ? 'bg-[var(--bg-secondary)]/60' : ''
                          }`}
                        >
                          <div
                            className="min-w-0 flex-1 cursor-pointer"
                            onClick={() => markNotificationRead(n.id)}
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-[var(--text-primary)]">
                                {t(n.title)}
                              </span>
                              {!n.read && (
                                <span className="text-[10px] text-[var(--accent)] font-medium">
                                  {t('Ново')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5">{t(n.message)}</p>
                            <span className="text-[10px] font-mono-num text-[var(--text-muted)] mt-1 block">
                              {formatDateDisplay(n.targetDate, dateFmt)}
                            </span>
                          </div>
                          {!n.dismissed && (
                            <button
                              type="button"
                              onClick={() => dismissNotification(n.id)}
                              aria-label={t('Одбаци обавештење')}
                              className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-label={t('Профилни мени')}
                className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] p-1 sm:pr-2 transition-colors cursor-pointer"
              >
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-sm object-cover"
                  />
                ) : (
                  <div className="w-5 h-5 rounded-sm bg-[var(--bg-secondary)] flex items-center justify-center text-[11px] font-semibold">
                    {profile.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-medium text-[var(--text-primary)] max-w-[100px] truncate">
                  {profile.displayName}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-md p-1 z-40">
                  <div className="px-2.5 py-2 border-b border-[var(--border-subtle)] mb-1">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {profile.displayName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {user?.email || t('Локални режим (без налога)')}
                    </div>
                  </div>
                  {isGuest && !user && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void loginWithGoogle();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-[var(--accent)] font-medium hover:bg-[var(--accent)]/10 cursor-pointer"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      {t('Повежи Google налог')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigateTo('settings');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    {t('Подешавања')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setPrivacyOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t('Политика приватности')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      void logout();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-[var(--status-error)] hover:bg-[var(--status-error)]/10 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {isGuest && !user ? t('Напусти локални режим') : t('Одјави се')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-5 pb-20 md:pb-6 max-w-[1400px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              onNavigate={navigateTo}
              onOpenAddGrade={(sid) => setGradeModalState({ open: true, subjectId: sid })}
              onOpenAddTask={(sid) => setTaskModalState({ open: true, subjectId: sid ?? null })}
              onOpenAddSubject={() => setSubjectModalState({ open: true })}
              onEditTask={(task) => setTaskModalState({ open: true, editing: task })}
              onEditGrade={(grade) => setGradeModalState({ open: true, editing: grade })}
            />
          )}

          {activePage === 'grades' && (
            <GradesPage
              onOpenAddGrade={(sid) => setGradeModalState({ open: true, subjectId: sid })}
              onEditGrade={(grade) => setGradeModalState({ open: true, editing: grade })}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'subjects' && (
            <SubjectsPage
              onNavigate={navigateTo}
              onOpenAddSubject={() => setSubjectModalState({ open: true })}
              onEditSubject={(subj) => setSubjectModalState({ open: true, editing: subj })}
            />
          )}

          <Suspense fallback={<PageSkeleton />}>
            {activePage === 'subject-detail' && (
              <SubjectDetailPage
                subjectId={selectedSubjectId}
                onBack={() => navigateTo('subjects')}
                onNavigate={navigateTo}
                onOpenAddGrade={(sid, programType = 'regular', chapterId = null) =>
                  setGradeModalState({
                    open: true,
                    subjectId: sid,
                    programType,
                    chapterId,
                  })
                }
                onEditGrade={(grade) => setGradeModalState({ open: true, editing: grade })}
                onOpenAddTask={(sid) => setTaskModalState({ open: true, subjectId: sid })}
                onEditTask={(task) => setTaskModalState({ open: true, editing: task })}
                onEditSubject={(subj) => setSubjectModalState({ open: true, editing: subj })}
              />
            )}

            {activePage === 'tasks' && (
              <TasksPage
                onOpenAddTask={(sid) => setTaskModalState({ open: true, subjectId: sid ?? null })}
                onEditTask={(task) => setTaskModalState({ open: true, editing: task })}
              />
            )}

            {activePage === 'calendar' && (
              <CalendarPage
                onOpenAddEvent={(date) => setEventModalState({ open: true, date })}
                onEditEvent={(ev) => setEventModalState({ open: true, editing: ev })}
                onEditTask={(task) => setTaskModalState({ open: true, editing: task })}
              />
            )}

            {activePage === 'timetable' && <TimetablePage />}
            {activePage === 'absences' && <AbsencesPage />}
            {activePage === 'enrollment-points' && <EnrollmentPointsPage />}
            {activePage === 'statistics' && <StatisticsPage />}
            {activePage === 'notes' && <NotesPage />}
            {activePage === 'settings' && <SettingsPage onNavigate={navigateTo} />}
          </Suspense>
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-1 py-1 flex items-center justify-around">
        {(
          [
            { id: 'dashboard', label: 'Преглед', icon: LayoutDashboard },
            { id: 'grades', label: 'Оцене', icon: Award },
            { id: 'subjects', label: 'Предмети', icon: BookOpen },
            { id: 'timetable', label: 'Распоред', icon: Clock },
            { id: 'tasks', label: 'Обавезе', icon: CheckSquare },
          ] as { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((item) => {
          const Icon = item.icon;
          const active =
            activePage === item.id ||
            (activePage === 'subject-detail' && item.id === 'subjects');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded text-[10px] font-medium min-w-[54px] min-h-[42px] cursor-pointer ${
                active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{t(item.label)}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded text-[10px] font-medium min-w-[54px] min-h-[42px] cursor-pointer ${
            activePage === 'calendar' ||
            activePage === 'absences' ||
            activePage === 'enrollment-points' ||
            activePage === 'statistics' ||
            activePage === 'notes' ||
            activePage === 'settings'
              ? 'text-[var(--accent)]'
              : 'text-[var(--text-muted)]'
          }`}
        >
          <MoreHorizontal className="w-4 h-4 mb-0.5" />
          <span>{t('Више')}</span>
        </button>
      </nav>

      {/* Mobile "More" Sheet */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50 flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-md border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <span className="text-sm font-semibold">{t('Додатне странице')}</span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="p-1.5 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {(
              [
                { id: 'calendar', label: 'Календар', icon: Calendar },
                { id: 'absences', label: 'Изостанци', icon: UserX },
                { id: 'enrollment-points', label: 'Поени за упис', icon: Calculator },
                { id: 'statistics', label: 'Статистика', icon: BarChart3 },
                { id: 'notes', label: 'Белешке', icon: FileText },
                { id: 'settings', label: 'Подешавања', icon: Settings },
              ] as { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded hover:bg-[var(--bg-secondary)] text-sm font-medium text-left"
                >
                  <Icon className="w-4 h-4 text-[var(--accent)]" />
                  <span>{t(item.label)}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                setPrivacyOpen(true);
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded hover:bg-[var(--bg-secondary)] text-sm font-medium text-left"
            >
              <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
              <span>{t('Политика приватности')}</span>
            </button>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void setScript(script === 'sr-Cyrl' ? 'sr-Latn' : 'sr-Cyrl')}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-medium text-[var(--text-primary)]"
              >
                <span>{t('Писмо')}:</span>
                <span className="font-mono-num font-semibold">
                  {script === 'sr-Cyrl' ? 'Ћирилица → Latinica' : 'Latinica → Ћирилица'}
                </span>
              </button>
              <PWAInstallButton />
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <GradeModal
        open={gradeModalState.open}
        onClose={() => setGradeModalState({ open: false })}
        editingGrade={gradeModalState.editing}
        defaultSubjectId={gradeModalState.subjectId}
        defaultProgramType={gradeModalState.programType}
        defaultChapterId={gradeModalState.chapterId}
      />

      <TaskModal
        open={taskModalState.open}
        onClose={() => setTaskModalState({ open: false })}
        editingTask={taskModalState.editing}
        defaultSubjectId={taskModalState.subjectId}
        defaultDeadline={taskModalState.deadline}
      />

      <SubjectModal
        open={subjectModalState.open}
        onClose={() => setSubjectModalState({ open: false })}
        editingSubject={subjectModalState.editing}
      />

      <EventModal
        open={eventModalState.open}
        onClose={() => setEventModalState({ open: false })}
        editingEvent={eventModalState.editing}
        defaultDate={eventModalState.date}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigateTo}
      />

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />

      <OfflineIndicator />

      {/* Toasts */}
      <div className="fixed bottom-16 md:bottom-5 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toastItem) => (
          <div
            key={toastItem.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-md"
          >
            <Check
              className={`w-3.5 h-3.5 shrink-0 ${
                toastItem.tone === 'error'
                  ? 'text-[var(--status-error)]'
                  : toastItem.tone === 'info'
                  ? 'text-[var(--text-secondary)]'
                  : 'text-[var(--status-success)]'
              }`}
            />
            <span>{toastItem.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toastItem.id)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] ml-1 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const UpdateFallbackBanner: React.FC = () => {
  const { t } = useGradeBook();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onAvailable = () => setVisible(true);
    window.addEventListener('pwa-update-available', onAvailable);
    return () => window.removeEventListener('pwa-update-available', onAvailable);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-[var(--accent)] text-white px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
      <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
        <Sparkles className="w-4 h-4 shrink-0 animate-pulse" />
        <span>{t('Нова верзија апликације је доступна!')}</span>
      </div>
      <button
        type="button"
        onClick={() => void forceAppUpdate()}
        className="px-3 py-1.5 rounded bg-white text-[var(--accent)] text-xs font-semibold hover:bg-white/90 transition-colors cursor-pointer shrink-0"
      >
        {t('Ажурирај одмах')}
      </button>
    </div>
  );
};

const NEW_PUBLIC_URL = 'https://prosekplus.vercel.app';
const LEGACY_NOTICE_SESSION_KEY = 'gb_legacy_notice_dismissed';

const LegacyDomainMigrationBanner: React.FC = () => {
  const { t, isGuest, user, loginWithGoogle } = useGradeBook();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(LEGACY_NOTICE_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  const isLegacyRunApp =
    typeof window !== 'undefined' && window.location.hostname.endsWith('.run.app');

  if (!isLegacyRunApp || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(LEGACY_NOTICE_SESSION_KEY, '1');
    } catch {
      // Ignore storage error
    }
  };

  return (
    <div className="relative z-40 border-b border-amber-300/60 bg-amber-50 dark:bg-amber-950/60 dark:border-amber-700/50 text-amber-950 dark:text-amber-100 px-3 sm:px-5 py-2.5">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pr-7 sm:pr-0">
        <div className="text-xs leading-relaxed">
          <span className="font-semibold">{t('Апликација је пресељена на нову адресу:')}</span>{' '}
          <span className="font-mono-num font-semibold underline decoration-amber-500/60">
            prosekplus.vercel.app
          </span>
          {isGuest && !user ? (
            <span>
              {' — '}
              {t('повежи Google налог да сачуваш локалне податке пре преласка.')}
            </span>
          ) : (
            <span>
              {' — '}
              {t('сви твоји подаци са Google налога те већ чекају тамо.')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isGuest && !user && (
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{t('Сачувај на Google')}</span>
            </button>
          )}
          <a
            href={NEW_PUBLIC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-amber-700/30 dark:border-amber-400/40 bg-white dark:bg-amber-900/50 hover:bg-amber-100/70 px-2.5 py-1 text-[11px] font-semibold text-amber-950 dark:text-amber-100 transition-colors"
          >
            <span>{t('Отвори нови сајт')}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t('Затвори обавештење')}
            className="absolute right-2.5 top-2.5 sm:static p-1 rounded text-amber-800/80 dark:text-amber-200/80 hover:bg-amber-200/50 dark:hover:bg-amber-800/40 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <GradeBookProvider>
      <UpdateFallbackBanner />
      <LegacyDomainMigrationBanner />
      <Workspace />
    </GradeBookProvider>
  );
}
