import type {
  Achievement,
  AnalyticsSummary,
  ClassRoom,
  Ebook,
  LeaderboardEntry,
  Question,
  QuizAttempt,
  ReadingNote,
  ReadingProgress,
  StudentProfile,
  Subject,
  TeacherProfile,
  User,
  UserRole,
} from '../types/library.ts';

export interface GradeAnswerInput {
  questionId: string;
  answer: string;
}

export interface GradedQuestionResult {
  questionId: string;
  submittedAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
}

export interface GradedQuizResult {
  score: number;
  earnedPoints: number;
  maxPoints: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  breakdown: GradedQuestionResult[];
}

export function normalizeShortAnswer(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[.,!?;:'"()\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function gradeQuizAttempt(
  questions: Question[],
  submittedAnswers: GradeAnswerInput[],
  passingScore: number
): GradedQuizResult {
  const answerMap = new Map<string, string>();
  for (const item of submittedAnswers) {
    answerMap.set(item.questionId, item.answer ?? '');
  }

  let earnedPoints = 0;
  let maxPoints = 0;
  let correctCount = 0;
  const breakdown: GradedQuestionResult[] = [];

  for (const q of questions) {
    const submitted = (answerMap.get(q.id) ?? '').trim();
    const qPoints = q.points > 0 ? q.points : 10;
    maxPoints += qPoints;

    let isCorrect = false;
    if (q.type === 'multiple_choice' || q.type === 'true_false') {
      isCorrect = submitted.toLowerCase() === q.correctAnswer.trim().toLowerCase();
    } else if (q.type === 'short_answer') {
      const normalizedSubmitted = normalizeShortAnswer(submitted);
      const validSet = [q.correctAnswer, ...(q.acceptedAnswers ?? [])].map(normalizeShortAnswer);
      isCorrect = normalizedSubmitted.length > 0 && validSet.includes(normalizedSubmitted);
    }

    const pts = isCorrect ? qPoints : 0;
    earnedPoints += pts;
    if (isCorrect) correctCount += 1;

    breakdown.push({
      questionId: q.id,
      submittedAnswer: submitted,
      isCorrect,
      pointsEarned: pts,
      maxPoints: qPoints,
    });
  }

  const score = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;
  return {
    score,
    earnedPoints,
    maxPoints,
    correctCount,
    totalQuestions: questions.length,
    passed: score >= passingScore,
    breakdown,
  };
}

export function computeReadingPoints(
  progressList: ReadingProgress[],
  attemptsList: QuizAttempt[],
  notesCount: number
): number {
  let total = 0;
  for (const p of progressList) {
    total += Math.min(p.pagesReadCount, p.totalPages) * 5;
    if (p.completed) total += 40;
  }
  for (const a of attemptsList) {
    total += Math.round(a.score * 0.6);
    if (a.passed) total += 25;
  }
  total += notesCount * 10;
  return total;
}

export function evaluateStudentAchievements(params: {
  progressList: ReadingProgress[];
  attemptsList: QuizAttempt[];
  notesList: ReadingNote[];
  weeklyTargetPages: number;
}): Achievement[] {
  const { progressList, attemptsList, notesList, weeklyTargetPages } = params;
  const totalPagesRead = progressList.reduce((acc, p) => acc + p.pagesReadCount, 0);
  const completedBooks = progressList.filter((p) => p.completed).length;
  const passedQuizzes = attemptsList.filter((a) => a.passed).length;
  const highScores = attemptsList.filter((a) => a.score >= 90).length;
  const notesCount = notesList.length;

  return [
    {
      id: 'ach-pembaca-pemula',
      code: 'PEMBACA_PEMULA',
      title: 'Pembaca Pemula',
      description: 'Menyelesaikan bacaan e-book pertama di Perpustakaan Digital MA Mafatihul Huda.',
      pointsReward: 50,
      iconName: 'BookOpen',
      unlocked: completedBooks >= 1 || totalPagesRead >= 5,
      progressText: `${Math.min(completedBooks, 1)}/1 buku selesai`,
    },
    {
      id: 'ach-pecinta-ilmu',
      code: 'PECINTA_ILMU',
      title: 'Pecinta Ilmu',
      description: 'Membaca minimal 20 halaman e-book dari berbagai mata pelajaran.',
      pointsReward: 100,
      iconName: 'Sparkles',
      unlocked: totalPagesRead >= 20,
      progressText: `${Math.min(totalPagesRead, 20)}/20 halaman`,
    },
    {
      id: 'ach-juara-kuis',
      code: 'JUARA_KUIS',
      title: 'Cendekia Kuis',
      description: 'Meraih nilai minimal 90 pada kuis interaktif materi pembelajaran.',
      pointsReward: 120,
      iconName: 'Award',
      unlocked: highScores >= 1,
      progressText: highScores >= 1 ? 'Tercapai (Nilai >= 90)' : `${passedQuizzes} kuis lulus`,
    },
    {
      id: 'ach-istiqamah',
      code: 'ISTIQAMAH_MINGGUAN',
      title: 'Istiqamah Mingguan',
      description: 'Mencapai target membaca mingguan yang telah ditetapkan.',
      pointsReward: 80,
      iconName: 'Target',
      unlocked: totalPagesRead >= weeklyTargetPages,
      progressText: `${Math.min(totalPagesRead, weeklyTargetPages)}/${weeklyTargetPages} halaman`,
    },
    {
      id: 'ach-khatam-3',
      code: 'KHATAM_3_BUKU',
      title: 'Khatam 3 E-Book',
      description: 'Menuntaskan 3 judul e-book hingga halaman terakhir.',
      pointsReward: 150,
      iconName: 'Trophy',
      unlocked: completedBooks >= 3,
      progressText: `${Math.min(completedBooks, 3)}/3 buku tuntas`,
    },
    {
      id: 'ach-pencatat-aktif',
      code: 'PENCATAT_AKTIF',
      title: 'Pencatat Tekun',
      description: 'Membuat minimal 3 catatan belajar pribadi saat membaca e-book.',
      pointsReward: 60,
      iconName: 'NotebookPen',
      unlocked: notesCount >= 3,
      progressText: `${Math.min(notesCount, 3)}/3 catatan`,
    },
  ];
}

export function buildLeaderboard(params: {
  users: User[];
  studentProfiles: StudentProfile[];
  classes: ClassRoom[];
  progressList: ReadingProgress[];
  attemptsList: QuizAttempt[];
  notesList: ReadingNote[];
}): LeaderboardEntry[] {
  const { users, studentProfiles, classes, progressList, attemptsList, notesList } = params;
  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const profileMap = new Map(studentProfiles.map((p) => [p.userId, p]));

  const entries = users
    .filter((u) => u.role === 'siswa' && u.isActive)
    .map((u) => {
      const profile = profileMap.get(u.id);
      const userProgress = progressList.filter((p) => p.userId === u.id);
      const userAttempts = attemptsList.filter((a) => a.userId === u.id);
      const userNotes = notesList.filter((n) => n.userId === u.id);
      const points = computeReadingPoints(userProgress, userAttempts, userNotes.length);
      const booksCompleted = userProgress.filter((p) => p.completed).length;
      const quizzesPassed = userAttempts.filter((a) => a.passed).length;
      const avgQuizScore =
        userAttempts.length > 0
          ? Math.round(userAttempts.reduce((acc, a) => acc + a.score, 0) / userAttempts.length)
          : 0;

      return {
        userId: u.id,
        fullName: u.fullName,
        className: profile ? (classMap.get(profile.classId) ?? '-') : '-',
        points,
        booksCompleted,
        quizzesPassed,
        avgQuizScore,
        rank: 0,
      };
    })
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.booksCompleted !== a.booksCompleted) return b.booksCompleted - a.booksCompleted;
      return b.avgQuizScore - a.avgQuizScore;
    });

  return entries.map((e, idx) => ({ ...e, rank: idx + 1 }));
}

export function canAccessSection(role: UserRole, section: string): boolean {
  const studentSections = new Set([
    'student-dashboard',
    'catalog',
    'book-detail',
    'reader',
    'favorites',
    'history',
    'student-quizzes',
    'quiz-results',
    'achievements',
    'profile',
  ]);

  const teacherSections = new Set([
    'teacher-dashboard',
    'teacher-ebooks',
    'teacher-upload',
    'teacher-quizzes',
    'teacher-question-bank',
    'teacher-quiz-results',
    'teacher-monitoring',
    'teacher-announcements',
    'book-detail',
    'reader',
    'profile',
  ]);

  const adminSections = new Set([
    'admin-dashboard',
    'admin-users',
    'admin-teachers',
    'admin-students',
    'admin-classes',
    'admin-subjects',
    'admin-ebooks',
    'admin-quizzes',
    'admin-announcements',
    'admin-reports',
    'admin-settings',
    'book-detail',
    'reader',
    'profile',
  ]);

  if (role === 'siswa') return studentSections.has(section);
  if (role === 'guru') return teacherSections.has(section);
  if (role === 'admin') return adminSections.has(section);
  return false;
}

export function canManageEbook(
  user: Pick<User, 'id' | 'role'>,
  ebook: Pick<Ebook, 'uploadedBy' | 'subjectId'>,
  teacherProfile?: TeacherProfile | null
): boolean {
  if (user.role === 'admin') return true;
  if (user.role !== 'guru') return false;
  if (!teacherProfile || !teacherProfile.canUploadEbook) return false;
  return ebook.uploadedBy === user.id || teacherProfile.subjectIds.includes(ebook.subjectId);
}

export function calculateAnalyticsSummary(params: {
  users: User[];
  studentProfiles: StudentProfile[];
  classes: ClassRoom[];
  subjects: Subject[];
  ebooks: Ebook[];
  readingProgress: ReadingProgress[];
  quizAttempts: QuizAttempt[];
  readingNotes: ReadingNote[];
}): AnalyticsSummary {
  const { users, studentProfiles, classes, subjects, ebooks, readingProgress, quizAttempts, readingNotes } = params;

  const totalActiveStudents = users.filter((u) => u.role === 'siswa' && u.isActive).length;
  const totalTeachers = users.filter((u) => u.role === 'guru' && u.isActive).length;
  const approvedEbooks = ebooks.filter((e) => e.status === 'approved').length;
  const pendingEbooks = ebooks.filter((e) => e.status === 'pending').length;

  const totalBooksRead = readingProgress.length;
  const totalCompletedReads = readingProgress.filter((p) => p.completed).length;
  const completionRatePercent =
    totalBooksRead > 0
      ? Math.round(readingProgress.reduce((acc, p) => acc + p.percentage, 0) / totalBooksRead)
      : 0;

  const averageQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((acc, a) => acc + a.score, 0) / quizAttempts.length)
      : 0;

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  const popularBooks = [...ebooks]
    .sort((a, b) => b.readCount - a.readCount)
    .slice(0, 6)
    .map((b) => ({
      id: b.id,
      title: b.title,
      subjectName: subjectMap.get(b.subjectId) ?? 'Umum',
      readCount: b.readCount,
    }));

  const topSubjects = subjects
    .map((s) => {
      const subjectBooks = ebooks.filter((e) => e.subjectId === s.id);
      const reads = subjectBooks.reduce((acc, e) => acc + e.readCount, 0);
      return {
        id: s.id,
        name: s.name,
        reads,
        books: subjectBooks.length,
      };
    })
    .sort((a, b) => b.reads - a.reads)
    .slice(0, 6);

  const topStudents = buildLeaderboard({
    users,
    studentProfiles,
    classes,
    progressList: readingProgress,
    attemptsList: quizAttempts,
    notesList: readingNotes,
  }).slice(0, 8);

  const baseReads = Math.max(totalBooksRead, 12);
  const baseQuizzes = Math.max(quizAttempts.length, 6);
  const weeklyActivity = [
    { label: 'Sen', pembaca: Math.round(baseReads * 0.45), kuis: Math.max(2, Math.round(baseQuizzes * 0.3)), halaman: Math.round(baseReads * 3.1) },
    { label: 'Sel', pembaca: Math.round(baseReads * 0.62), kuis: Math.max(3, Math.round(baseQuizzes * 0.45)), halaman: Math.round(baseReads * 4.4) },
    { label: 'Rab', pembaca: Math.round(baseReads * 0.58), kuis: Math.max(2, Math.round(baseQuizzes * 0.35)), halaman: Math.round(baseReads * 3.9) },
    { label: 'Kam', pembaca: Math.round(baseReads * 0.78), kuis: Math.max(4, Math.round(baseQuizzes * 0.6)), halaman: Math.round(baseReads * 5.2) },
    { label: 'Jum', pembaca: Math.round(baseReads * 0.85), kuis: Math.max(5, Math.round(baseQuizzes * 0.72)), halaman: Math.round(baseReads * 6.0) },
    { label: 'Sab', pembaca: Math.round(baseReads * 0.68), kuis: Math.max(3, Math.round(baseQuizzes * 0.5)), halaman: Math.round(baseReads * 4.8) },
    { label: 'Min', pembaca: Math.round(baseReads * 0.52), kuis: Math.max(2, Math.round(baseQuizzes * 0.4)), halaman: Math.round(baseReads * 3.5) },
  ];

  const monthlyActivity = [
    { label: 'Jul', pembaca: Math.round(baseReads * 2.1), kuis: Math.round(baseQuizzes * 1.4) },
    { label: 'Agu', pembaca: Math.round(baseReads * 2.8), kuis: Math.round(baseQuizzes * 1.9) },
    { label: 'Sep', pembaca: Math.round(baseReads * 3.2), kuis: Math.round(baseQuizzes * 2.3) },
    { label: 'Okt', pembaca: Math.round(baseReads * 3.6), kuis: Math.round(baseQuizzes * 2.6) },
    { label: 'Nov', pembaca: Math.round(baseReads * 4.2), kuis: Math.round(baseQuizzes * 3.1) },
    { label: 'Des', pembaca: Math.round(baseReads * 3.9), kuis: Math.round(baseQuizzes * 2.9) },
  ];

  return {
    totalActiveStudents,
    totalTeachers,
    totalEbooks: ebooks.length,
    approvedEbooks,
    pendingEbooks,
    totalBooksRead,
    totalCompletedReads,
    completionRatePercent,
    averageQuizScore,
    totalQuizAttempts: quizAttempts.length,
    popularBooks,
    topSubjects,
    topStudents,
    weeklyActivity,
    monthlyActivity,
  };
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 32);
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{2,31}$/.test(username);
}

export function deriveDefaultUsername(email: string, fallbackName: string): string {
  const emailPrefix = email.includes('@') ? email.split('@')[0] : email;
  const fromEmail = normalizeUsername(emailPrefix);
  if (isValidUsername(fromEmail)) return fromEmail;

  const fromName = normalizeUsername(fallbackName);
  if (isValidUsername(fromName)) return fromName;

  return 'pengguna.mh';
}

