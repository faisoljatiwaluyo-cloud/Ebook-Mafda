import { useCallback, useEffect, useState } from 'react';
import type {
  ActivityLog,
  AnalyticsSummary,
  Announcement,
  Bookmark,
  ClassRoom,
  Ebook,
  EbookCategory,
  Quiz,
  ReadingNote,
  ReadingProgress,
  SafeUser,
  SchoolSettings,
  Subject,
} from './types/library';
import { apiRequest, setAuthToken } from './lib/api';
import { signOutFirebase } from './lib/firebase';
import { canAccessSection } from './utils/libraryLogic';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { LandingPage, LoginPage } from './components/PublicPages';
import {
  AchievementsView,
  BookDetailView,
  CatalogView,
  FavoritesView,
  ProfileSettingsView,
  QuizResultsTableView,
  ReadingHistoryView,
  StudentDashboardView,
  StudentQuizzesView,
  type StudentDashboardData,
} from './components/StudentViews';
import {
  AnnouncementsManageView,
  ManageEbooksView,
  StudentMonitoringView,
  TeacherDashboardView,
  type StudentMonitorRow,
} from './components/TeacherViews';
import {
  AdminAcademicView,
  AdminDashboardView,
  AdminReportsView,
  AdminSettingsView,
  AdminUsersView,
} from './components/AdminViews';
import { PdfReaderView } from './components/PdfReaderView';
import {
  ManageQuizzesView,
  QuizRunnerView,
  type EnrichedAttempt,
  type EnrichedQuiz,
} from './components/QuizViews';

interface PublicBootstrap {
  settings: SchoolSettings;
  adminClaimed: boolean;
  stats: {
    totalStudents: number;
    totalTeachers: number;
    totalEbooks: number;
    totalSubjects: number;
    totalQuizzes: number;
  };
  subjects: Subject[];
  classes: ClassRoom[];
  categories: EbookCategory[];
  publicEbooks: Ebook[];
}

interface BookDetailBundle {
  ebook: Ebook;
  progress: ReadingProgress | null;
  bookmarks: Bookmark[];
  notes: ReadingNote[];
  isFavorite: boolean;
  relatedQuizzes: Quiz[];
  recommended: Ebook[];
}

const PAGE_TITLES: Record<string, string> = {
  'student-dashboard': 'Beranda Siswa',
  catalog: 'Katalog E-Book',
  'book-detail': 'Detail E-Book',
  reader: 'Pembaca PDF Interaktif',
  favorites: 'Buku Favorit',
  history: 'Riwayat Membaca',
  'student-quizzes': 'Kuis Interaktif',
  'quiz-runner': 'Pengerjaan Kuis',
  'quiz-results': 'Hasil Kuis Saya',
  achievements: 'Pencapaian & Peringkat',
  profile: 'Profil & Pengaturan Akun',
  'teacher-dashboard': 'Dashboard Guru',
  'teacher-ebooks': 'Kelola E-Book',
  'teacher-upload': 'Upload E-Book Baru',
  'teacher-quizzes': 'Kelola Kuis & Bank Soal',
  'teacher-quiz-results': 'Hasil Kuis Siswa',
  'teacher-monitoring': 'Monitoring Perkembangan Siswa',
  'teacher-announcements': 'Pengumuman Pembelajaran',
  'admin-dashboard': 'Dashboard Administrator',
  'admin-users': 'Manajemen Pengguna',
  'admin-classes': 'Manajemen Kelas, Mapel & Kategori',
  'admin-ebooks': 'Manajemen & Moderasi E-Book',
  'admin-quizzes': 'Manajemen Kuis & Bank Soal',
  'admin-announcements': 'Manajemen Pengumuman',
  'admin-reports': 'Laporan, Statistik & Audit Log',
  'admin-settings': 'Pengaturan Madrasah & Sistem',
};

function defaultPageForRole(role: SafeUser['role']): string {
  if (role === 'admin') return 'admin-dashboard';
  if (role === 'guru') return 'teacher-dashboard';
  return 'student-dashboard';
}

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [bootstrap, setBootstrap] = useState<PublicBootstrap | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [bootstrapLoading, setBootstrapLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'landing' | 'login' | 'app'>('landing');
  const [user, setUser] = useState<SafeUser | null>(null);
  const [activePage, setActivePage] = useState('student-dashboard');

  // Shared Authenticated Data
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [categories, setCategories] = useState<EbookCategory[]>([]);
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [ebooks, setEbooks] = useState<Ebook[]>([]);
  const [quizzes, setQuizzes] = useState<EnrichedQuiz[]>([]);
  const [attempts, setAttempts] = useState<EnrichedAttempt[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Role-specific Data
  const [studentDashboard, setStudentDashboard] = useState<StudentDashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [studentMonitoring, setStudentMonitoring] = useState<StudentMonitorRow[]>([]);
  const [adminUsers, setAdminUsers] = useState<SafeUser[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  // Active Book / Reader / Quiz context
  const [activeBookBundle, setActiveBookBundle] = useState<BookDetailBundle | null>(null);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const loadBootstrap = useCallback(async () => {
    setBootstrapLoading(true);
    setBootstrapError(null);
    try {
      const data = await apiRequest<PublicBootstrap>('/api/public/bootstrap');
      setBootstrap(data);
      setSettings(data.settings);
      setClasses(data.classes);
      setSubjects(data.subjects);
      setCategories(data.categories);
    } catch (err) {
      console.error('Failed to bootstrap:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal terhubung ke server Mafatihul Huda Digital Library.';
      setBootstrapError(message);
    } finally {
      setBootstrapLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const loadWorkspaceData = useCallback(async (currentUser: SafeUser) => {
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      const ws = await apiRequest<{
        classes: ClassRoom[];
        subjects: Subject[];
        categories: EbookCategory[];
        settings: SchoolSettings;
        ebooks: Ebook[];
        quizzes: EnrichedQuiz[];
        attempts: EnrichedAttempt[];
        announcements: Announcement[];
        studentDashboard?: StudentDashboardData;
        analytics?: AnalyticsSummary;
        studentMonitoring?: StudentMonitorRow[];
        users?: SafeUser[];
        logs?: ActivityLog[];
      }>('/api/workspace');

      setClasses(ws.classes);
      setSubjects(ws.subjects);
      setCategories(ws.categories);
      setSettings(ws.settings);
      setEbooks(ws.ebooks);
      setQuizzes(ws.quizzes);
      setAttempts(ws.attempts);
      setAnnouncements(ws.announcements);

      if (currentUser.role === 'siswa' && ws.studentDashboard) {
        setStudentDashboard(ws.studentDashboard);
      } else if (currentUser.role === 'guru') {
        if (ws.analytics) setAnalytics(ws.analytics);
        if (ws.studentMonitoring) setStudentMonitoring(ws.studentMonitoring);
      } else if (currentUser.role === 'admin') {
        if (ws.analytics) setAnalytics(ws.analytics);
        if (ws.studentMonitoring) setStudentMonitoring(ws.studentMonitoring);
        if (ws.users) setAdminUsers(ws.users);
        if (ws.logs) setActivityLogs(ws.logs);
      }
    } catch (err) {
      console.error('Failed to load workspace:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal memuat data dashboard dari server.';
      setWorkspaceError(message);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  const handleLoginSuccess = async (token: string, loggedUser: SafeUser) => {
    setAuthToken(token);
    setUser(loggedUser);
    setStudentDashboard(null);
    setAnalytics(null);
    setWorkspaceError(null);
    const startPage = defaultPageForRole(loggedUser.role);
    setActivePage(startPage);
    setViewMode('app');
    await loadWorkspaceData(loggedUser);
  };

  const handleLogout = async () => {
    setAuthToken(null);
    await signOutFirebase();
    setUser(null);
    setStudentDashboard(null);
    setAnalytics(null);
    setWorkspaceError(null);
    setActiveBookBundle(null);
    setActiveQuizId(null);
    setViewMode('landing');
    loadBootstrap().catch(() => {});
  };

  const handleNavigate = (pageId: string) => {
    if (!user) return;
    if (pageId === 'quiz-runner' || canAccessSection(user.role, pageId)) {
      setActivePage(pageId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenBookDetail = async (ebookId: string) => {
    const bundle = await apiRequest<BookDetailBundle>(`/api/ebooks/${ebookId}`);
    setActiveBookBundle(bundle);
    setActivePage('book-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReader = async (ebookId: string) => {
    const bundle = await apiRequest<BookDetailBundle>(`/api/ebooks/${ebookId}`);
    setActiveBookBundle(bundle);
    setActivePage('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = async (ebookId: string) => {
    const res = await apiRequest<{ isFavorite: boolean }>('/api/reading/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ ebookId }),
    });
    if (activeBookBundle && activeBookBundle.ebook.id === ebookId) {
      setActiveBookBundle({ ...activeBookBundle, isFavorite: res.isFavorite });
    }
    if (user) {
      loadWorkspaceData(user).catch(() => {});
    }
  };

  const handleStartQuiz = (quizId: string) => {
    setActiveQuizId(quizId);
    setActivePage('quiz-runner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!bootstrap || !settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAF9] dark:bg-[#0B1210] px-4">
        {bootstrapError && !bootstrapLoading ? (
          <div className="max-w-md w-full bg-white dark:bg-[#111C18] border border-slate-200 dark:border-emerald-900/40 rounded-2xl p-6 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto font-bold text-xl">
              !
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                Gagal Memuat Perpustakaan Digital
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {bootstrapError}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-500">
                Pastikan layanan API (<code className="font-mono">/api/public/bootstrap</code>) tersedia dan koneksi internet Anda stabil.
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadBootstrap()}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Coba Muat Ulang
            </button>
          </div>
        ) : (
          <div className="text-center space-y-3">
            <div className="w-9 h-9 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Memuat Mafatihul Huda Digital Library...
            </p>
          </div>
        )}
      </div>
    );
  }

  if (viewMode === 'landing') {
    return (
      <ErrorBoundary>
        <LandingPage bootstrap={bootstrap} onGoLogin={() => setViewMode('login')} />
      </ErrorBoundary>
    );
  }

  if (viewMode === 'login' || !user) {
    return (
      <ErrorBoundary>
        <LoginPage
          settings={settings}
          onSuccess={handleLoginSuccess}
          onBackHome={() => setViewMode('landing')}
        />
      </ErrorBoundary>
    );
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const favoriteIds = new Set((studentDashboard?.favorites || []).map((f) => f.ebookId));
  const progressMap = new Map((studentDashboard?.progress || []).map((p) => [p.ebookId, p]));

  return (
    <ErrorBoundary>
      <AppShell
        user={user}
        settings={settings}
        activePage={activePage}
        pageTitle={PAGE_TITLES[activePage] || settings.appName}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      >
        {/* ======================== LOADING & ERROR STATE ======================== */}
        {((user.role === 'siswa' && activePage === 'student-dashboard' && !studentDashboard) ||
          (user.role === 'guru' && activePage === 'teacher-dashboard' && !analytics) ||
          (user.role === 'admin' && activePage === 'admin-dashboard' && !analytics)) && (
          <div className="min-h-[360px] flex items-center justify-center">
            {workspaceError && !workspaceLoading ? (
              <div className="max-w-md w-full bg-white dark:bg-[#111C18] border border-slate-200 dark:border-emerald-900/40 rounded-2xl p-6 text-center space-y-4">
                <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto font-bold text-lg">
                  !
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Gagal Memuat {PAGE_TITLES[activePage] || 'Dashboard'}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{workspaceError}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => loadWorkspaceData(user)}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Muat Ulang Data
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Masuk Kembali
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-3">
                <div className="w-8 h-8 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Memuat {PAGE_TITLES[activePage] || 'Dashboard'}...
                </p>
              </div>
            )}
          </div>
        )}

        {/* ======================== SISWA PAGES ======================== */}
        {user.role === 'siswa' && activePage === 'student-dashboard' && studentDashboard && (
          <StudentDashboardView
            user={user}
            dashboard={studentDashboard}
            ebooks={ebooks}
            subjects={subjects}
            quizzes={quizzes}
            onOpenBook={handleOpenBookDetail}
            onReadBook={handleOpenReader}
            onOpenQuiz={handleStartQuiz}
            onNavigate={handleNavigate}
          />
        )}

        {user.role === 'siswa' && activePage === 'catalog' && (
          <CatalogView
            ebooks={ebooks}
            subjects={subjects}
            classes={classes}
            categories={categories}
            favoriteIds={favoriteIds}
            progressMap={progressMap}
            onOpenBook={handleOpenBookDetail}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {user.role === 'siswa' && activePage === 'favorites' && (
          <FavoritesView
            ebooks={ebooks}
            favoriteIds={favoriteIds}
            subjects={subjects}
            onOpenBook={handleOpenBookDetail}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {user.role === 'siswa' && activePage === 'history' && studentDashboard && (
          <ReadingHistoryView
            progressList={studentDashboard.progress}
            ebooks={ebooks}
            subjects={subjects}
            onReadBook={handleOpenReader}
          />
        )}

        {user.role === 'siswa' && activePage === 'student-quizzes' && (
          <StudentQuizzesView
            quizzes={quizzes}
            attempts={attempts}
            onStartQuiz={handleStartQuiz}
          />
        )}

        {user.role === 'siswa' && activePage === 'quiz-results' && (
          <QuizResultsTableView attempts={attempts} />
        )}

        {user.role === 'siswa' && activePage === 'achievements' && studentDashboard && (
          <AchievementsView user={user} dashboard={studentDashboard} />
        )}

        {/* ======================== SHARED READER / DETAIL / QUIZ ======================== */}
        {activePage === 'book-detail' && activeBookBundle && (
          <BookDetailView
            ebook={activeBookBundle.ebook}
            subjectName={subjectMap.get(activeBookBundle.ebook.subjectId) || 'Umum'}
            classNameLabel={classMap.get(activeBookBundle.ebook.classId) || '-'}
            categoryName={categoryMap.get(activeBookBundle.ebook.categoryId) || 'Umum'}
            progress={activeBookBundle.progress}
            isFavorite={activeBookBundle.isFavorite}
            relatedQuizzes={activeBookBundle.relatedQuizzes}
            recommended={activeBookBundle.recommended}
            subjects={subjects}
            onBack={() =>
              handleNavigate(
                user.role === 'siswa'
                  ? 'catalog'
                  : user.role === 'guru'
                  ? 'teacher-ebooks'
                  : 'admin-ebooks'
              )
            }
            onReadNow={() => handleOpenReader(activeBookBundle.ebook.id)}
            onToggleFavorite={() => handleToggleFavorite(activeBookBundle.ebook.id)}
            onOpenQuiz={handleStartQuiz}
            onOpenBook={handleOpenBookDetail}
          />
        )}

        {activePage === 'reader' && activeBookBundle && (
          <PdfReaderView
            ebook={activeBookBundle.ebook}
            subjectName={subjectMap.get(activeBookBundle.ebook.subjectId) || 'Umum'}
            initialProgress={activeBookBundle.progress}
            initialBookmarks={activeBookBundle.bookmarks}
            initialNotes={activeBookBundle.notes}
            relatedQuizzes={activeBookBundle.relatedQuizzes}
            recommendedBooks={activeBookBundle.recommended}
            subjects={subjects}
            darkMode={darkMode}
            onToggleDark={() => setDarkMode((d) => !d)}
            onBack={() =>
              handleNavigate(
                user.role === 'siswa'
                  ? 'catalog'
                  : user.role === 'guru'
                  ? 'teacher-ebooks'
                  : 'admin-ebooks'
              )
            }
            onOpenQuiz={handleStartQuiz}
            onOpenBook={handleOpenBookDetail}
            onProgressUpdated={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {activePage === 'quiz-runner' && activeQuizId && (
          <QuizRunnerView
            quizId={activeQuizId}
            onBack={() => handleNavigate('student-quizzes')}
            onCompleted={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {activePage === 'profile' && (
          <ProfileSettingsView user={user} onUserUpdated={(u) => setUser(u)} />
        )}

        {/* ======================== GURU PAGES ======================== */}
        {user.role === 'guru' && activePage === 'teacher-dashboard' && analytics && (
          <TeacherDashboardView
            user={user}
            analytics={analytics}
            ebooks={ebooks}
            quizCount={quizzes.length}
            onNavigate={handleNavigate}
          />
        )}

        {user.role === 'guru' &&
          (activePage === 'teacher-ebooks' || activePage === 'teacher-upload') && (
            <ManageEbooksView
              key={activePage}
              user={user}
              ebooks={ebooks}
              subjects={subjects}
              classes={classes}
              categories={categories}
              initialShowUpload={activePage === 'teacher-upload'}
              onOpenReader={handleOpenReader}
              onRefresh={() => loadWorkspaceData(user).catch(() => {})}
            />
          )}

        {user.role === 'guru' && activePage === 'teacher-quizzes' && (
          <ManageQuizzesView
            user={user}
            quizzes={quizzes}
            ebooks={ebooks}
            subjects={subjects}
            classes={classes}
            onRefresh={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {user.role === 'guru' && activePage === 'teacher-quiz-results' && (
          <QuizResultsTableView attempts={attempts} showStudentColumn />
        )}

        {user.role === 'guru' && activePage === 'teacher-monitoring' && (
          <StudentMonitoringView rows={studentMonitoring} classes={classes} />
        )}

        {user.role === 'guru' && activePage === 'teacher-announcements' && (
          <AnnouncementsManageView
            user={user}
            announcements={announcements}
            classes={classes}
            onRefresh={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {/* ======================== ADMIN PAGES ======================== */}
        {user.role === 'admin' && activePage === 'admin-dashboard' && analytics && (
          <AdminDashboardView
            analytics={analytics}
            settings={settings}
            onNavigate={handleNavigate}
          />
        )}

        {user.role === 'admin' && activePage === 'admin-users' && (
          <AdminUsersView
            users={adminUsers}
            classes={classes}
            subjects={subjects}
            onRefresh={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {user.role === 'admin' && activePage === 'admin-classes' && (
          <AdminAcademicView
            classes={classes}
            subjects={subjects}
            categories={categories}
            onRefresh={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {user.role === 'admin' && activePage === 'admin-ebooks' && (
          <ManageEbooksView
            user={user}
            ebooks={ebooks}
            subjects={subjects}
            classes={classes}
            categories={categories}
            onOpenReader={handleOpenReader}
            onRefresh={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {user.role === 'admin' && activePage === 'admin-quizzes' && (
          <ManageQuizzesView
            user={user}
            quizzes={quizzes}
            ebooks={ebooks}
            subjects={subjects}
            classes={classes}
            onRefresh={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {user.role === 'admin' && activePage === 'admin-announcements' && (
          <AnnouncementsManageView
            user={user}
            announcements={announcements}
            classes={classes}
            onRefresh={() => loadWorkspaceData(user).catch(() => {})}
          />
        )}

        {user.role === 'admin' && activePage === 'admin-reports' && analytics && (
          <AdminReportsView analytics={analytics} settings={settings} logs={activityLogs} />
        )}

        {user.role === 'admin' && activePage === 'admin-settings' && (
          <AdminSettingsView
            settings={settings}
            onSettingsUpdated={(s) => {
              setSettings(s);
              loadBootstrap().catch(() => {});
            }}
          />
        )}
      </AppShell>
    </ErrorBoundary>
  );
}
