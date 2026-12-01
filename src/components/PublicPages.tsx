import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  KeyRound,
  Lock,
  Search,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  ClassRoom,
  Ebook,
  EbookCategory,
  SafeUser,
  SchoolSettings,
  Subject,
} from '../types/library';
import { apiRequest } from '../lib/api';
import { signInWithGoogleFirebase } from '../lib/firebase';
import { MadrasahLogo } from './MadrasahLogo';
import { BookCover } from './BookCover';

const HERO_IMAGE = '/src/assets/images/hero_madrasah_library_1796098027799.jpg';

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

export function LandingPage({
  bootstrap,
  onGoLogin,
}: {
  bootstrap: PublicBootstrap;
  onGoLogin: () => void;
}) {
  const { settings, stats, subjects, classes, publicEbooks } = bootstrap;
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  const filteredBooks = publicEbooks.filter((b) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      (subjectMap.get(b.subjectId) || '').toLowerCase().includes(q);
    const matchSub = selectedSubject === 'all' || b.subjectId === selectedSubject;
    return matchText && matchSub;
  });

  return (
    <div className="min-h-screen bg-[#F8FAF9] dark:bg-[#0B1210] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#111C18]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#beranda"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <MadrasahLogo logoUrl={settings.logoUrl} size="sm" />
            <span>{settings.schoolName}</span>
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#beranda"
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Beranda
            </a>
            <a
              href="#tentang"
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Tentang
            </a>
            <a
              href="#fitur"
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Fitur
            </a>
            <a
              href="#katalog-publik"
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Katalog
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onGoLogin}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Masuk Portal
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split Section */}
      <section id="beranda" className="islamic-lattice-subtle border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide">
                Perpustakaan Digital Resmi · NPSN {settings.npsn} · {settings.accreditation}
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.16]">
                Mafatihul Huda Digital Library – E-Book Interaktif
              </h1>
              <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Platform pembelajaran digital dan perpustakaan elektronik terpadu bagi siswa, guru, dan administrator{' '}
                <strong className="text-slate-900 dark:text-white">{settings.schoolName}</strong>. Baca bahan ajar PDF interaktif, simpan catatan pribadi, dan ukur penguasaan materi melalui kuis otomatis.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGoLogin}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
                >
                  Mulai Membaca Sekarang
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#katalog-publik"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-700 hover:border-emerald-600 transition-colors whitespace-nowrap"
                >
                  Jelajahi Katalog E-Book
                </a>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Tahun Ajaran {settings.academicYear}</span>
                <span aria-hidden="true">·</span>
                <span>Akses Desktop, Tablet & Smartphone</span>
                <span aria-hidden="true">·</span>
                <span>Cipari, Cilacap, Jawa Tengah</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-emerald-950 relative">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Suasana Perpustakaan Digital MA Mafatihul Huda Cipari"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white bg-gradient-to-br from-emerald-900 to-emerald-950">
                    <MadrasahLogo logoUrl={settings.logoUrl} size="lg" />
                    <p className="mt-4 font-serif text-lg font-semibold">{settings.schoolName}</p>
                    <p className="text-xs text-emerald-200 mt-1">{settings.tagline}</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-xs font-medium text-amber-200">{settings.schoolName}</p>
                  <p className="text-sm font-semibold mt-0.5">
                    Integrasi Nilai Keislaman, Literasi Digital, dan Prestasi Akademik
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Institutional KPI Strip below Hero Split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Koleksi E-Book Aktif', value: `${stats.totalEbooks} Judul`, sub: `${stats.totalSubjects} Mata Pelajaran` },
              { label: 'Peserta Didik Terdaftar', value: `${stats.totalStudents} Siswa`, sub: `${classes.length} Rombongan Belajar` },
              { label: 'Tenaga Pendidik', value: `${stats.totalTeachers} Guru`, sub: 'Pengelola Materi & Kuis' },
              { label: 'Kuis Interaktif', value: `${stats.totalQuizzes} Paket`, sub: 'Penilaian Otomatis' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
                <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-800 dark:text-emerald-400">
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{kpi.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About & Ecosystem Section */}
      <section id="tentang" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Tentang Platform
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Transformasi Literasi Digital di MA Mafatihul Huda Cipari
            </h2>
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Mafatihul Huda Digital Library dirancang khusus untuk kebutuhan kurikulum Madrasah Aliyah—menyatukan bahan ajar Pendidikan Agama Islam, Bahasa Arab, MIPA, dan Humaniora dalam satu ruang baca digital yang aman dan terpantau.
            </p>
            <div className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {[
                'Pembaca PDF interaktif dengan Daftar Isi, Bookmark, Catatan Pribadi, dan Pencarian Kata.',
                'Evaluasi langsung berbasis Kuis Pilihan Ganda, Benar-Salah, dan Isian Singkat.',
                'Gamifikasi poin membaca, lencana pencapaian, dan papan peringkat sehat antar siswa.',
                'Hak akses terpisah & terverifikasi server bagi Siswa, Guru, dan Administrator.',
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>

          <div id="fitur" className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: BookOpen,
                title: 'Portal Siswa Interaktif',
                desc: 'Katalog e-book per mata pelajaran, lanjutkan bacaan terakhir, favorit, catatan pribadi, serta mode baca terang dan gelap.',
              },
              {
                icon: GraduationCap,
                title: 'Ruang Kerja Guru',
                desc: 'Unggah e-book PDF, susun bank soal kuis dengan batas waktu, pantau progres membaca siswa, dan kirim pengumuman kelas.',
              },
              {
                icon: Shield,
                title: 'Kendali Administrator',
                desc: 'Kelola akun siswa & guru, moderasi e-book, atur kelas & mata pelajaran, ekspor laporan PDF/Excel, serta unggah logo madrasah.',
              },
              {
                icon: Award,
                title: 'Gamifikasi & Analitik',
                desc: 'Poin membaca otomatis, target baca mingguan, koleksi lencana cendekia, dan grafik perkembangan literasi madrasah.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5"
                >
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Public E-Book Catalog Preview */}
      <section
        id="katalog-publik"
        className="py-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1814]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Koleksi Bahan Ajar Digital
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Katalog E-Book Publik
              </h2>
            </div>

            {settings.publicCatalogEnabled && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari judul atau penulis..."
                    className="pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111C18] text-sm w-60"
                  />
                </div>
                <select
                  aria-label="Filter mata pelajaran"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111C18] text-sm"
                >
                  <option value="all">Semua Mata Pelajaran</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!settings.publicCatalogEnabled ? (
            <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center">
              <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Katalog Publik Dinonaktifkan oleh Administrator
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Silakan masuk menggunakan akun Siswa, Guru, atau Admin MA Mafatihul Huda Cipari untuk mengakses koleksi e-book.
              </p>
              <button
                type="button"
                onClick={onGoLogin}
                className="mt-4 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
              >
                Masuk ke Perpustakaan
              </button>
            </div>
          ) : (
            <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredBooks.slice(0, 8).map((book) => (
                <div
                  key={book.id}
                  className="group bg-[#F8FAF9] dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col"
                >
                  <BookCover
                    title={book.title}
                    author={book.author}
                    subjectName={subjectMap.get(book.subjectId) || 'Umum'}
                    coverUrl={book.coverUrl}
                    accent={book.coverAccent}
                    className="aspect-[3/4] w-full"
                  />
                  <div className="mt-3 flex-1 flex flex-col">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {subjectMap.get(book.subjectId) || 'Umum'} · {classMap.get(book.classId) || '-'}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                      {book.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {book.author}
                    </p>
                    <button
                      type="button"
                      onClick={onGoLogin}
                      className="mt-4 w-full py-2 rounded-lg text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-700 hover:text-white transition-colors"
                    >
                      Masuk untuk Membaca
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Clean Institutional Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#F8FAF9] dark:bg-[#0B1210] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <MadrasahLogo logoUrl={settings.logoUrl} size="md" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {settings.schoolName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {settings.address}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
            <p>
              Telp: {settings.phone} · Email: {settings.email}
            </p>
            <p className="mt-1">
              © {new Date().getFullYear()} {settings.schoolName}. Seluruh hak cipta dilindungi.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// 2. LOGIN, SECURE INITIAL ADMIN CLAIM, DEMO SWITCHER & FORGOT PASSWORD
// ============================================================================

interface DemoAccount {
  id: string;
  fullName: string;
  email: string;
  role: 'siswa' | 'guru';
  className?: string;
}

export function LoginPage({
  settings,
  onSuccess,
  onBackHome,
}: {
  settings: SchoolSettings;
  onSuccess: (token: string, user: SafeUser) => void;
  onBackHome: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'setup-admin' | 'forgot'>('login');
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  // Login form
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Setup Admin form
  const [adminName, setAdminName] = useState('H. Faisol Jati Waluyo, M.Pd.');
  const [adminEmail, setAdminEmail] = useState('admin@mafatihulhuda.sch.id');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');

  // Forgot password form
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    apiRequest<{ adminClaimed: boolean; adminEmail: string; demoAccounts: DemoAccount[] }>(
      '/api/auth/status'
    )
      .then((res) => {
        setAdminClaimed(res.adminClaimed);
        setAdminEmail(res.adminEmail);
        setDemoAccounts(res.demoAccounts);
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (userId: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ userId }),
      });
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk akun demo.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const fbUser = await signInWithGoogleFirebase();
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/firebase-login', {
        method: 'POST',
        body: JSON.stringify({
          uid: fbUser.uid,
          email: fbUser.email,
          fullName: fbUser.displayName,
          emailVerified: fbUser.emailVerified,
        }),
      });
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Login Google dibatalkan atau mengalami kendala.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (adminPassword.length < 8) {
      setError('Kata sandi Administrator minimal 8 karakter.');
      return;
    }
    if (adminPassword !== adminPasswordConfirm) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/setup-admin', {
        method: 'POST',
        body: JSON.stringify({
          fullName: adminName,
          email: adminEmail,
          password: adminPassword,
        }),
      });
      setAdminClaimed(true);
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktivasi admin.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; previewCode: string }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email: forgotEmail }),
        }
      );
      setInfo(res.message);
      setPreviewCode(res.previewCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses lupa password.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail, code: resetCode, newPassword }),
      });
      setInfo(res.message);
      setPreviewCode('');
      setResetCode('');
      setNewPassword('');
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengatur ulang sandi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF9] dark:bg-[#0B1210] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 islamic-lattice-subtle">
      <div className="max-w-4xl w-full mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            ← Kembali ke Halaman Utama
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            NPSN {settings.npsn} · {settings.academicYear}
          </span>
        </div>

        <div className="grid lg:grid-cols-12 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          {/* Left Institutional Identity Column */}
          <div className="lg:col-span-5 bg-emerald-900 text-white p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <MadrasahLogo logoUrl={settings.logoUrl} size="lg" />
                <div>
                  <p className="text-xs text-amber-300 font-medium">Portal Autentikasi</p>
                  <h1 className="text-lg font-bold leading-snug">{settings.schoolName}</h1>
                </div>
              </div>

              <p className="mt-5 text-sm text-emerald-100/90 leading-relaxed">
                {settings.appName} menghadirkan bahan ajar digital, pembaca PDF interaktif, kuis otomatis, dan pemantauan progres belajar untuk seluruh civitas akademika madrasah.
              </p>

              {/* Quick Demo Switcher for Testing Siswa & Guru */}
              <div className="mt-7 pt-6 border-t border-emerald-800 space-y-3">
                <p className="text-xs font-semibold text-amber-200">
                  Akun Uji Coba Cepat (Siswa & Guru)
                </p>
                <div className="space-y-2">
                  {demoAccounts
                    .filter((a) => a.id === 'usr-siswa-1' || a.id === 'usr-guru-1' || a.id === 'usr-guru-2')
                    .map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        disabled={loading}
                        onClick={() => handleDemoLogin(acc.id)}
                        className="w-full text-left px-3.5 py-2.5 rounded-lg bg-emerald-800/70 hover:bg-emerald-800 border border-emerald-700/60 transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {acc.fullName}
                          </p>
                          <p className="text-[11px] text-emerald-200 truncate">
                            {acc.role === 'guru' ? 'Guru' : `Siswa · ${acc.className}`}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0">
                          Masuk →
                        </span>
                      </button>
                    ))}
                </div>
                <p className="text-[11px] text-emerald-200/80">
                  Akun demo Siswa & Guru juga dapat login manual dengan sandi pengujian <code className="font-mono text-amber-200">madrasah2026</code>.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-emerald-800 text-[11px] text-emerald-200/80">
              {settings.address}
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 p-7 sm:p-9">
            {/* Mode Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0B1210] rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#182721] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Masuk Akun
              </button>
              {!adminClaimed && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('setup-admin');
                    setError('');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === 'setup-admin'
                      ? 'bg-white dark:bg-[#182721] text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  Aktivasi Admin Awal
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                }}
                className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'forgot'
                    ? 'bg-white dark:bg-[#182721] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Lupa Password
              </button>
            </div>

            {error && (
              <div className="mb-4 px-4 py-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}
            {info && (
              <div className="mb-4 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                {info}
              </div>
            )}

            {/* TAB 1: STANDARD LOGIN */}
            {mode === 'login' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Masuk ke Perpustakaan Digital
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Gunakan Username, Email Madrasah, NISN (Siswa), NIP (Guru), atau akun Google resmi Anda.
                  </p>
                </div>

                {!adminClaimed && (
                  <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3">
                    <p className="text-xs text-amber-900 dark:text-amber-200">
                      Akun Administrator awal belum diklaim. Tetapkan kata sandi Admin secara aman untuk masuk ke panel Administrator.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMode('setup-admin')}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 whitespace-nowrap shrink-0"
                    >
                      Aktivasi Admin
                    </button>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Username / Email / NISN / NIP
                    </label>
                    <input
                      id="login-identifier"
                      required
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="contoh: aisyah.hidayah atau 0084512901"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Kata Sandi
                    </label>
                    <input
                      id="login-password"
                      required
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi akun Anda"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors"
                  >
                    {loading ? 'Memverifikasi...' : 'Masuk Sekarang'}
                  </button>
                </form>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white dark:bg-[#111C18] px-3 text-slate-400">
                      atau masuk dengan akun Google
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  Masuk dengan Google (Firebase Auth)
                </button>
              </div>
            )}

            {/* TAB 2: ONE-TIME SECURE ADMIN SETUP / CLAIM */}
            {mode === 'setup-admin' && !adminClaimed && (
              <form onSubmit={handleClaimAdmin} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Aktivasi Akun Administrator Awal
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Demi keamanan, tidak ada kata sandi admin bawaan di dalam kode. Tetapkan kata sandi Administrator pertama Anda secara aman di sini (tersimpan terenkripsi scrypt di server).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Administrator
                  </label>
                  <input
                    required
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Administrator
                  </label>
                  <input
                    required
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Kata Sandi Baru (Min. 8 karakter)
                    </label>
                    <input
                      required
                      minLength={8}
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Buat kata sandi kuat"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Konfirmasi Kata Sandi
                    </label>
                    <input
                      required
                      minLength={8}
                      type="password"
                      value={adminPasswordConfirm}
                      onChange={(e) => setAdminPasswordConfirm(e.target.value)}
                      placeholder="Ulangi kata sandi"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {loading ? 'Mengaktifkan...' : 'Aktifkan & Masuk sebagai Administrator'}
                </button>
              </form>
            )}

            {/* TAB 3: FORGOT PASSWORD */}
            {mode === 'forgot' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-emerald-700" />
                    Pemulihan Kata Sandi
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Masukkan email akun terdaftar Anda untuk menerima kode verifikasi pengaturan ulang kata sandi.
                  </p>
                </div>

                <form onSubmit={handleRequestReset} className="space-y-3">
                  <input
                    required
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Masukkan email akun Anda"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    Kirim Kode Verifikasi
                  </button>
                </form>

                {previewCode && (
                  <form
                    onSubmit={handleConfirmReset}
                    className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      Kode Verifikasi Anda:{' '}
                      <strong className="font-mono text-base text-emerald-700 dark:text-emerald-400">
                        {previewCode}
                      </strong>
                    </p>
                    <input
                      required
                      type="text"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="Masukkan 6 digit kode verifikasi"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
                    />
                    <input
                      required
                      minLength={6}
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Kata sandi baru (minimal 6 karakter)"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      Simpan Kata Sandi Baru
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
