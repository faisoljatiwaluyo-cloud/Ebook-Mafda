export type UserRole = 'siswa' | 'guru' | 'admin';

export interface User {
  id: string;
  username?: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  avatarColor: string;
  phone?: string;
  createdAt: string;
  lastLoginAt?: string;
  passwordUpdatedAt?: string;
}

export interface StudentProfile {
  userId: string;
  nisn: string;
  classId: string;
  weeklyTargetPages: number;
  points: number;
  streakDays: number;
}

export interface TeacherProfile {
  userId: string;
  nip: string;
  subjectIds: string[];
  classIds: string[];
  canUploadEbook: boolean;
  canCreateQuiz: boolean;
  canSendAnnouncement: boolean;
}

export interface ClassRoom {
  id: string;
  name: string;
  gradeLevel: 'X' | 'XI' | 'XII';
  major: 'IPA' | 'IPS' | 'Keagamaan';
  academicYear: string;
  homeroomTeacher?: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  group: 'PAI & Bahasa Arab' | 'MIPA' | 'IPS & Humaniora' | 'Bahasa & Literasi';
  description: string;
}

export interface EbookCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface TocItem {
  title: string;
  page: number;
}

export type ModerationStatus = 'approved' | 'pending' | 'rejected';

export interface Ebook {
  id: string;
  title: string;
  author: string;
  subjectId: string;
  categoryId: string;
  classId: string;
  semester: 'Ganjil' | 'Genap';
  publishYear: number;
  description: string;
  coverUrl: string;
  coverAccent: string;
  pdfFilename: string;
  totalPages: number;
  tableOfContents: TocItem[];
  uploadedBy: string;
  status: ModerationStatus;
  moderationNote?: string;
  readCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingProgress {
  id: string;
  userId: string;
  ebookId: string;
  currentPage: number;
  totalPages: number;
  percentage: number;
  pagesReadCount: number;
  completed: boolean;
  lastReadAt: string;
  startedAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  ebookId: string;
  pageNumber: number;
  label: string;
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  ebookId: string;
  createdAt: string;
}

export interface ReadingNote {
  id: string;
  userId: string;
  ebookId: string;
  pageNumber: number;
  content: string;
  highlightText?: string;
  highlightColor?: 'emerald' | 'amber' | 'sky';
  createdAt: string;
}

export type QuestionType = 'multiple_choice' | 'true_false' | 'short_answer';

export interface Question {
  id: string;
  quizId: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
  points: number;
  orderIndex: number;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  ebookId: string;
  subjectId: string;
  classId: string;
  timeLimitMinutes: number;
  passingScore: number;
  isPublished: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAnswer {
  id: string;
  attemptId: string;
  questionId: string;
  submittedAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  score: number;
  earnedPoints: number;
  maxPoints: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  durationSeconds: number;
  submittedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  targetClassId: string; // 'all' or classId
  priority: 'normal' | 'penting';
  createdAt: string;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  pointsReward: number;
  iconName: string;
  unlocked: boolean;
  unlockedAt?: string;
  progressText: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  targetType: string;
  targetId?: string;
  details: string;
  createdAt: string;
}

export interface SchoolSettings {
  id: string;
  schoolName: string;
  appName: string;
  tagline: string;
  npsn: string;
  accreditation: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  principalName: string;
  logoUrl: string;
  publicCatalogEnabled: boolean;
  academicYear: string;
  updatedAt: string;
}

export interface LibraryDatabase {
  users: (User & { passwordHash?: string; passwordSalt?: string })[];
  student_profiles: StudentProfile[];
  teacher_profiles: TeacherProfile[];
  classes: ClassRoom[];
  subjects: Subject[];
  ebook_categories: EbookCategory[];
  ebooks: Ebook[];
  reading_progress: ReadingProgress[];
  bookmarks: Bookmark[];
  favorites: Favorite[];
  reading_notes: ReadingNote[];
  quizzes: Quiz[];
  questions: Question[];
  quiz_attempts: QuizAttempt[];
  quiz_answers: QuizAnswer[];
  announcements: Announcement[];
  achievements: { id: string; userId: string; code: string; unlockedAt: string }[];
  activity_logs: ActivityLog[];
  school_settings: SchoolSettings;
  adminClaimed: boolean;
}

export interface SafeUser extends User {
  studentProfile?: StudentProfile | null;
  teacherProfile?: TeacherProfile | null;
  className?: string;
}

export interface LeaderboardEntry {
  userId: string;
  fullName: string;
  className: string;
  points: number;
  booksCompleted: number;
  quizzesPassed: number;
  avgQuizScore: number;
  rank: number;
}

export interface AnalyticsSummary {
  totalActiveStudents: number;
  totalTeachers: number;
  totalEbooks: number;
  approvedEbooks: number;
  pendingEbooks: number;
  totalBooksRead: number;
  totalCompletedReads: number;
  completionRatePercent: number;
  averageQuizScore: number;
  totalQuizAttempts: number;
  popularBooks: { id: string; title: string; subjectName: string; readCount: number }[];
  topSubjects: { id: string; name: string; reads: number; books: number }[];
  topStudents: LeaderboardEntry[];
  weeklyActivity: { label: string; pembaca: number; kuis: number; halaman: number }[];
  monthlyActivity: { label: string; pembaca: number; kuis: number }[];
}
