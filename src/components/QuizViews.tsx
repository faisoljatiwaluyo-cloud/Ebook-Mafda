import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  ClassRoom,
  Ebook,
  Question,
  QuestionType,
  Quiz,
  QuizAttempt,
  SafeUser,
  Subject,
} from '../types/library';
import { apiRequest } from '../lib/api';

export interface EnrichedQuiz extends Quiz {
  questionCount: number;
  ebookTitle: string;
  subjectName: string;
  className: string;
  attemptCount: number;
}

export interface EnrichedAttempt extends QuizAttempt {
  studentName: string;
  className: string;
  quizTitle: string;
  subjectName: string;
}

interface ReviewItem {
  questionId: string;
  prompt: string;
  type: QuestionType;
  submittedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
  pointsEarned: number;
  maxPoints: number;
}

// ============================================================================
// 1. STUDENT INTERACTIVE QUIZ RUNNER
// ============================================================================

export function QuizRunnerView({
  quizId,
  onBack,
  onCompleted,
}: {
  quizId: string;
  onBack: () => void;
  onCompleted: () => void;
}) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Omit<Question, 'correctAnswer' | 'acceptedAnswers' | 'explanation'>[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(900);
  const [startTime] = useState<number>(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ attempt: QuizAttempt; review: ReviewItem[] } | null>(null);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ quiz: Quiz; questions: Question[] }>(`/api/quizzes/${quizId}`)
      .then((data) => {
        setQuiz(data.quiz);
        setQuestions(data.questions);
        setSecondsLeft((data.quiz.timeLimitMinutes || 15) * 60);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Gagal memuat kuis.');
        setLoading(false);
      });
  }, [quizId]);

  useEffect(() => {
    if (loading || result || !quiz) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, result, quiz]);

  const handleSubmit = async () => {
    if (submitting || result) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = questions.map((q) => ({
        questionId: q.id,
        answer: answers[q.id] || '',
      }));
      const durationSeconds = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      const data = await apiRequest<{ attempt: QuizAttempt; review: ReviewItem[] }>(
        `/api/quizzes/${quizId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers: payload, durationSeconds }),
        }
      );
      setResult(data);
      onCompleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim jawaban kuis.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
        <p className="text-sm text-slate-500">Memuat soal kuis interaktif...</p>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <p className="text-sm text-rose-600 dark:text-rose-400">{error || 'Kuis tidak ditemukan.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Kuis
        </button>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  if (result) {
    const { attempt, review } = result;
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Hasil Penilaian Otomatis
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">{quiz.title}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {attempt.passed
                  ? 'Selamat! Anda dinyatakan lulus melampaui nilai ketuntasan minimal.'
                  : 'Terus tingkatkan pemahaman dengan membaca ulang materi e-book terkait.'}
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-4xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {attempt.score}
              </p>
              <p className="text-xs font-semibold mt-1">
                {attempt.passed ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Lulus (KKM {quiz.passingScore})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                    <XCircle className="w-3.5 h-3.5" /> Belum Tuntas (KKM {quiz.passingScore})
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 py-4 text-center border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Jawaban Benar</p>
              <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
                {attempt.correctCount} / {attempt.totalQuestions}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Poin Soal</p>
              <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
                {attempt.earnedPoints} / {attempt.maxPoints}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Durasi</p>
              <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
                {Math.floor(attempt.durationSeconds / 60)}m {attempt.durationSeconds % 60}d
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Pembahasan Soal
            </h3>
            {review.map((item, i) => (
              <div
                key={item.questionId}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0D1713] space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {i + 1}. {item.prompt}
                  </p>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      item.isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {item.isCorrect ? `+${item.pointsEarned} poin` : 'Salah'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Jawaban Anda:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {item.submittedAnswer || '(Tidak dijawab)'}
                  </strong>{' '}
                  · Kunci Jawaban:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {item.correctAnswer}
                  </strong>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.explanation}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
            >
              Selesai & Kembali
            </button>
          </div>
        </div>
      </div>
    );
  }

  const answeredCount = Object.values(answers).filter((v) => v.trim().length > 0).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-emerald-700 mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Batalkan & Kembali
          </button>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{quiz.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {questions.length} Soal · KKM {quiz.passingScore} · Terjawab {answeredCount}/{questions.length}
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
          <Clock className="w-4 h-4" />
          <span className="text-sm font-bold font-mono tabular-nums">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                {idx + 1}. {q.prompt}
              </p>
              <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                {q.type === 'multiple_choice'
                  ? 'Pilihan Ganda'
                  : q.type === 'true_false'
                  ? 'Benar / Salah'
                  : 'Isian Singkat'}{' '}
                · {q.points} pt
              </span>
            </div>

            {q.type === 'multiple_choice' && (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {(q.options || []).map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors ${
                        selected
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200 font-medium'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === 'true_false' && (
              <div className="grid grid-cols-2 gap-3">
                {['Benar', 'Salah'].map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`px-4 py-3 rounded-lg border text-sm font-medium transition-colors ${
                        selected
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === 'short_answer' && (
              <div>
                <input
                  type="text"
                  aria-label={`Jawaban isian singkat soal ${idx + 1}`}
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Ketik jawaban singkat Anda di sini..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm text-slate-900 dark:text-white"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Nilai akan dihitung otomatis oleh server dan tercatat pada laporan hasil belajar Anda.
        </p>
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
        >
          <ClipboardCheck className="w-4 h-4" />
          {submitting ? 'Menilai Jawaban...' : 'Kumpulkan Jawaban'}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 2. TEACHER / ADMIN QUIZ & QUESTION BANK MANAGER
// ============================================================================

export function ManageQuizzesView({
  user,
  quizzes,
  ebooks,
  subjects,
  classes,
  onRefresh,
}: {
  user: SafeUser;
  quizzes: EnrichedQuiz[];
  ebooks: Ebook[];
  subjects: Subject[];
  classes: ClassRoom[];
  onRefresh: () => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [feedback, setFeedback] = useState('');

  // Create quiz form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ebookId, setEbookId] = useState(ebooks[0]?.id || '');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(15);
  const [passingScore, setPassingScore] = useState(75);

  // Add question form
  const [qType, setQType] = useState<QuestionType>('multiple_choice');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qPoints, setQPoints] = useState(25);

  const loadQuizQuestions = async (id: string) => {
    setSelectedQuizId(id);
    const data = await apiRequest<{ quiz: Quiz; questions: Question[] }>(`/api/quizzes/${id}`);
    setQuizQuestions(data.questions);
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      const res = await apiRequest<{ quiz: Quiz }>('/api/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          ebookId: ebookId || ebooks[0]?.id,
          subjectId: subjectId || subjects[0]?.id,
          classId: classId || classes[0]?.id,
          timeLimitMinutes,
          passingScore,
          isPublished: true,
        }),
      });
      setTitle('');
      setDescription('');
      setShowCreate(false);
      setFeedback(`Kuis "${res.quiz.title}" berhasil dibuat. Silakan tambahkan butir soal.`);
      onRefresh();
      loadQuizQuestions(res.quiz.id);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal membuat kuis.');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuizId) return;
    try {
      const opts = qType === 'multiple_choice' ? qOptions.filter((o) => o.trim()) : undefined;
      const correct = qType === 'true_false' ? (qCorrect || 'Benar') : qCorrect;
      await apiRequest(`/api/quizzes/${selectedQuizId}/questions`, {
        method: 'POST',
        body: JSON.stringify({
          type: qType,
          prompt: qPrompt,
          options: opts,
          correctAnswer: correct,
          explanation: qExplanation,
          points: qPoints,
        }),
      });
      setQPrompt('');
      setQOptions(['', '', '', '']);
      setQCorrect('');
      setQExplanation('');
      setFeedback('Butir soal berhasil ditambahkan ke Bank Soal kuis.');
      loadQuizQuestions(selectedQuizId);
      onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menambah soal.');
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    await apiRequest(`/api/quizzes/${id}`, { method: 'DELETE' });
    if (selectedQuizId === id) {
      setSelectedQuizId(null);
      setQuizQuestions([]);
    }
    onRefresh();
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!selectedQuizId) return;
    await apiRequest(`/api/quizzes/${selectedQuizId}/questions/${qId}`, { method: 'DELETE' });
    loadQuizQuestions(selectedQuizId);
    onRefresh();
  };

  const canCreate = user.role === 'admin' || user.teacherProfile?.canCreateQuiz !== false;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Kelola Kuis Interaktif & Bank Soal
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Susun kuis Pilihan Ganda, Benar-Salah, dan Isian Singkat yang terhubung langsung dengan e-book.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {showCreate ? 'Tutup Form' : 'Buat Kuis Baru'}
          </button>
        )}
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateQuiz}
          className="bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Buat Kuis Pembelajaran Baru
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Judul Kuis
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Evaluasi Bab 1 Fikih Muamalah"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                E-Book Terkait
              </label>
              <select
                value={ebookId}
                onChange={(e) => setEbookId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              >
                {ebooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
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
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Kelas Sasaran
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Batas Waktu (Menit)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nilai KKM
                </label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm font-mono"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Deskripsi Kuis
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ringkasan materi yang diujikan..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
            >
              Simpan Kuis
            </button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Quiz List */}
        <div className="lg:col-span-5 space-y-3">
          {quizzes.map((q) => {
            const active = selectedQuizId === q.id;
            const canDelete = user.role === 'admin' || q.createdBy === user.id;
            return (
              <div
                key={q.id}
                className={`bg-white dark:bg-[#111C18] border rounded-xl p-4 transition-colors ${
                  active
                    ? 'border-emerald-600 ring-1 ring-emerald-600/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => loadQuizQuestions(q.id)}
                    className="text-left flex-1 min-w-0"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {q.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {q.subjectName} · {q.className} · <span className="font-mono tabular-nums">{q.questionCount} soal</span> ·{' '}
                      <span className="font-mono tabular-nums">{q.timeLimitMinutes} mnt</span>
                    </p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 truncate">
                      E-Book: {q.ebookTitle}
                    </p>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label={`Hapus kuis ${q.title}`}
                      onClick={() => handleDeleteQuiz(q.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Question Bank Editor */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111C18] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          {!selectedQuizId ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              Pilih salah satu kuis di sebelah kiri untuk melihat atau menambah butir soal (Pilihan Ganda, Benar-Salah, atau Isian Singkat).
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bank Soal ({quizQuestions.length} Butir)
                </h3>
              </div>

              <div className="space-y-3">
                {quizQuestions.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0D1713] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        Soal {idx + 1} ·{' '}
                        {item.type === 'multiple_choice'
                          ? 'Pilihan Ganda'
                          : item.type === 'true_false'
                          ? 'Benar / Salah'
                          : 'Isian Singkat'}{' '}
                        · {item.points} poin
                      </p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {item.prompt}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Kunci: <strong className="text-slate-800 dark:text-slate-200">{item.correctAnswer}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus soal ${idx + 1}`}
                      onClick={() => handleDeleteQuestion(item.id)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Question Form */}
              <form
                onSubmit={handleAddQuestion}
                className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
              >
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Tambah Butir Soal Baru
                </h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Tipe Soal
                    </label>
                    <select
                      value={qType}
                      onChange={(e) => {
                        const t = e.target.value as QuestionType;
                        setQType(t);
                        setQCorrect(t === 'true_false' ? 'Benar' : '');
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
                    >
                      <option value="multiple_choice">Pilihan Ganda</option>
                      <option value="true_false">Benar / Salah</option>
                      <option value="short_answer">Isian Singkat</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Bobot Poin
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={100}
                      value={qPoints}
                      onChange={(e) => setQPoints(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Pertanyaan
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Tulis redaksi pertanyaan..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
                  />
                </div>

                {qType === 'multiple_choice' && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {qOptions.map((opt, i) => (
                      <input
                        key={i}
                        required={i < 2}
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...qOptions];
                          next[i] = e.target.value;
                          setQOptions(next);
                        }}
                        placeholder={`Opsi ${String.fromCharCode(65 + i)}`}
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
                      />
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Kunci Jawaban
                  </label>
                  {qType === 'true_false' ? (
                    <select
                      value={qCorrect || 'Benar'}
                      onChange={(e) => setQCorrect(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
                    >
                      <option value="Benar">Benar</option>
                      <option value="Salah">Salah</option>
                    </select>
                  ) : (
                    <input
                      required
                      type="text"
                      value={qCorrect}
                      onChange={(e) => setQCorrect(e.target.value)}
                      placeholder={
                        qType === 'multiple_choice'
                          ? 'Ketik teks opsi yang benar persis'
                          : 'Jawaban singkat yang benar'
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Pembahasan Singkat
                  </label>
                  <input
                    type="text"
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    placeholder="Penjelasan ringkas yang tampil setelah siswa mengumpulkan kuis"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
                >
                  Simpan Butir Soal
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
