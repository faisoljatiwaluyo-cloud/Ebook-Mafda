import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  CheckCircle2,
  Edit3,
  FileUp,
  Megaphone,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  AnalyticsSummary,
  Announcement,
  ClassRoom,
  Ebook,
  EbookCategory,
  SafeUser,
  Subject,
} from '../types/library';
import { apiRequest } from '../lib/api';
import { canManageEbook } from '../utils/libraryLogic';

export interface StudentMonitorRow {
  userId: string;
  fullName: string;
  email: string;
  nisn: string;
  classId: string;
  className: string;
  isActive: boolean;
  booksStarted: number;
  booksCompleted: number;
  pagesRead: number;
  quizzesTaken: number;
  avgQuizScore: number;
  points: number;
  lastActiveAt: string;
}

// ============================================================================
// 1. TEACHER DASHBOARD
// ============================================================================

export function TeacherDashboardView({
  user,
  analytics,
  ebooks,
  quizCount,
  onNavigate,
}: {
  user: SafeUser;
  analytics: AnalyticsSummary;
  ebooks: Ebook[];
  quizCount: number;
  onNavigate: (page: string) => void;
}) {
  const myBooks = ebooks.filter((b) => b.uploadedBy === user.id);

  return (
    <div className="space-y-6">
      <div className="bg-emerald-900 text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-300">
            Ruang Kerja Pendidik · NIP {user.teacherProfile?.nip || '-'}
          </p>
          <h2 className="mt-1 text-2xl font-bold">Assalamu'alaikum, {user.fullName}</h2>
          <p className="mt-1.5 text-sm text-emerald-100/90">
            Kelola bahan ajar e-book, susun kuis interaktif, dan pantau aktivitas membaca peserta didik MA Mafatihul Huda Cipari.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('teacher-upload')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-400 text-emerald-950 hover:bg-amber-300 whitespace-nowrap shrink-0"
        >
          <FileUp className="w-4 h-4" />
          Upload E-Book Baru
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Siswa Aktif', value: `${analytics.totalActiveStudents}`, sub: 'Terdaftar di sistem' },
          { label: 'E-Book Unggahan Saya', value: `${myBooks.length}`, sub: `Dari ${analytics.totalEbooks} total koleksi` },
          { label: 'Paket Kuis Interaktif', value: `${quizCount}`, sub: `Rata-rata nilai ${analytics.averageQuizScore}` },
          { label: 'Sesi Membaca Siswa', value: `${analytics.totalBooksRead}`, sub: `${analytics.completionRatePercent}% rata-rata selesai` },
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

      {/* Weekly Student Reading Activity Chart */}
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
          Aktivitas Membaca & Kuis Siswa (7 Hari Terakhir)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Perbandingan jumlah pembaca aktif dan pengerjaan kuis harian.
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.weeklyActivity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="pembaca" name="Sesi Membaca" fill="#047857" radius={[4, 4, 0, 0]} />
              <Bar dataKey="kuis" name="Kuis Dikerjakan" fill="#C89738" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. UPLOAD & MANAGE E-BOOKS VIEW (SHARED BY GURU & ADMIN)
// ============================================================================

export function ManageEbooksView({
  user,
  ebooks,
  subjects,
  classes,
  categories,
  initialShowUpload = false,
  onOpenReader,
  onRefresh,
}: {
  user: SafeUser;
  ebooks: Ebook[];
  subjects: Subject[];
  classes: ClassRoom[];
  categories: EbookCategory[];
  initialShowUpload?: boolean;
  onOpenReader: (ebookId: string) => void;
  onRefresh: () => void;
}) {
  const [showUpload, setShowUpload] = useState(initialShowUpload);
  const [editingBook, setEditingBook] = useState<Ebook | null>(null);
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Upload form state
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState(user.fullName);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [publishYear, setPublishYear] = useState(new Date().getFullYear());
  const [description, setDescription] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  const filteredBooks = ebooks.filter((b) => {
    const matchSub = filterSubject === 'all' || b.subjectId === filterSubject;
    const matchSt = filterStatus === 'all' || b.status === filterStatus;
    return matchSub && matchSt;
  });

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!pdfFile) {
      setError('Pilih file PDF e-book terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('author', author);
      fd.append('subjectId', subjectId || subjects[0]?.id || '');
      fd.append('categoryId', categoryId || categories[0]?.id || '');
      fd.append('classId', classId || classes[0]?.id || '');
      fd.append('semester', semester);
      fd.append('publishYear', String(publishYear));
      fd.append('description', description);
      fd.append('pdfFile', pdfFile);
      if (coverFile) fd.append('coverFile', coverFile);

      await apiRequest('/api/ebooks', {
        method: 'POST',
        body: fd,
      });

      setTitle('');
      setDescription('');
      setPdfFile(null);
      setCoverFile(null);
      setShowUpload(false);
      setFeedback(
        user.role === 'admin'
          ? 'E-Book PDF berhasil diunggah dan langsung diterbitkan ke katalog.'
          : 'E-Book PDF berhasil diunggah dan menunggu moderasi Administrator.'
      );
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah e-book.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    setError('');
    try {
      await apiRequest(`/api/ebooks/${editingBook.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editingBook.title,
          author: editingBook.author,
          subjectId: editingBook.subjectId,
          classId: editingBook.classId,
          semester: editingBook.semester,
          publishYear: editingBook.publishYear,
          description: editingBook.description,
        }),
      });
      setEditingBook(null);
      setFeedback('Informasi e-book berhasil diperbarui.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui e-book.');
    }
  };

  const handleModerate = async (id: string, status: 'approved' | 'rejected') => {
    await apiRequest(`/api/ebooks/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setFeedback(
      status === 'approved'
        ? 'E-Book disetujui dan kini dapat diakses siswa.'
        : 'E-Book ditandai ditolak untuk perbaikan guru.'
    );
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/ebooks/${id}`, { method: 'DELETE' });
      setFeedback('E-Book berhasil dihapus.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus e-book.');
    }
  };

  const canUpload = user.role === 'admin' || user.teacherProfile?.canUploadEbook !== false;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {user.role === 'admin' ? 'Manajemen & Moderasi E-Book' : 'Kelola & Upload E-Book'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Unggah bahan ajar PDF, kelompokkan berdasarkan mata pelajaran dan kelas, serta kelola publikasi.
          </p>
        </div>
        {canUpload && (
          <button
            type="button"
            onClick={() => setShowUpload((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
          >
            <FileUp className="w-4 h-4" />
            {showUpload ? 'Tutup Formulir' : 'Upload Buku PDF'}
          </button>
        )}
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

      {/* Upload Form */}
      {showUpload && (
        <form
          onSubmit={handleUpload}
          className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Formulir Unggah E-Book Baru
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Judul Buku
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Modul Tajwid & Tahsin Al-Qur'an Kelas X"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Penulis
              </label>
              <input
                required
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mata Pelajaran
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Kelas
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tahun Terbit
              </label>
              <input
                type="number"
                min={2000}
                max={2035}
                value={publishYear}
                onChange={(e) => setPublishYear(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                File PDF (Maks. 25 MB)
              </label>
              <input
                required
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Cover Buku (Opsional PNG/JPG)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Deskripsi Buku
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ringkasan kompetensi dasar dan materi yang dibahas dalam e-book..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="px-4 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {submitting ? 'Mengunggah PDF...' : 'Simpan & Unggah Buku'}
            </button>
          </div>
        </form>
      )}

      {/* Edit Modal / Inline Card */}
      {editingBook && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-white dark:bg-[#111C18] border border-emerald-500 rounded-xl p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Edit Informasi E-Book
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              type="text"
              value={editingBook.title}
              onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
            <input
              required
              type="text"
              value={editingBook.author}
              onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
            <textarea
              rows={2}
              value={editingBook.description}
              onChange={(e) => setEditingBook({ ...editingBook, description: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingBook(null)}
              className="px-3.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar + Table */}
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter mapel daftar buku"
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
            >
              <option value="all">Semua Mapel</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status moderasi"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
            >
              <option value="all">Semua Status</option>
              <option value="approved">Disetujui</option>
              <option value="pending">Menunggu Moderasi</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredBooks.length} buku
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#0D1713] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Judul & Penulis</th>
                <th className="py-3 px-4 font-semibold">Mapel / Kelas</th>
                <th className="py-3 px-4 font-semibold text-right">Dibaca</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredBooks.map((b) => {
                const editable = canManageEbook(user, b, user.teacherProfile);
                return (
                  <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{b.title}</p>
                      <p className="text-xs text-slate-500">
                        {b.author} · {b.publishYear} · Sem. {b.semester}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {subjectMap.get(b.subjectId) || '-'} · {classMap.get(b.classId) || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                      {b.readCount}x
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {b.status === 'approved' ? (
                        <span className="text-emerald-700 dark:text-emerald-400">✓ Disetujui</span>
                      ) : b.status === 'pending' ? (
                        <span className="text-amber-700 dark:text-amber-400">Menunggu Moderasi</span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">Ditolak</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          aria-label={`Baca PDF ${b.title}`}
                          onClick={() => onOpenReader(b.id)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>
                        {user.role === 'admin' && b.status !== 'approved' && (
                          <button
                            type="button"
                            aria-label={`Setujui ${b.title}`}
                            onClick={() => handleModerate(b.id, 'approved')}
                            className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {user.role === 'admin' && b.status === 'pending' && (
                          <button
                            type="button"
                            aria-label={`Tolak ${b.title}`}
                            onClick={() => handleModerate(b.id, 'rejected')}
                            className="p-1.5 rounded-md text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                        {editable && (
                          <>
                            <button
                              type="button"
                              aria-label={`Edit ${b.title}`}
                              onClick={() => setEditingBook(b)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${b.title}`}
                              onClick={() => handleDelete(b.id)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. STUDENT MONITORING VIEW (GURU)
// ============================================================================

export function StudentMonitoringView({
  rows,
  classes,
}: {
  rows: StudentMonitorRow[];
  classes: ClassRoom[];
}) {
  const [classFilter, setClassFilter] = useState('all');
  const filtered = rows.filter((r) => classFilter === 'all' || r.classId === classFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Monitoring Perkembangan Belajar Siswa
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Pantau jumlah halaman yang dibaca, buku selesai, dan rata-rata capaian kuis tiap siswa.
          </p>
        </div>
        <select
          aria-label="Filter kelas siswa"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111C18] text-sm"
        >
          <option value="all">Semua Kelas</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Kelas {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#0D1713] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Nama Siswa / NISN</th>
                <th className="py-3 px-4 font-semibold">Kelas</th>
                <th className="py-3 px-4 font-semibold text-right">Halaman Dibaca</th>
                <th className="py-3 px-4 font-semibold text-right">Buku Tuntas</th>
                <th className="py-3 px-4 font-semibold text-right">Kuis Diikuti</th>
                <th className="py-3 px-4 font-semibold text-right">Rata-rata Nilai</th>
                <th className="py-3 px-4 font-semibold text-right">Poin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((s) => (
                <tr key={s.userId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900 dark:text-white">{s.fullName}</p>
                    <p className="text-xs font-mono text-slate-500">{s.nisn}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                    {s.className}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{s.pagesRead}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{s.booksCompleted}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{s.quizzesTaken}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    {s.avgQuizScore}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                    {s.points}
                  </td>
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
// 4. ANNOUNCEMENTS MANAGEMENT (GURU & ADMIN)
// ============================================================================

export function AnnouncementsManageView({
  user,
  announcements,
  classes,
  onRefresh,
}: {
  user: SafeUser;
  announcements: Announcement[];
  classes: ClassRoom[];
  onRefresh: () => void;
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetClassId, setTargetClassId] = useState('all');
  const [priority, setPriority] = useState<'normal' | 'penting'>('normal');
  const [feedback, setFeedback] = useState('');

  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    await apiRequest('/api/announcements', {
      method: 'POST',
      body: JSON.stringify({ title, content, targetClassId, priority }),
    });
    setTitle('');
    setContent('');
    setFeedback('Pengumuman berhasil dikirimkan kepada siswa.');
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/announcements/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-emerald-700" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Kirim Pengumuman Baru
            </h3>
          </div>
          {feedback && (
            <div className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-xs text-emerald-800 dark:text-emerald-200">
              {feedback}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Judul Pengumuman
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Jadwal Kuis Tengah Semester Fikih"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sasaran Kelas
              </label>
              <select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
              >
                <option value="all">Semua Kelas</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Prioritas
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'normal' | 'penting')}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
              >
                <option value="normal">Normal</option>
                <option value="penting">Penting</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Isi Pengumuman
            </label>
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tuliskan pesan informasi atau instruksi belajar..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
          >
            <Send className="w-4 h-4" />
            Terbitkan Pengumuman
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-3">
        {announcements.map((ann) => {
          const canDel = user.role === 'admin' || ann.authorId === user.id;
          return (
            <div
              key={ann.id}
              className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {ann.priority === 'penting' ? 'Penting' : 'Informasi'} · Sasaran:{' '}
                    {ann.targetClassId === 'all' ? 'Semua Kelas' : `Kelas ${classMap.get(ann.targetClassId) || '-'}`}
                  </p>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    {ann.title}
                  </h4>
                </div>
                {canDel && (
                  <button
                    type="button"
                    aria-label={`Hapus pengumuman ${ann.title}`}
                    onClick={() => handleDelete(ann.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {ann.content}
              </p>
              <p className="mt-3 text-xs text-slate-400">
                Dikirim oleh {ann.authorName} · {new Date(ann.createdAt).toLocaleString('id-ID')}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
