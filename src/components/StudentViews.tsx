import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Heart,
  Megaphone,
  NotebookPen,
  Search,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import type {
  Achievement,
  Announcement,
  Bookmark,
  ClassRoom,
  Ebook,
  EbookCategory,
  Favorite,
  LeaderboardEntry,
  Quiz,
  QuizAttempt,
  ReadingNote,
  ReadingProgress,
  SafeUser,
  Subject,
} from '../types/library';
import type { EnrichedAttempt, EnrichedQuiz } from './QuizViews';
import { BookCover } from './BookCover';
import { apiRequest } from '../lib/api';

export interface StudentDashboardData {
  points: number;
  weeklyTargetPages: number;
  totalPagesRead: number;
  booksCompleted: number;
  progress: ReadingProgress[];
  favorites: Favorite[];
  bookmarks: Bookmark[];
  notes: ReadingNote[];
  attempts: QuizAttempt[];
  achievements: Achievement[];
  leaderboard: LeaderboardEntry[];
  announcements: Announcement[];
}

// ============================================================================
// 1. STUDENT DASHBOARD
// ============================================================================

export function StudentDashboardView({
  user,
  dashboard,
  ebooks,
  subjects,
  quizzes,
  onOpenBook,
  onReadBook,
  onOpenQuiz,
  onNavigate,
}: {
  user: SafeUser;
  dashboard: StudentDashboardData;
  ebooks: Ebook[];
  subjects: Subject[];
  quizzes: EnrichedQuiz[];
  onOpenBook: (id: string) => void;
  onReadBook: (id: string) => void;
  onOpenQuiz: (id: string) => void;
  onNavigate: (page: string) => void;
}) {
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const ebookMap = new Map(ebooks.map((b) => [b.id, b]));
  const lastProgress = dashboard.progress[0] || null;
  const lastBook = lastProgress ? ebookMap.get(lastProgress.ebookId) : null;

  const targetPct = Math.min(
    100,
    Math.round((dashboard.totalPagesRead / Math.max(1, dashboard.weeklyTargetPages)) * 100)
  );
  const unlockedBadges = dashboard.achievements.filter((a) => a.unlocked).length;
  const myRank = dashboard.leaderboard.find((l) => l.userId === user.id)?.rank ?? '-';

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="bg-emerald-900 text-white rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-amber-300">
            Assalamu'alaikum · Kelas {user.className || '-'} · NISN {user.studentProfile?.nisn || '-'}
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight">
            Selamat Belajar, {user.fullName}
          </h2>
          <p className="mt-2 text-sm text-emerald-100/90 max-w-xl">
            Lanjutkan membaca bahan ajar digital MA Mafatihul Huda Cipari, kumpulkan poin literasi, dan selesaikan kuis interaktif pekan ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {lastBook ? (
            <button
              type="button"
              onClick={() => onReadBook(lastBook.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-400 text-emerald-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Lanjutkan Bacaan Terakhir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-400 text-emerald-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Jelajahi Katalog E-Book
            </button>
          )}
        </div>
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Poin Membaca', value: String(dashboard.points), sub: `Peringkat #${myRank} Madrasah` },
          { label: 'Buku Tuntas', value: `${dashboard.booksCompleted} Judul`, sub: `${dashboard.totalPagesRead} halaman dibaca` },
          { label: 'Kuis Diselesaikan', value: `${dashboard.attempts.length} Kuis`, sub: `${unlockedBadges}/${dashboard.achievements.length} lencana aktif` },
          { label: 'Target Mingguan', value: `${targetPct}%`, sub: `${dashboard.totalPagesRead}/${dashboard.weeklyTargetPages} halaman` },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Continue Reading + Weekly Target + Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="min-w-0 lg:col-span-7 space-y-6">
          {/* Continue Reading Card */}
          <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Lanjutkan Membaca
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
              >
                Lihat Riwayat →
              </button>
            </div>

            {lastBook && lastProgress ? (
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <BookCover
                  title={lastBook.title}
                  author={lastBook.author}
                  subjectName={subjectMap.get(lastBook.subjectId) || 'Umum'}
                  coverUrl={lastBook.coverUrl}
                  accent={lastBook.coverAccent}
                  compact
                  className="w-24 aspect-[3/4] shrink-0"
                />
                <div className="flex-1 min-w-0 w-full">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    {subjectMap.get(lastBook.subjectId) || 'Umum'} · Semester {lastBook.semester}
                  </p>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 break-words">
                    {lastBook.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Terakhir dibaca di halaman{' '}
                    <span className="font-mono tabular-nums font-semibold">
                      {lastProgress.currentPage} / {lastProgress.totalPages}
                    </span>
                  </p>
                  <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{ width: `${lastProgress.percentage}%` }}
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onReadBook(lastBook.id)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      Buka PDF Viewer ({lastProgress.percentage}%)
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBook(lastBook.id)}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    >
                      Detail Buku
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Belum ada aktivitas membaca. Pilih buku pertama Anda di Katalog E-Book.
              </p>
            )}
          </div>

          {/* Active Quizzes */}
          <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Kuis Interaktif Tersedia
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('student-quizzes')}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
              >
                Semua Kuis →
              </button>
            </div>
            <div className="space-y-3">
              {quizzes.slice(0, 3).map((q) => (
                <div
                  key={q.id}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {q.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {q.subjectName} · <span className="font-mono tabular-nums">{q.questionCount} soal</span> ·{' '}
                      <span className="font-mono tabular-nums">{q.timeLimitMinutes} menit</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenQuiz(q.id)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                  >
                    Kerjakan
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Announcements & Weekly Challenge */}
        <div className="min-w-0 lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Target Membaca Mingguan
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Baca minimal <strong className="font-mono">{dashboard.weeklyTargetPages} halaman</strong> pekan ini untuk membuka lencana Istiqamah Mingguan.
            </p>
            <div className="mt-3 h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all"
                style={{ width: `${targetPct}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span>{dashboard.totalPagesRead} halaman tercapai</span>
              <span>{targetPct}%</span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Megaphone className="w-4 h-4 text-amber-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Pengumuman Madrasah & Guru
              </h3>
            </div>
            <div className="space-y-3">
              {dashboard.announcements.slice(0, 4).map((ann) => (
                <div
                  key={ann.id}
                  className="pb-3 border-b last:border-b-0 last:pb-0 border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {ann.priority === 'penting' ? 'Pengumuman Penting' : 'Informasi Pembelajaran'}
                    </p>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {new Date(ann.createdAt).toLocaleDateString('id-ID')}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
                    {ann.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {ann.content}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Oleh: {ann.authorName}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recommended E-Books */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Rekomendasi Bahan Ajar untuk Anda
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            Buka Katalog Lengkap →
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ebooks.slice(0, 4).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onOpenBook(b.id)}
              className="group text-left bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-3 hover:border-emerald-500 transition-colors"
            >
              <BookCover
                title={b.title}
                author={b.author}
                subjectName={subjectMap.get(b.subjectId) || 'Umum'}
                coverUrl={b.coverUrl}
                accent={b.coverAccent}
                className="aspect-[3/4] w-full"
              />
              <h4 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                {b.title}
              </h4>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                {b.author} · {b.totalPages} hal.
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. CATALOG E-BOOK VIEW
// ============================================================================

export function CatalogView({
  ebooks,
  subjects,
  classes,
  categories,
  favoriteIds,
  progressMap,
  onOpenBook,
  onToggleFavorite,
}: {
  ebooks: Ebook[];
  subjects: Subject[];
  classes: ClassRoom[];
  categories: EbookCategory[];
  favoriteIds: Set<string>;
  progressMap: Map<string, ReadingProgress>;
  onOpenBook: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('all');
  const [classId, setClassId] = useState('all');
  const [categoryId, setCategoryId] = useState('all');

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  const filtered = ebooks.filter((b) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.description.toLowerCase().includes(q);
    const matchSub = subjectId === 'all' || b.subjectId === subjectId;
    const matchCls = classId === 'all' || b.classId === classId;
    const matchCat = categoryId === 'all' || b.categoryId === categoryId;
    return matchText && matchSub && matchCls && matchCat;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Cari e-book"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, penulis, topik..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
          </div>
          <select
            aria-label="Filter mata pelajaran"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
          >
            <option value="all">Semua Mata Pelajaran</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter kelas"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
          >
            <option value="all">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter kategori"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Menampilkan <strong className="font-mono tabular-nums">{filtered.length}</strong> dari{' '}
          <strong className="font-mono tabular-nums">{ebooks.length}</strong> e-book pembelajaran.
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Tidak ada e-book yang sesuai filter pencarian.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSubjectId('all');
              setClassId('all');
              setCategoryId('all');
            }}
            className="mt-3 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white"
          >
            Reset Pencarian
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((book) => {
            const prog = progressMap.get(book.id);
            const isFav = favoriteIds.has(book.id);
            return (
              <div
                key={book.id}
                className="group bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col"
              >
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onOpenBook(book.id)}
                    className="w-full block text-left"
                  >
                    <BookCover
                      title={book.title}
                      author={book.author}
                      subjectName={subjectMap.get(book.subjectId) || 'Umum'}
                      coverUrl={book.coverUrl}
                      accent={book.coverAccent}
                      className="aspect-[3/4] w-full"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={isFav ? `Hapus ${book.title} dari favorit` : `Simpan ${book.title} ke favorit`}
                    onClick={() => onToggleFavorite(book.id)}
                    className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-white/90 dark:bg-slate-900/85 text-slate-700 dark:text-slate-200 hover:text-rose-600 shadow-xs"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </button>
                </div>

                <div className="mt-3 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {subjectMap.get(book.subjectId) || 'Umum'} · {classMap.get(book.classId) || '-'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenBook(book.id)}
                    className="mt-1 text-left text-sm font-semibold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 line-clamp-2"
                  >
                    {book.title}
                  </button>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                    {book.author} · {book.publishYear}
                  </p>

                  {prog && (
                    <div className="mt-3">
                      <div className="flex justify-between text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        <span>Progres</span>
                        <span>{prog.percentage}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full"
                          style={{ width: `${prog.percentage}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenBook(book.id)}
                    className="mt-4 w-full py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                  >
                    {prog ? 'Lanjutkan Membaca' : 'Detail & Baca Buku'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. BOOK DETAIL VIEW
// ============================================================================

export function BookDetailView({
  ebook,
  subjectName,
  classNameLabel,
  categoryName,
  progress,
  isFavorite,
  relatedQuizzes,
  recommended,
  subjects,
  onBack,
  onReadNow,
  onToggleFavorite,
  onOpenQuiz,
  onOpenBook,
}: {
  ebook: Ebook;
  subjectName: string;
  classNameLabel: string;
  categoryName: string;
  progress: ReadingProgress | null;
  isFavorite: boolean;
  relatedQuizzes: Quiz[];
  recommended: Ebook[];
  subjects: Subject[];
  onBack: () => void;
  onReadNow: () => void;
  onToggleFavorite: () => void;
  onOpenQuiz: (quizId: string) => void;
  onOpenBook: (id: string) => void;
}) {
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog E-Book
      </button>

      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 xl:col-span-3">
          <BookCover
            title={ebook.title}
            author={ebook.author}
            subjectName={subjectName}
            coverUrl={ebook.coverUrl}
            accent={ebook.coverAccent}
            className="aspect-[3/4] w-full max-w-[260px] mx-auto"
          />
        </div>

        <div className="lg:col-span-8 xl:col-span-9 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {subjectName} · {categoryName} · Kelas {classNameLabel} · Semester {ebook.semester}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {ebook.title}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Penulis: <strong className="text-slate-900 dark:text-white">{ebook.author}</strong> · Tahun Terbit{' '}
              <span className="font-mono">{ebook.publishYear}</span> ·{' '}
              <span className="font-mono">{ebook.totalPages} halaman</span> ·{' '}
              <span className="font-mono">{ebook.readCount}x dibaca</span>
            </p>

            <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl">
              {ebook.description}
            </p>

            {progress && (
              <div className="mt-5 max-w-md">
                <div className="flex justify-between text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mb-1">
                  <span>Progres Baca Anda (Hal. {progress.currentPage}/{progress.totalPages})</span>
                  <span>{progress.percentage}%</span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${progress.percentage}%` }} />
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onReadNow}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                {progress ? `Lanjutkan Baca (Hal. ${progress.currentPage})` : 'Baca E-Book Sekarang'}
              </button>
              <button
                type="button"
                onClick={onToggleFavorite}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${
                  isFavorite
                    ? 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
                {isFavorite ? 'Tersimpan di Favorit' : 'Simpan Favorit'}
              </button>
              {relatedQuizzes.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenQuiz(relatedQuizzes[0].id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-500 text-emerald-950 hover:bg-amber-400 transition-colors"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Kerjakan Kuis Materi
                </button>
              )}
            </div>
          </div>

          {/* Table of Contents Preview */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
              Daftar Isi Modul
            </h3>
            <div className="grid sm:grid-cols-2 gap-2">
              {ebook.tableOfContents.map((item, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D1713] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate text-slate-700 dark:text-slate-300">{item.title}</span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                    Hal. {item.page}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Related Books */}
      {recommended.length > 0 && (
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Rekomendasi Buku Terkait
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recommended.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onOpenBook(rec.id)}
                className="group text-left bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-3 hover:border-emerald-500 transition-colors"
              >
                <BookCover
                  title={rec.title}
                  author={rec.author}
                  subjectName={subjectMap.get(rec.subjectId) || 'Umum'}
                  coverUrl={rec.coverUrl}
                  accent={rec.coverAccent}
                  className="aspect-[3/4] w-full"
                />
                <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                  {rec.title}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. FAVORITES & READING HISTORY
// ============================================================================

export function FavoritesView({
  ebooks,
  favoriteIds,
  subjects,
  onOpenBook,
  onToggleFavorite,
}: {
  ebooks: Ebook[];
  favoriteIds: Set<string>;
  subjects: Subject[];
  onOpenBook: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const favBooks = ebooks.filter((b) => favoriteIds.has(b.id));

  if (favBooks.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
        <Heart className="w-8 h-8 text-slate-300 mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Belum Ada Buku Favorit
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Tekan ikon hati pada e-book di katalog untuk menyimpannya di daftar favorit Anda.
        </p>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {favBooks.map((book) => (
        <div
          key={book.id}
          className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col"
        >
          <BookCover
            title={book.title}
            author={book.author}
            subjectName={subjectMap.get(book.subjectId) || 'Umum'}
            coverUrl={book.coverUrl}
            accent={book.coverAccent}
            className="aspect-[3/4] w-full"
          />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
            {book.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{book.author}</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => onOpenBook(book.id)}
              className="flex-1 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
            >
              Baca Buku
            </button>
            <button
              type="button"
              aria-label={`Hapus ${book.title} dari favorit`}
              onClick={() => onToggleFavorite(book.id)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600"
            >
              <Heart className="w-4 h-4 fill-rose-500" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReadingHistoryView({
  progressList,
  ebooks,
  subjects,
  onReadBook,
}: {
  progressList: ReadingProgress[];
  ebooks: Ebook[];
  subjects: Subject[];
  onReadBook: (id: string) => void;
}) {
  const ebookMap = new Map(ebooks.map((b) => [b.id, b]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  if (progressList.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Belum Ada Riwayat Membaca
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Buku yang Anda buka akan otomatis tercatat beserta halaman terakhir yang dibaca.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {progressList.map((prog) => {
          const book = ebookMap.get(prog.ebookId);
          if (!book) return null;
          return (
            <div
              key={prog.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <BookCover
                  title={book.title}
                  author={book.author}
                  subjectName={subjectMap.get(book.subjectId) || 'Umum'}
                  coverUrl={book.coverUrl}
                  accent={book.coverAccent}
                  compact
                  className="w-14 aspect-[3/4] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    {subjectMap.get(book.subjectId) || 'Umum'} · Terakhir dibaca{' '}
                    {new Date(prog.lastReadAt).toLocaleDateString('id-ID')}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                    {book.title}
                  </h3>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="w-36 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${prog.percentage}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      Hal. {prog.currentPage}/{prog.totalPages} ({prog.percentage}%)
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onReadBook(book.id)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
              >
                Lanjutkan Baca <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 5. STUDENT QUIZZES LIST & RESULTS
// ============================================================================

export function StudentQuizzesView({
  quizzes,
  attempts,
  onStartQuiz,
}: {
  quizzes: EnrichedQuiz[];
  attempts: EnrichedAttempt[];
  onStartQuiz: (quizId: string) => void;
}) {
  return (
    <div className="grid md:grid-cols-2 gap-5">
      {quizzes.map((q) => {
        const best = attempts
          .filter((a) => a.quizId === q.id)
          .sort((a, b) => b.score - a.score)[0];
        return (
          <div
            key={q.id}
            className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {q.subjectName} · {q.className}
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">{q.title}</h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {q.description}
              </p>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Materi: <strong className="text-slate-800 dark:text-slate-200">{q.ebookTitle}</strong>
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3 font-mono tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <ClipboardCheck className="w-3.5 h-3.5" /> {q.questionCount} soal
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {q.timeLimitMinutes} mnt
                </span>
                {best && (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Terbaik: {best.score}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onStartQuiz(q.id)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                {best ? 'Ulangi Kuis' : 'Mulai Kuis'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function QuizResultsTableView({
  attempts,
  showStudentColumn = false,
}: {
  attempts: EnrichedAttempt[];
  showStudentColumn?: boolean;
}) {
  if (attempts.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center text-sm text-slate-500">
        Belum ada riwayat pengerjaan kuis yang tercatat.
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-[#0D1713] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <tr>
              {showStudentColumn && <th className="py-3 px-4 font-semibold">Siswa</th>}
              {showStudentColumn && <th className="py-3 px-4 font-semibold">Kelas</th>}
              <th className="py-3 px-4 font-semibold">Judul Kuis</th>
              <th className="py-3 px-4 font-semibold">Mata Pelajaran</th>
              <th className="py-3 px-4 font-semibold text-right">Benar</th>
              <th className="py-3 px-4 font-semibold text-right">Nilai</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Tanggal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {attempts.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                {showStudentColumn && (
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                    {a.studentName}
                  </td>
                )}
                {showStudentColumn && (
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                    {a.className}
                  </td>
                )}
                <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                  {a.quizTitle}
                </td>
                <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                  {a.subjectName}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                  {a.correctCount}/{a.totalQuestions}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {a.score}
                </td>
                <td className="py-3 px-4 text-xs font-semibold">
                  {a.passed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Lulus
                    </span>
                  ) : (
                    <span className="text-amber-700 dark:text-amber-400">Perlu Ulang</span>
                  )}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                  {new Date(a.submittedAt).toLocaleDateString('id-ID')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 6. GAMIFICATION: ACHIEVEMENTS & LEADERBOARD
// ============================================================================

export function AchievementsView({
  user,
  dashboard,
}: {
  user: SafeUser;
  dashboard: StudentDashboardData;
}) {
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    BookOpen,
    Sparkles,
    Award,
    Target,
    Trophy,
    NotebookPen,
  };

  return (
    <div className="space-y-6">
      {/* Badges Grid */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
          Lencana & Penghargaan Literasi
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {dashboard.achievements.map((ach) => {
            const Icon = iconMap[ach.iconName] || Award;
            return (
              <div
                key={ach.id}
                className={`border rounded-xl p-5 transition-colors ${
                  ach.unlocked
                    ? 'bg-white dark:bg-[#111C18] border-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-50/70 dark:bg-[#0D1713] border-slate-200 dark:border-slate-800 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      ach.unlocked
                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    +{ach.pointsReward} pt
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  {ach.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {ach.description}
                </p>
                <p className="mt-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {ach.unlocked ? '✓ Lencana Terbuka' : `Progres: ${ach.progressText}`}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Student Leaderboard */}
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Peringkat Siswa Aktif MA Mafatihul Huda Cipari
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dihitung dari halaman e-book yang dibaca, buku tuntas, catatan belajar, dan nilai kuis.
            </p>
          </div>
          <Trophy className="w-5 h-5 text-amber-500" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#0D1713] border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Peringkat</th>
                <th className="py-3 px-4 font-semibold">Nama Siswa</th>
                <th className="py-3 px-4 font-semibold">Kelas</th>
                <th className="py-3 px-4 font-semibold text-right">Buku Tuntas</th>
                <th className="py-3 px-4 font-semibold text-right">Rata-rata Kuis</th>
                <th className="py-3 px-4 font-semibold text-right">Total Poin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {dashboard.leaderboard.map((row) => {
                const isMe = row.userId === user.id;
                return (
                  <tr
                    key={row.userId}
                    className={isMe ? 'bg-emerald-50/70 dark:bg-emerald-950/40 font-semibold' : ''}
                  >
                    <td className="py-3 px-4 font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                      #{row.rank}
                    </td>
                    <td className="py-3 px-4 text-slate-900 dark:text-white">
                      {row.fullName} {isMe ? '(Anda)' : ''}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {row.className}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.booksCompleted}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.avgQuizScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {row.points}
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
// 7. SHARED PROFILE & ACCOUNT SETTINGS VIEW
// ============================================================================

export function ProfileSettingsView({
  user,
  onUserUpdated,
}: {
  user: SafeUser;
  onUserUpdated: (updated: SafeUser) => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || '');
  const [weeklyTargetPages, setWeeklyTargetPages] = useState(
    user.studentProfile?.weeklyTargetPages || 25
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setError('');
    try {
      const res = await apiRequest<{ user: SafeUser }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          phone,
          weeklyTargetPages: user.role === 'siswa' ? Number(weeklyTargetPages) : undefined,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      onUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback('Profil dan pengaturan akun berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Profil & Pengaturan Akun
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {user.email} · Peran: {user.role.toUpperCase()}
          {user.className ? ` · Kelas ${user.className}` : ''}
          {user.studentProfile?.nisn ? ` · NISN ${user.studentProfile.nisn}` : ''}
          {user.teacherProfile?.nip ? ` · NIP ${user.teacherProfile.nip}` : ''}
        </p>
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

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Nama Lengkap
          </label>
          <input
            required
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Nomor Telepon / WhatsApp
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
          />
        </div>

        {user.role === 'siswa' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Membaca Mingguan (Halaman)
            </label>
            <input
              type="number"
              min={5}
              max={200}
              value={weeklyTargetPages}
              onChange={(e) => setWeeklyTargetPages(Number(e.target.value))}
              className="w-40 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
            />
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            Ubah Kata Sandi (Opsional)
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Kata sandi saat ini"
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Kata sandi baru (min. 6 karakter)"
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>
    </div>
  );
}
