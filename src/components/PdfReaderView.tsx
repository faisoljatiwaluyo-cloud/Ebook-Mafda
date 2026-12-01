import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  Bookmark as BookmarkIcon,
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Highlighter,
  List,
  Maximize2,
  Minimize2,
  Moon,
  NotebookPen,
  Search,
  Sun,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  Bookmark,
  Ebook,
  Quiz,
  ReadingNote,
  ReadingProgress,
  Subject,
} from '../types/library';
import { apiRequest, fetchProtectedPdfBytes } from '../lib/api';
import { syncProgressToFirestore } from '../lib/firebase';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfReaderViewProps {
  ebook: Ebook;
  subjectName: string;
  initialProgress: ReadingProgress | null;
  initialBookmarks: Bookmark[];
  initialNotes: ReadingNote[];
  relatedQuizzes: Quiz[];
  recommendedBooks: Ebook[];
  subjects: Subject[];
  darkMode: boolean;
  onToggleDark: () => void;
  onBack: () => void;
  onOpenQuiz: (quizId: string) => void;
  onOpenBook: (ebookId: string) => void;
  onProgressUpdated: () => void;
}

type SideTab = 'toc' | 'bookmarks' | 'notes' | 'search';

export function PdfReaderView({
  ebook,
  subjectName,
  initialProgress,
  initialBookmarks,
  initialNotes,
  relatedQuizzes,
  recommendedBooks,
  subjects,
  darkMode,
  onToggleDark,
  onBack,
  onOpenQuiz,
  onOpenBook,
  onProgressUpdated,
}: PdfReaderViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(ebook.totalPages || 1);
  const [currentPage, setCurrentPage] = useState(
    Math.min(Math.max(1, initialProgress?.currentPage || 1), ebook.totalPages || 1)
  );
  const [scale, setScale] = useState(1.15);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sideOpen, setSideOpen] = useState(true);
  const [sideTab, setSideTab] = useState<SideTab>('toc');
  const [pageInput, setPageInput] = useState(String(initialProgress?.currentPage || 1));

  // Bookmarks & Notes state
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(initialBookmarks);
  const [notes, setNotes] = useState<ReadingNote[]>(initialNotes);
  const [bookmarkLabel, setBookmarkLabel] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [highlightText, setHighlightText] = useState('');
  const [highlightColor, setHighlightColor] = useState<'emerald' | 'amber' | 'sky'>('emerald');
  const [savingFeedback, setSavingFeedback] = useState('');

  // Full-text search inside PDF
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{ page: number; snippet: string }[]>([]);

  // Load PDF document
  useEffect(() => {
    let cancelled = false;
    setLoadingPdf(true);
    setPdfError(null);

    fetchProtectedPdfBytes(ebook.id)
      .then((bytes) => {
        if (cancelled) return null;
        const task = pdfjsLib.getDocument({ data: new Uint8Array(bytes) });
        loadingTaskRef.current = task;
        return task.promise;
      })
      .then((doc) => {
        if (cancelled || !doc) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setCurrentPage((prev) => Math.min(Math.max(1, prev), doc.numPages));
        setLoadingPdf(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setPdfError(err instanceof Error ? err.message : 'Gagal memuat dokumen PDF.');
        setLoadingPdf(false);
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy();
        loadingTaskRef.current = null;
      }
      if (pdfDocRef.current) {
        void pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
    };
  }, [ebook.id]);

  // Render current page onto canvas
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || loadingPdf) return;

    let cancelled = false;
    setPageInput(String(currentPage));

    doc.getPage(currentPage).then((page) => {
      if (cancelled) return;
      const viewport = page.getViewport({ scale });
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }

      const task = page.render({
        canvasContext: ctx,
        viewport,
        canvas,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      });
      renderTaskRef.current = task;
      task.promise.catch(() => {
        // Ignore cancellation errors during fast page changes
      });
    });

    // Save reading progress to server + Firestore sync
    const pct = Math.min(100, Math.round((currentPage / Math.max(1, numPages)) * 100));
    apiRequest(`/api/reading/progress/${ebook.id}`, {
      method: 'PUT',
      body: JSON.stringify({ currentPage, totalPages: numPages }),
    })
      .then(() => {
        onProgressUpdated();
        syncProgressToFirestore({
          ebookId: ebook.id,
          currentPage,
          totalPages: numPages,
          percentage: pct,
          completed: currentPage >= numPages,
        });
      })
      .catch(() => {
        // non-blocking
      });

    return () => {
      cancelled = true;
    };
  }, [currentPage, scale, loadingPdf, numPages, ebook.id]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        setCurrentPage((p) => Math.min(numPages, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [numPages]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleAddBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const label = bookmarkLabel.trim() || `Halaman ${currentPage} — ${ebook.title.slice(0, 32)}`;
      const res = await apiRequest<{ bookmark: Bookmark }>('/api/reading/bookmarks', {
        method: 'POST',
        body: JSON.stringify({ ebookId: ebook.id, pageNumber: currentPage, label }),
      });
      setBookmarks((prev) => [res.bookmark, ...prev]);
      setBookmarkLabel('');
      setSavingFeedback('Bookmark halaman tersimpan.');
      setTimeout(() => setSavingFeedback(''), 2500);
    } catch (err) {
      setSavingFeedback(err instanceof Error ? err.message : 'Gagal menyimpan bookmark.');
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    await apiRequest(`/api/reading/bookmarks/${id}`, { method: 'DELETE' });
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      const res = await apiRequest<{ note: ReadingNote }>('/api/reading/notes', {
        method: 'POST',
        body: JSON.stringify({
          ebookId: ebook.id,
          pageNumber: currentPage,
          content: noteContent.trim(),
          highlightText: highlightText.trim() || undefined,
          highlightColor,
        }),
      });
      setNotes((prev) => [res.note, ...prev]);
      setNoteContent('');
      setHighlightText('');
      setSavingFeedback('Catatan & highlight berhasil disimpan.');
      setTimeout(() => setSavingFeedback(''), 2500);
    } catch (err) {
      setSavingFeedback(err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    }
  };

  const handleDeleteNote = async (id: string) => {
    await apiRequest(`/api/reading/notes/${id}`, { method: 'DELETE' });
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleSearchPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    const doc = pdfDocRef.current;
    if (!q || !doc) return;

    setSearching(true);
    const hits: { page: number; snippet: string }[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const textContent = await page.getTextContent();
      const joined = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ');
      const idx = joined.toLowerCase().indexOf(q);
      if (idx !== -1) {
        const start = Math.max(0, idx - 45);
        const end = Math.min(joined.length, idx + q.length + 75);
        hits.push({
          page: p,
          snippet: (start > 0 ? '...' : '') + joined.slice(start, end) + (end < joined.length ? '...' : ''),
        });
      }
    }
    setSearchResults(hits);
    setSearching(false);
  };

  const progressPercent = Math.min(100, Math.round((currentPage / Math.max(1, numPages)) * 100));
  const isCurrentBookmarked = bookmarks.some((b) => b.pageNumber === currentPage);
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  return (
    <div
      ref={containerRef}
      className="flex flex-col bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden min-h-[78vh]"
    >
      {/* Reader Top Control Bar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1713] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
              {ebook.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {subjectName} · {ebook.author} · Progres <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{progressPercent}%</span>
            </p>
          </div>
        </div>

        {/* Center Navigation & Zoom Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-700 rounded-lg p-1">
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(pageInput);
                if (!Number.isNaN(parsed)) {
                  setCurrentPage(Math.min(numPages, Math.max(1, parsed)));
                }
              }}
              className="flex items-center gap-1 px-1 text-xs font-mono tabular-nums"
            >
              <input
                type="text"
                aria-label="Nomor halaman"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                className="w-10 text-center bg-transparent border border-slate-200 dark:border-slate-700 rounded py-0.5 text-slate-900 dark:text-white"
              />
              <span className="text-slate-500 dark:text-slate-400">/ {numPages}</span>
            </form>
            <button
              type="button"
              aria-label="Halaman berikutnya"
              disabled={currentPage >= numPages}
              onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
              className="p-1.5 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-700 rounded-lg p-1">
            <button
              type="button"
              aria-label="Perkecil tampilan PDF"
              onClick={() => setScale((s) => Math.max(0.65, Number((s - 0.15).toFixed(2))))}
              className="p-1.5 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-1.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              aria-label="Perbesar tampilan PDF"
              onClick={() => setScale((s) => Math.min(2.0, Number((s + 0.15).toFixed(2))))}
              className="p-1.5 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle panel samping pembaca"
            onClick={() => setSideOpen((v) => !v)}
            className={`p-2 rounded-lg border text-xs font-medium transition-colors ${
              sideOpen
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-[#111C18] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <List className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={darkMode ? 'Mode baca terang' : 'Mode baca gelap'}
            onClick={onToggleDark}
            className="p-2 rounded-lg bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
            onClick={toggleFullscreen}
            className="p-2 rounded-lg bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Thin Reading Progress Strip */}
      <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full bg-emerald-600 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Main Split: PDF Canvas Stage + Interactive Side Drawer */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* PDF Viewport */}
        <div className="flex-1 overflow-auto bg-slate-100/90 dark:bg-[#090F0D] p-4 sm:p-6 flex flex-col items-center">
          {loadingPdf && (
            <div className="my-auto py-20 text-center">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Memuat dokumen PDF interaktif...
              </p>
            </div>
          )}

          {pdfError && (
            <div className="my-auto max-w-md bg-white dark:bg-[#111C18] border border-rose-200 dark:border-rose-900 rounded-xl p-6 text-center">
              <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{pdfError}</p>
            </div>
          )}

          {!loadingPdf && !pdfError && (
            <div className="relative shadow-lg rounded-md overflow-hidden border border-slate-200 dark:border-slate-800 bg-white">
              <canvas ref={canvasRef} data-testid="pdf-canvas" className="block max-w-full h-auto" />
            </div>
          )}

          {/* Bottom Completion & Quiz Prompt */}
          {!loadingPdf && !pdfError && (
            <div className="mt-6 w-full max-w-2xl flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                {currentPage >= numPages ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Alhamdulillah, Anda telah mencapai halaman terakhir e-book ini.</span>
                  </>
                ) : (
                  <span>
                    Halaman <strong className="font-mono tabular-nums">{currentPage}</strong> dari{' '}
                    <strong className="font-mono tabular-nums">{numPages}</strong> tersimpan otomatis.
                  </span>
                )}
              </div>

              {relatedQuizzes.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenQuiz(relatedQuizzes[0].id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Kerjakan Kuis Materi
                </button>
              )}
            </div>
          )}
        </div>

        {/* Interactive Sidebar (Daftar Isi, Bookmark, Catatan/Highlight, Cari Kata) */}
        {sideOpen && (
          <aside className="w-full lg:w-84 xl:w-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C18] flex flex-col">
            {/* Segmented Tab Bar */}
            <div className="p-2 border-b border-slate-200 dark:border-slate-800 grid grid-cols-4 gap-1 bg-slate-50 dark:bg-[#0D1713]">
              {(
                [
                  { id: 'toc', label: 'Daftar Isi', icon: List },
                  { id: 'bookmarks', label: 'Bookmark', icon: BookmarkIcon },
                  { id: 'notes', label: 'Catatan', icon: NotebookPen },
                  { id: 'search', label: 'Cari', icon: Search },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSideTab(tab.id)}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-md text-[11px] font-medium transition-colors ${
                      sideTab === tab.id
                        ? 'bg-white dark:bg-[#182721] text-emerald-700 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {savingFeedback && (
              <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                {savingFeedback}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* TAB 1: DAFTAR ISI */}
              {sideTab === 'toc' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                      Daftar Isi Dokumen
                    </h3>
                    <div className="space-y-1">
                      {ebook.tableOfContents.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCurrentPage(Math.min(numPages, item.page))}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                            currentPage === item.page
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <span className="truncate">{item.title}</span>
                          <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                            Hal. {item.page}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {recommendedBooks.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                        Rekomendasi Buku Terkait
                      </h3>
                      <div className="space-y-2">
                        {recommendedBooks.slice(0, 3).map((rec) => (
                          <button
                            key={rec.id}
                            type="button"
                            onClick={() => onOpenBook(rec.id)}
                            className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors"
                          >
                            <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1">
                              {rec.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {subjectMap.get(rec.subjectId) || 'Umum'} · {rec.totalPages} hal.
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: BOOKMARKS */}
              {sideTab === 'bookmarks' && (
                <div className="space-y-4">
                  <form onSubmit={handleAddBookmark} className="space-y-2.5">
                    <label className="block text-xs font-semibold text-slate-900 dark:text-white">
                      Tandai Halaman {currentPage}
                    </label>
                    <input
                      type="text"
                      value={bookmarkLabel}
                      onChange={(e) => setBookmarkLabel(e.target.value)}
                      placeholder="Contoh: Rumus penting untuk ujian..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      {isCurrentBookmarked ? 'Tambah Penanda Lagi' : `Simpan Bookmark Hal. ${currentPage}`}
                    </button>
                  </form>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Daftar Bookmark ({bookmarks.length})
                    </h4>
                    {bookmarks.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Belum ada halaman yang ditandai pada buku ini.
                      </p>
                    ) : (
                      bookmarks.map((bm) => (
                        <div
                          key={bm.id}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => setCurrentPage(Math.min(numPages, bm.pageNumber))}
                            className="text-left flex-1 min-w-0"
                          >
                            <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                              {bm.label}
                            </p>
                            <p className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                              Halaman {bm.pageNumber}
                            </p>
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus bookmark ${bm.label}`}
                            onClick={() => handleDeleteBookmark(bm.id)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: CATATAN PRIBADI & HIGHLIGHT */}
              {sideTab === 'notes' && (
                <div className="space-y-4">
                  <form onSubmit={handleAddNote} className="space-y-2.5">
                    <label className="block text-xs font-semibold text-slate-900 dark:text-white">
                      Catatan & Highlight (Halaman {currentPage})
                    </label>
                    <input
                      type="text"
                      value={highlightText}
                      onChange={(e) => setHighlightText(e.target.value)}
                      placeholder="Kutipan teks yang di-highlight (opsional)..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={3}
                      required
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Tulis ringkasan atau catatan belajar pribadi Anda..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-white resize-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Highlighter className="w-3.5 h-3.5" />
                        {(
                          [
                            { id: 'emerald', label: 'Hijau', cls: 'bg-emerald-500' },
                            { id: 'amber', label: 'Emas', cls: 'bg-amber-400' },
                            { id: 'sky', label: 'Biru', cls: 'bg-sky-500' },
                          ] as const
                        ).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            aria-label={`Warna highlight ${c.label}`}
                            onClick={() => setHighlightColor(c.id)}
                            className={`w-4 h-4 rounded-full ${c.cls} ${
                              highlightColor === c.id ? 'ring-2 ring-offset-1 ring-slate-900 dark:ring-white' : 'opacity-60'
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                      >
                        Simpan Catatan
                      </button>
                    </div>
                  </form>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Catatan Tersimpan ({notes.length})
                    </h4>
                    {notes.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Belum ada catatan pribadi. Catat poin penting untuk mendapatkan poin literasi.
                      </p>
                    ) : (
                      notes.map((n) => (
                        <div
                          key={n.id}
                          className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setCurrentPage(Math.min(numPages, n.pageNumber))}
                              className="text-[11px] font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              Halaman {n.pageNumber}
                            </button>
                            <button
                              type="button"
                              aria-label="Hapus catatan"
                              onClick={() => handleDeleteNote(n.id)}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {n.highlightText && (
                            <p
                              className={`text-[11px] italic px-2 py-1 rounded ${
                                n.highlightColor === 'amber'
                                  ? 'bg-amber-100/80 dark:bg-amber-900/30 text-amber-950 dark:text-amber-200'
                                  : n.highlightColor === 'sky'
                                  ? 'bg-sky-100/80 dark:bg-sky-900/30 text-sky-950 dark:text-sky-200'
                                  : 'bg-emerald-100/80 dark:bg-emerald-900/30 text-emerald-950 dark:text-emerald-200'
                              }`}
                            >
                              "{n.highlightText}"
                            </p>
                          )}
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {n.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: PENCARIAN KATA DALAM DOKUMEN */}
              {sideTab === 'search' && (
                <div className="space-y-3">
                  <form onSubmit={handleSearchPdf} className="flex gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari istilah dalam PDF..."
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={searching}
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {searching ? '...' : 'Cari'}
                    </button>
                  </form>

                  <div className="space-y-2">
                    {searchResults.length === 0 && searchQuery && !searching && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Tidak ditemukan kecocokan kata "{searchQuery}" pada dokumen ini.
                      </p>
                    )}
                    {searchResults.map((hit, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPage(hit.page)}
                        className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors"
                      >
                        <p className="text-[11px] font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                          Halaman {hit.page}
                        </p>
                        <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                          {hit.snippet}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
