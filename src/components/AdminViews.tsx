import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  ActivityLog,
  AnalyticsSummary,
  ClassRoom,
  EbookCategory,
  SafeUser,
  SchoolSettings,
  Subject,
  UserRole,
} from '../types/library';
import { apiRequest, getAuthToken } from '../lib/api';
import { exportAnalyticsToExcelCsv, exportAnalyticsToPdf } from '../lib/exportReports';
import { MadrasahLogo } from './MadrasahLogo';

// ============================================================================
// 1. ADMIN ANALYTICS DASHBOARD
// ============================================================================

export function AdminDashboardView({
  analytics,
  settings,
  onNavigate,
}: {
  analytics: AnalyticsSummary;
  settings: SchoolSettings;
  onNavigate: (page: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="bg-emerald-900 text-white rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <MadrasahLogo logoUrl={settings.logoUrl} size="lg" />
          <div>
            <p className="text-xs font-medium text-amber-300">
              Pusat Kendali Administrator · {settings.schoolName}
            </p>
            <h2 className="text-2xl font-bold mt-0.5">Statistik & Tata Kelola Perpustakaan</h2>
            <p className="text-xs text-emerald-100/90 mt-1">
              NPSN {settings.npsn} · Tahun Ajaran {settings.academicYear} · {analytics.pendingEbooks} e-book menunggu moderasi
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportAnalyticsToPdf(analytics, settings)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-emerald-950 hover:bg-amber-300 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" /> Ekspor PDF
          </button>
          <button
            type="button"
            onClick={() => exportAnalyticsToExcelCsv(analytics, settings)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-800 text-white border border-emerald-700 hover:bg-emerald-700 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Ekspor Excel
          </button>
        </div>
      </div>

      {/* 4 Core KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Siswa Aktif', value: String(analytics.totalActiveStudents), sub: `${analytics.totalTeachers} guru aktif` },
          { label: 'Koleksi E-Book', value: `${analytics.totalEbooks}`, sub: `${analytics.approvedEbooks} terbit · ${analytics.pendingEbooks} moderasi` },
          { label: 'Penyelesaian Bacaan', value: `${analytics.completionRatePercent}%`, sub: `${analytics.totalBooksRead} sesi membaca` },
          { label: 'Rata-rata Nilai Kuis', value: `${analytics.averageQuizScore}`, sub: `${analytics.totalQuizAttempts} total pengerjaan` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Tren Aktivitas Membaca & Kuis per Bulan
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Pertumbuhan partisipasi literasi digital siswa selama semester berjalan.
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="pembaca"
                  name="Sesi Baca"
                  stroke="#047857"
                  fill="#047857"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="kuis"
                  name="Pengerjaan Kuis"
                  stroke="#C89738"
                  fill="#C89738"
                  fillOpacity={0.16}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Mata Pelajaran Paling Banyak Diakses
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Berdasarkan akumulasi jumlah pembacaan e-book.
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.topSubjects} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="reads" name="Jumlah Akses" fill="#047857" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Popular Books & Top Active Students */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              E-Book Paling Populer
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('admin-ebooks')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Kelola E-Book →
            </button>
          </div>
          <div className="space-y-3">
            {analytics.popularBooks.map((b, i) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 pb-2.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {i + 1}. {b.title}
                  </p>
                  <p className="text-xs text-slate-500">{b.subjectName}</p>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  {b.readCount}x
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Siswa Paling Aktif Membaca
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('admin-reports')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Laporan Lengkap →
            </button>
          </div>
          <div className="space-y-3">
            {analytics.topStudents.slice(0, 6).map((s) => (
              <div
                key={s.userId}
                className="flex items-center justify-between gap-3 pb-2.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    #{s.rank} {s.fullName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {s.className} · {s.booksCompleted} buku tuntas · Rata-rata kuis {s.avgQuizScore}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-bold text-amber-700 dark:text-amber-400 shrink-0">
                  {s.points} pt
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. ADMIN USER MANAGEMENT (SISWA, GURU, ADMIN + PERMISSIONS)
// ============================================================================

export function AdminUsersView({
  users,
  classes,
  subjects,
  onRefresh,
}: {
  users: SafeUser[];
  classes: ClassRoom[];
  subjects: Subject[];
  onRefresh: () => void;
}) {
  const [roleTab, setRoleTab] = useState<'all' | UserRole>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('siswa');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [nisn, setNisn] = useState('');
  const [nip, setNip] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Credential inspection & reset modal state (Siswa & Guru)
  const [credUser, setCredUser] = useState<SafeUser | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [passwordMode, setPasswordMode] = useState<'keep' | 'auto' | 'manual'>('auto');
  const [manualPassword, setManualPassword] = useState('');
  const [showManualPassword, setShowManualPassword] = useState(false);
  const [savingCred, setSavingCred] = useState(false);
  const [credError, setCredError] = useState('');
  const [resetResult, setResetResult] = useState<{
    fullName: string;
    role: UserRole;
    username: string;
    email: string;
    temporaryPassword: string | null;
    usernameChanged: boolean;
  } | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (roleTab !== 'all' && u.role !== roleTab) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      u.fullName,
      u.username || '',
      u.email,
      u.studentProfile?.nisn || '',
      u.teacherProfile?.nip || '',
      u.className || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const copyText = (text: string, key: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedId(key);
    setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const openCredentialModal = (u: SafeUser) => {
    setCredUser(u);
    setEditUsername(u.username || u.email.split('@')[0] || '');
    setPasswordMode('auto');
    setManualPassword('');
    setShowManualPassword(false);
    setCredError('');
    setResetResult(null);
  };

  const closeCredentialModal = () => {
    setCredUser(null);
    setCredError('');
    setResetResult(null);
  };

  const handleResetCredentials = async (
    e: React.FormEvent,
    options?: { resetUsernameToDefault?: boolean }
  ) => {
    e.preventDefault();
    if (!credUser) return;
    setCredError('');
    setSavingCred(true);

    try {
      const payload: Record<string, unknown> = {};
      if (options?.resetUsernameToDefault) {
        payload.resetUsernameToDefault = true;
      } else {
        const trimmedUsername = editUsername.trim();
        if (trimmedUsername && trimmedUsername !== (credUser.username || '')) {
          payload.username = trimmedUsername;
        }
      }

      if (!options?.resetUsernameToDefault) {
        if (passwordMode === 'auto') {
          payload.generatePassword = true;
        } else if (passwordMode === 'manual') {
          if (manualPassword.trim().length < 6) {
            setCredError('Kata sandi baru minimal 6 karakter.');
            setSavingCred(false);
            return;
          }
          payload.newPassword = manualPassword.trim();
        }
      }

      const res = await apiRequest<{
        user: SafeUser;
        username: string;
        usernameChanged: boolean;
        passwordReset: boolean;
        temporaryPassword: string | null;
      }>(`/api/admin/users/${credUser.id}/reset-credentials`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setCredUser(res.user);
      setEditUsername(res.username);
      setManualPassword('');
      setResetResult({
        fullName: res.user.fullName,
        role: res.user.role,
        username: res.username,
        email: res.user.email,
        temporaryPassword: res.temporaryPassword,
        usernameChanged: res.usernameChanged,
      });
      setFeedback(
        `Kredensial ${res.user.role === 'guru' ? 'Guru' : 'Siswa'} ${res.user.fullName} berhasil diperbarui.`
      );
      onRefresh();
    } catch (err) {
      setCredError(err instanceof Error ? err.message : 'Gagal memperbarui kredensial.');
    } finally {
      setSavingCred(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          username: username.trim() || undefined,
          email,
          password,
          role,
          classId: role === 'siswa' ? classId : undefined,
          nisn: role === 'siswa' ? nisn : undefined,
          nip: role === 'guru' ? nip : undefined,
          subjectIds: role === 'guru' ? subjects.slice(0, 2).map((s) => s.id) : undefined,
        }),
      });
      setFullName('');
      setUsername('');
      setEmail('');
      setPassword('');
      setNisn('');
      setNip('');
      setShowAdd(false);
      setFeedback('Akun pengguna baru berhasil dibuat.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun.');
    }
  };

  const handleToggleActive = async (u: SafeUser) => {
    setError('');
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status akun.');
    }
  };

  const handleToggleTeacherPerm = async (
    u: SafeUser,
    field: 'canUploadEbook' | 'canCreateQuiz' | 'canSendAnnouncement'
  ) => {
    const current = u.teacherProfile?.[field] ?? true;
    await apiRequest(`/api/admin/users/${u.id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: !current }),
    });
    onRefresh();
  };

  const handleDeleteUser = async (u: SafeUser) => {
    setError('');
    try {
      await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus akun.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Manajemen Akun Pengguna & Hak Akses
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Kelola akun Siswa, Guru, Administrator, lihat atau reset username & kata sandi, serta atur kewenangan guru.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
        >
          <UserPlus className="w-4 h-4" />
          {showAdd ? 'Tutup Form' : 'Tambah Pengguna'}
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      )}
      {error && (
        <div className="px-4 py-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreateUser}
          className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Tambah Akun Baru
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              required
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama lengkap"
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username login (opsional, otomatis dari email)"
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Alamat email"
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kata sandi (min. 6 karakter)"
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            >
              <option value="siswa">Peran: Siswa</option>
              <option value="guru">Peran: Guru</option>
              <option value="admin">Peran: Administrator</option>
            </select>
            {role === 'siswa' && (
              <>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="NISN (opsional)"
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
                />
              </>
            )}
            {role === 'guru' && (
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="NIP Guru (opsional)"
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
              />
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white"
            >
              Simpan Akun
            </button>
          </div>
        </form>
      )}

      {/* Segmented Role Filter + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111C18] rounded-lg w-fit">
          {(
            [
              { id: 'all', label: `Semua (${users.length})` },
              { id: 'siswa', label: `Siswa (${users.filter((u) => u.role === 'siswa').length})` },
              { id: 'guru', label: `Guru (${users.filter((u) => u.role === 'guru').length})` },
              { id: 'admin', label: `Admin (${users.filter((u) => u.role === 'admin').length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                roleTab === tab.id
                  ? 'bg-white dark:bg-[#1A2B24] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Cari pengguna berdasarkan nama, username, email, atau NISN/NIP"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, username, NISN/NIP..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111C18] text-xs text-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#0D1713] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Nama & Email</th>
                <th className="py-3 px-4 font-semibold">Username & Identitas</th>
                <th className="py-3 px-4 font-semibold">Kewenangan / Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((u) => {
                const displayUsername = u.username || u.email.split('@')[0] || '-';
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                          @{displayUsername}
                        </span>
                        <button
                          type="button"
                          title="Salin username"
                          aria-label={`Salin username ${u.fullName}`}
                          onClick={() => copyText(displayUsername, `u-${u.id}`)}
                          className="p-1 rounded text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300"
                        >
                          {copiedId === `u-${u.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="mt-0.5">
                        <span className="font-semibold text-slate-900 dark:text-white capitalize">
                          {u.role}
                        </span>{' '}
                        ·{' '}
                        {u.role === 'siswa'
                          ? `${u.className || '-'} · NISN ${u.studentProfile?.nisn || '-'}`
                          : u.role === 'guru'
                          ? `NIP ${u.teacherProfile?.nip || '-'}`
                          : 'Akses Penuh'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold ${
                            u.isActive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {u.isActive ? '✓ Aktif' : 'Nonaktif'}
                        </span>
                        {u.passwordUpdatedAt && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            · Sandi direset {new Date(u.passwordUpdatedAt).toLocaleDateString('id-ID')}
                          </span>
                        )}
                        {u.role === 'guru' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleTeacherPerm(u, 'canUploadEbook')}
                              className={`px-2 py-0.5 rounded border text-[11px] ${
                                u.teacherProfile?.canUploadEbook
                                  ? 'border-emerald-300 text-emerald-700 dark:text-emerald-300'
                                  : 'border-slate-300 text-slate-400'
                              }`}
                            >
                              Upload: {u.teacherProfile?.canUploadEbook ? 'Ya' : 'Tidak'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleTeacherPerm(u, 'canCreateQuiz')}
                              className={`px-2 py-0.5 rounded border text-[11px] ${
                                u.teacherProfile?.canCreateQuiz
                                  ? 'border-emerald-300 text-emerald-700 dark:text-emerald-300'
                                  : 'border-slate-300 text-slate-400'
                              }`}
                            >
                              Kuis: {u.teacherProfile?.canCreateQuiz ? 'Ya' : 'Tidak'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {(u.role === 'siswa' || u.role === 'guru') && (
                          <button
                            type="button"
                            onClick={() => openCredentialModal(u)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-700 hover:text-white transition-colors whitespace-nowrap"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Kredensial
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={u.isActive ? `Nonaktifkan ${u.fullName}` : `Aktifkan ${u.fullName}`}
                          onClick={() => handleToggleActive(u)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-amber-600"
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            aria-label={`Hapus akun ${u.fullName}`}
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-xs text-slate-500">
                    Tidak ada akun pengguna yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Credential View & Reset Modal (Siswa & Guru) */}
      {credUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cred-modal-title"
        >
          <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Kredensial Akun {credUser.role === 'guru' ? 'Guru' : 'Siswa'}
                </p>
                <h3 id="cred-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                  {credUser.fullName}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup modal kredensial"
                onClick={closeCredentialModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
              {/* Current Login Identity Summary */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#0D1713] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Username Login</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                      {credUser.username || credUser.email.split('@')[0]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          credUser.username || credUser.email.split('@')[0],
                          'modal-username'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
                    >
                      {copiedId === 'modal-username' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Salin
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Email Terdaftar</span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">{credUser.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">
                    {credUser.role === 'guru' ? 'NIP Guru' : 'NISN / Kelas'}
                  </span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">
                    {credUser.role === 'guru'
                      ? credUser.teacherProfile?.nip || '-'
                      : `${credUser.studentProfile?.nisn || '-'} (${credUser.className || '-'})`}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  Kata sandi lama disimpan terenkripsi aman di server sehingga tidak dapat ditampilkan. Gunakan formulir di bawah untuk mereset kata sandi atau mengganti username akun ini.
                </div>
              </div>

              {credError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {credError}
                </div>
              )}

              {/* One-Time Newly Reset Credentials Output */}
              {resetResult && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      Kredensial Berhasil Diperbarui
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const summary = resetResult.temporaryPassword
                          ? `Akun ${resetResult.role === 'guru' ? 'Guru' : 'Siswa'} MA Mafatihul Huda Cipari\nNama: ${resetResult.fullName}\nUsername: ${resetResult.username}\nPassword Baru: ${resetResult.temporaryPassword}`
                          : `Akun ${resetResult.role === 'guru' ? 'Guru' : 'Siswa'} MA Mafatihul Huda Cipari\nNama: ${resetResult.fullName}\nUsername Baru: ${resetResult.username}`;
                        copyText(summary, 'modal-reset-summary');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      {copiedId === 'modal-reset-summary' ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Kredensial Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Salin Kredensial
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-white dark:bg-[#111C18] rounded-lg p-2.5 border border-emerald-200/80 dark:border-emerald-800/70">
                      <p className="text-[11px] text-slate-500">Username</p>
                      <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                        {resetResult.username}
                      </p>
                    </div>
                    {resetResult.temporaryPassword && (
                      <div className="bg-white dark:bg-[#111C18] rounded-lg p-2.5 border border-emerald-200/80 dark:border-emerald-800/70">
                        <p className="text-[11px] text-slate-500">Password Baru (Tampil Sekali)</p>
                        <p className="font-mono font-bold text-emerald-700 dark:text-emerald-300 mt-0.5 select-all">
                          {resetResult.temporaryPassword}
                        </p>
                      </div>
                    )}
                  </div>
                  {resetResult.temporaryPassword && (
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                      Segera salin dan serahkan kata sandi ini kepada {resetResult.role === 'guru' ? 'guru' : 'siswa'} terkait. Setelah jendela ini ditutup, kata sandi tidak ditampilkan lagi.
                    </p>
                  )}
                </div>
              )}

              {/* Edit Username & Reset Password Form */}
              <form onSubmit={handleResetCredentials} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="cred-edit-username"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Username Akun
                    </label>
                    <button
                      type="button"
                      disabled={savingCred}
                      onClick={(e) => void handleResetCredentials(e, { resetUsernameToDefault: true })}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline disabled:opacity-50"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Reset Username ke Default
                    </button>
                  </div>
                  <input
                    id="cred-edit-username"
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    placeholder="contoh: aisyah.hidayah"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Hanya huruf kecil, angka, titik (.), garis bawah (_), atau tanda hubung (-).
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Opsi Reset Kata Sandi
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-[#0B1210] rounded-lg text-xs">
                    {(
                      [
                        { id: 'auto', label: 'Acak Otomatis' },
                        { id: 'manual', label: 'Atur Manual' },
                        { id: 'keep', label: 'Jangan Ubah' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPasswordMode(opt.id);
                          setCredError('');
                        }}
                        className={`py-1.5 px-2 rounded-md font-semibold transition-colors ${
                          passwordMode === opt.id
                            ? 'bg-white dark:bg-[#1A2B24] text-emerald-800 dark:text-emerald-300 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {passwordMode === 'auto' && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                      Sistem akan membuat kata sandi acak sementara yang aman (format <span className="font-mono">MH-XXXXXXXX</span>) dan menampilkannya sekali untuk Anda salin.
                    </p>
                  )}

                  {passwordMode === 'manual' && (
                    <div className="mt-2.5 relative">
                      <input
                        type={showManualPassword ? 'text' : 'password'}
                        aria-label="Kata sandi baru manual"
                        value={manualPassword}
                        onChange={(e) => setManualPassword(e.target.value)}
                        minLength={6}
                        placeholder="Masukkan kata sandi baru (min. 6 karakter)"
                        className="w-full pl-3.5 pr-10 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
                      />
                      <button
                        type="button"
                        aria-label={showManualPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                        onClick={() => setShowManualPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showManualPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={closeCredentialModal}
                    className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={savingCred}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    {savingCred
                      ? 'Menyimpan...'
                      : passwordMode === 'keep'
                      ? 'Simpan Username'
                      : 'Terapkan & Reset Sandi'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. ADMIN ACADEMIC DATA: CLASSES, SUBJECTS & CATEGORIES
// ============================================================================

export function AdminAcademicView({
  classes,
  subjects,
  categories,
  onRefresh,
}: {
  classes: ClassRoom[];
  subjects: Subject[];
  categories: EbookCategory[];
  onRefresh: () => void;
}) {
  const [clsName, setClsName] = useState('');
  const [clsGrade, setClsGrade] = useState<'X' | 'XI' | 'XII'>('X');
  const [clsMajor, setClsMajor] = useState<'IPA' | 'IPS' | 'Keagamaan'>('IPA');

  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subGroup, setSubGroup] = useState<Subject['group']>('PAI & Bahasa Arab');

  const [catName, setCatName] = useState('');

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/classes', {
      method: 'POST',
      body: JSON.stringify({ name: clsName, gradeLevel: clsGrade, major: clsMajor }),
    });
    setClsName('');
    onRefresh();
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/subjects', {
      method: 'POST',
      body: JSON.stringify({ code: subCode || 'MPL', name: subName, group: subGroup }),
    });
    setSubCode('');
    setSubName('');
    onRefresh();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name: catName }),
    });
    setCatName('');
    onRefresh();
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Classes */}
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Manajemen Kelas ({classes.length})
        </h3>
        <form onSubmit={handleAddClass} className="space-y-2.5">
          <input
            required
            type="text"
            value={clsName}
            onChange={(e) => setClsName(e.target.value)}
            placeholder="Contoh: XII Agama"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={clsGrade}
              onChange={(e) => setClsGrade(e.target.value as 'X' | 'XI' | 'XII')}
              className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
            >
              <option value="X">Tingkat X</option>
              <option value="XI">Tingkat XI</option>
              <option value="XII">Tingkat XII</option>
            </select>
            <select
              value={clsMajor}
              onChange={(e) => setClsMajor(e.target.value as 'IPA' | 'IPS' | 'Keagamaan')}
              className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
            >
              <option value="IPA">IPA</option>
              <option value="IPS">IPS</option>
              <option value="Keagamaan">Keagamaan</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kelas
          </button>
        </form>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {classes.map((c) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{c.name}</p>
                <p className="text-slate-500">
                  {c.major} · {c.academicYear}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Hapus kelas ${c.name}`}
                onClick={async () => {
                  await apiRequest(`/api/admin/classes/${c.id}`, { method: 'DELETE' });
                  onRefresh();
                }}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Subjects */}
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Mata Pelajaran ({subjects.length})
        </h3>
        <form onSubmit={handleAddSubject} className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              placeholder="Kode"
              className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs font-mono"
            />
            <input
              required
              type="text"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Nama Mapel"
              className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
            />
          </div>
          <select
            value={subGroup}
            onChange={(e) => setSubGroup(e.target.value as Subject['group'])}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
          >
            <option value="PAI & Bahasa Arab">PAI & Bahasa Arab</option>
            <option value="MIPA">MIPA</option>
            <option value="IPS & Humaniora">IPS & Humaniora</option>
            <option value="Bahasa & Literasi">Bahasa & Literasi</option>
          </select>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Mapel
          </button>
        </form>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
          {subjects.map((s) => (
            <div key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white truncate">{s.name}</p>
                <p className="text-slate-500">
                  {s.code} · {s.group}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Hapus mapel ${s.name}`}
                onClick={async () => {
                  await apiRequest(`/api/admin/subjects/${s.id}`, { method: 'DELETE' });
                  onRefresh();
                }}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Kategori E-Book ({categories.length})
        </h3>
        <form onSubmit={handleAddCategory} className="space-y-2.5">
          <input
            required
            type="text"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Nama kategori e-book baru"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kategori
          </button>
        </form>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {categories.map((cat) => (
            <div key={cat.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <p className="font-semibold text-slate-900 dark:text-white">{cat.name}</p>
              <button
                type="button"
                aria-label={`Hapus kategori ${cat.name}`}
                onClick={async () => {
                  await apiRequest(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
                  onRefresh();
                }}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. ADMIN REPORTS, ANALYTICS EXPORT & ACTIVITY LOGS
// ============================================================================

export function AdminReportsView({
  analytics,
  settings,
  logs,
}: {
  analytics: AnalyticsSummary;
  settings: SchoolSettings;
  logs: ActivityLog[];
}) {
  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Laporan Analitik & Audit Aktivitas Sistem
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Unduh rekap statistik literasi, buku terpopuler, dan nilai kuis siswa dalam format PDF atau Excel (CSV).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportAnalyticsToPdf(analytics, settings)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
          >
            <FileText className="w-4 h-4" /> Ekspor Laporan PDF
          </button>
          <button
            type="button"
            onClick={() => exportAnalyticsToExcelCsv(analytics, settings)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-emerald-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
          >
            <FileSpreadsheet className="w-4 h-4" /> Ekspor ke Excel (.csv)
          </button>
        </div>
      </div>

      {/* Activity Logs Table */}
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Log Aktivitas Penting Pengguna ({logs.length} Catatan Terbaru)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1713] border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Waktu</th>
                <th className="py-3 px-4 font-semibold">Pengguna</th>
                <th className="py-3 px-4 font-semibold">Peran</th>
                <th className="py-3 px-4 font-semibold">Aksi</th>
                <th className="py-3 px-4 font-semibold">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {logs.slice(0, 30).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                    {log.userName}
                  </td>
                  <td className="py-2.5 px-4 capitalize text-slate-600 dark:text-slate-400">
                    {log.userRole}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-emerald-700 dark:text-emerald-400">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. ADMIN MADRASAH SETTINGS, LOGO UPLOAD & SYSTEM BACKUP
// ============================================================================

export function AdminSettingsView({
  settings,
  onSettingsUpdated,
}: {
  settings: SchoolSettings;
  onSettingsUpdated: (s: SchoolSettings) => void;
}) {
  const [form, setForm] = useState<SchoolSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setError('');
    try {
      const res = await apiRequest<{ settings: SchoolSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onSettingsUpdated(res.settings);
      setFeedback('Identitas dan pengaturan MA Mafatihul Huda Cipari berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFeedback('');
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const res = await apiRequest<{ settings: SchoolSettings }>('/api/admin/settings/logo', {
        method: 'POST',
        body: fd,
      });
      setForm(res.settings);
      onSettingsUpdated(res.settings);
      setFeedback('Logo madrasah berhasil diperbarui di seluruh tampilan aplikasi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah logo.');
    }
  };

  const handleDownloadBackup = async () => {
    const token = getAuthToken();
    const res = await fetch('/api/admin/backup', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-mafatihul-huda-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8">
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Identitas & Profil Madrasah
          </h2>
          {feedback && (
            <div className="px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
              {feedback}
            </div>
          )}
          {error && (
            <div className="px-4 py-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Madrasah
              </label>
              <input
                type="text"
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Aplikasi
              </label>
              <input
                type="text"
                value={form.appName}
                onChange={(e) => setForm({ ...form, appName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                NPSN
              </label>
              <input
                type="text"
                value={form.npsn}
                onChange={(e) => setForm({ ...form, npsn: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tahun Ajaran Aktif
              </label>
              <input
                type="text"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Kepala Madrasah
              </label>
              <input
                type="text"
                value={form.principalName}
                onChange={(e) => setForm({ ...form, principalName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Telepon Madrasah
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alamat Lengkap
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.publicCatalogEnabled}
              onChange={(e) => setForm({ ...form, publicCatalogEnabled: e.target.checked })}
              className="w-4 h-4 accent-emerald-700"
            />
            <span>Aktifkan Katalog E-Book Publik pada Halaman Utama (Landing Page)</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-4 space-y-6">
        {/* Upload Logo Card */}
        <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Logo Resmi Madrasah
          </h3>
          <div className="flex items-center gap-4">
            <MadrasahLogo logoUrl={form.logoUrl} size="lg" />
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Logo tampil di halaman login, sidebar navigasi, dashboard, dan cetakan laporan.
            </div>
          </div>
          <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-emerald-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer">
            <Upload className="w-4 h-4" />
            Unggah Logo Baru (PNG/JPG)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUploadLogo}
              className="hidden"
            />
          </label>
        </div>

        {/* Backup System Card */}
        <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Cadangan Data (Backup Sistem)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Unduh salinan lengkap data kelas, mata pelajaran, e-book, bank soal kuis, dan riwayat pembelajaran dalam format JSON terstruktur (tanpa menyertakan hash sandi).
          </p>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-emerald-700 text-white hover:opacity-90"
          >
            <Download className="w-4 h-4" />
            Unduh Backup Database (.json)
          </button>
        </div>
      </div>
    </div>
  );
}
