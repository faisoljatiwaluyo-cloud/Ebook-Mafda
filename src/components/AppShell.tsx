import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  FileUp,
  FolderKanban,
  GraduationCap,
  Heart,
  History,
  Home,
  LayoutDashboard,
  Library,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import type { SafeUser, SchoolSettings } from '../types/library';
import { MadrasahLogo } from './MadrasahLogo';

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function getNavItemsForRole(role: SafeUser['role']): NavItem[] {
  if (role === 'siswa') {
    return [
      { id: 'student-dashboard', label: 'Beranda', shortLabel: 'Beranda', icon: Home },
      { id: 'catalog', label: 'Katalog E-Book', shortLabel: 'Katalog', icon: Library },
      { id: 'favorites', label: 'Buku Favorit', shortLabel: 'Favorit', icon: Heart },
      { id: 'history', label: 'Riwayat Membaca', shortLabel: 'Riwayat', icon: History },
      { id: 'student-quizzes', label: 'Kuis Interaktif', shortLabel: 'Kuis', icon: ClipboardCheck },
      { id: 'quiz-results', label: 'Hasil Kuis', shortLabel: 'Nilai', icon: BarChart3 },
      { id: 'achievements', label: 'Pencapaian', shortLabel: 'Peringkat', icon: Award },
      { id: 'profile', label: 'Profil Saya', shortLabel: 'Profil', icon: UserCircle },
    ];
  }
  if (role === 'guru') {
    return [
      { id: 'teacher-dashboard', label: 'Dashboard Guru', shortLabel: 'Beranda', icon: LayoutDashboard },
      { id: 'teacher-ebooks', label: 'Kelola E-Book', shortLabel: 'E-Book', icon: BookOpen },
      { id: 'teacher-upload', label: 'Upload Buku', shortLabel: 'Upload', icon: FileUp },
      { id: 'teacher-quizzes', label: 'Kelola Kuis & Soal', shortLabel: 'Kuis', icon: ClipboardCheck },
      { id: 'teacher-quiz-results', label: 'Hasil Kuis Siswa', shortLabel: 'Nilai', icon: BarChart3 },
      { id: 'teacher-monitoring', label: 'Monitoring Siswa', shortLabel: 'Siswa', icon: GraduationCap },
      { id: 'teacher-announcements', label: 'Pengumuman', shortLabel: 'Info', icon: Megaphone },
      { id: 'profile', label: 'Profil Guru', shortLabel: 'Profil', icon: UserCircle },
    ];
  }
  return [
    { id: 'admin-dashboard', label: 'Dashboard Admin', shortLabel: 'Beranda', icon: LayoutDashboard },
    { id: 'admin-users', label: 'Manajemen Pengguna', shortLabel: 'Pengguna', icon: Users },
    { id: 'admin-classes', label: 'Kelas & Mapel', shortLabel: 'Akademik', icon: FolderKanban },
    { id: 'admin-ebooks', label: 'Manajemen E-Book', shortLabel: 'E-Book', icon: BookMarked },
    { id: 'admin-quizzes', label: 'Manajemen Kuis', shortLabel: 'Kuis', icon: ClipboardCheck },
    { id: 'admin-announcements', label: 'Pengumuman', shortLabel: 'Info', icon: Megaphone },
    { id: 'admin-reports', label: 'Laporan & Statistik', shortLabel: 'Laporan', icon: BarChart3 },
    { id: 'admin-settings', label: 'Pengaturan Madrasah', shortLabel: 'Pengaturan', icon: Settings },
  ];
}

interface AppShellProps {
  user: SafeUser;
  settings: SchoolSettings;
  activePage: string;
  pageTitle: string;
  darkMode: boolean;
  onToggleDark: () => void;
  onNavigate: (pageId: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function AppShell({
  user,
  settings,
  activePage,
  pageTitle,
  darkMode,
  onToggleDark,
  onNavigate,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navItems = getNavItemsForRole(user.role);
  const bottomItems = navItems.slice(0, 5);

  const roleLabel =
    user.role === 'admin'
      ? 'Administrator'
      : user.role === 'guru'
      ? 'Guru Pengajar'
      : `Siswa ${user.className || ''}`.trim();

  return (
    <div className="min-h-screen bg-[#F8FAF9] dark:bg-[#0B1210] text-slate-900 dark:text-slate-100 flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#111C18] border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <MadrasahLogo logoUrl={settings.logoUrl} size="md" />
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-slate-900 dark:text-white leading-tight">
              {settings.schoolName}
            </p>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 truncate">
              Digital Library
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigasi Utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.id ||
              (item.id === 'catalog' && (activePage === 'book-detail' || activePage === 'reader'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
              style={{ backgroundColor: user.avatarColor || '#047857' }}
            >
              {user.fullName
                .split(' ')
                .slice(0, 2)
                .map((s) => s[0])
                .join('')
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user.fullName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {roleLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#111C18] h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
            <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <MadrasahLogo logoUrl={settings.logoUrl} size="sm" />
                <span className="text-sm font-bold truncate">{settings.schoolName}</span>
              </div>
              <button
                type="button"
                aria-label="Tutup menu navigasi"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <LogOut className="w-4 h-4" />
                Keluar Akun
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-[#111C18]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {settings.appName}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-white truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 pr-2 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              {roleLabel}
            </span>
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Main Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-20 lg:pb-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation (56px height, well below 15% cap) */}
        <nav
          aria-label="Navigasi Cepat Seluler"
          className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-14 bg-white dark:bg-[#111C18] border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
        >
          {bottomItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-1">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
