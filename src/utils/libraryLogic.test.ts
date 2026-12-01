import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLeaderboard,
  canAccessSection,
  canManageEbook,
  computeReadingPoints,
  deriveDefaultUsername,
  evaluateStudentAchievements,
  gradeQuizAttempt,
  isValidUsername,
  normalizeUsername,
} from './libraryLogic';
import type { Question, ReadingProgress, QuizAttempt, User, StudentProfile, ClassRoom } from '../types/library';

const sampleQuestions: Question[] = [
  {
    id: 'q1',
    quizId: 'quiz-1',
    type: 'multiple_choice',
    prompt: 'Apa rukun pertama dalam Islam?',
    options: ['Syahadat', 'Shalat', 'Zakat', 'Puasa'],
    correctAnswer: 'Syahadat',
    explanation: 'Syahadat adalah rukun Islam pertama.',
    points: 20,
    orderIndex: 1,
  },
  {
    id: 'q2',
    quizId: 'quiz-1',
    type: 'true_false',
    prompt: 'Zakat fitrah wajib ditunaikan sebelum shalat Idul Fitri.',
    options: ['Benar', 'Salah'],
    correctAnswer: 'Benar',
    explanation: 'Zakat fitrah ditunaikan di bulan Ramadan sebelum shalat Id.',
    points: 30,
    orderIndex: 2,
  },
  {
    id: 'q3',
    quizId: 'quiz-1',
    type: 'short_answer',
    prompt: 'Siapakah khalifah pertama setelah wafatnya Rasulullah SAW?',
    correctAnswer: 'Abu Bakar Ash-Shiddiq',
    acceptedAnswers: ['Abu Bakar', 'Abu Bakar As-Siddiq'],
    explanation: 'Abu Bakar Ash-Shiddiq adalah khalifah pertama Khulafaur Rasyidin.',
    points: 50,
    orderIndex: 3,
  },
];

test('gradeQuizAttempt grades multiple_choice, true_false, and short_answer accurately', () => {
  const perfect = gradeQuizAttempt(
    sampleQuestions,
    [
      { questionId: 'q1', answer: 'Syahadat' },
      { questionId: 'q2', answer: 'benar' },
      { questionId: 'q3', answer: '  abu bakar! ' },
    ],
    75
  );
  assert.equal(perfect.score, 100);
  assert.equal(perfect.correctCount, 3);
  assert.equal(perfect.passed, true);

  const partial = gradeQuizAttempt(
    sampleQuestions,
    [
      { questionId: 'q1', answer: 'Syahadat' },
      { questionId: 'q2', answer: 'Salah' },
      { questionId: 'q3', answer: 'Umar' },
    ],
    75
  );
  assert.equal(partial.score, 20);
  assert.equal(partial.correctCount, 1);
  assert.equal(partial.passed, false);
});

test('computeReadingPoints and evaluateStudentAchievements reward progress and quiz mastery', () => {
  const progress: ReadingProgress[] = [
    {
      id: 'rp1',
      userId: 's1',
      ebookId: 'b1',
      currentPage: 8,
      totalPages: 8,
      percentage: 100,
      pagesReadCount: 8,
      completed: true,
      lastReadAt: '2026-11-30T10:00:00Z',
      startedAt: '2026-11-29T10:00:00Z',
    },
    {
      id: 'rp2',
      userId: 's1',
      ebookId: 'b2',
      currentPage: 12,
      totalPages: 12,
      percentage: 100,
      pagesReadCount: 12,
      completed: true,
      lastReadAt: '2026-11-30T11:00:00Z',
      startedAt: '2026-11-29T11:00:00Z',
    },
  ];
  const attempts: QuizAttempt[] = [
    {
      id: 'qa1',
      quizId: 'quiz-1',
      userId: 's1',
      score: 95,
      earnedPoints: 95,
      maxPoints: 100,
      correctCount: 5,
      totalQuestions: 5,
      passed: true,
      durationSeconds: 180,
      submittedAt: '2026-11-30T12:00:00Z',
    },
  ];

  const points = computeReadingPoints(progress, attempts, 3);
  assert.equal(points, 8 * 5 + 40 + 12 * 5 + 40 + Math.round(95 * 0.6) + 25 + 30);

  const achievements = evaluateStudentAchievements({
    progressList: progress,
    attemptsList: attempts,
    notesList: [
      { id: 'n1', userId: 's1', ebookId: 'b1', pageNumber: 1, content: 'A', createdAt: '' },
      { id: 'n2', userId: 's1', ebookId: 'b1', pageNumber: 2, content: 'B', createdAt: '' },
      { id: 'n3', userId: 's1', ebookId: 'b2', pageNumber: 3, content: 'C', createdAt: '' },
    ],
    weeklyTargetPages: 20,
  });

  const byCode = new Map(achievements.map((a) => [a.code, a.unlocked]));
  assert.equal(byCode.get('PEMBACA_PEMULA'), true);
  assert.equal(byCode.get('PECINTA_ILMU'), true);
  assert.equal(byCode.get('JUARA_KUIS'), true);
  assert.equal(byCode.get('ISTIQAMAH_MINGGUAN'), true);
  assert.equal(byCode.get('PENCATAT_AKTIF'), true);
  assert.equal(byCode.get('KHATAM_3_BUKU'), false);
});

test('RBAC prevents cross-role access and restricts teacher book editing to authorized scope', () => {
  assert.equal(canAccessSection('siswa', 'student-dashboard'), true);
  assert.equal(canAccessSection('siswa', 'admin-users'), false);
  assert.equal(canAccessSection('siswa', 'teacher-upload'), false);
  assert.equal(canAccessSection('guru', 'teacher-ebooks'), true);
  assert.equal(canAccessSection('guru', 'admin-settings'), false);
  assert.equal(canAccessSection('admin', 'admin-settings'), true);

  const teacherProfile = {
    userId: 'guru-1',
    nip: '19800101',
    subjectIds: ['sub-fikih'],
    classIds: ['cls-1'],
    canUploadEbook: true,
    canCreateQuiz: true,
    canSendAnnouncement: true,
  };

  assert.equal(
    canManageEbook({ id: 'guru-1', role: 'guru' }, { uploadedBy: 'guru-1', subjectId: 'sub-mtk' }, teacherProfile),
    true
  );
  assert.equal(
    canManageEbook({ id: 'guru-1', role: 'guru' }, { uploadedBy: 'guru-2', subjectId: 'sub-mtk' }, teacherProfile),
    false
  );
  assert.equal(
    canManageEbook({ id: 'siswa-1', role: 'siswa' }, { uploadedBy: 'guru-1', subjectId: 'sub-fikih' }, null),
    false
  );
  assert.equal(
    canManageEbook({ id: 'admin-1', role: 'admin' }, { uploadedBy: 'guru-2', subjectId: 'sub-mtk' }, null),
    true
  );
});

test('buildLeaderboard sorts active students by descending points and assigns ranks', () => {
  const users: User[] = [
    { id: 's1', email: 'a@x', fullName: 'Aisyah', role: 'siswa', isActive: true, avatarColor: '#047857', createdAt: '' },
    { id: 's2', email: 'b@x', fullName: 'Rizki', role: 'siswa', isActive: true, avatarColor: '#047857', createdAt: '' },
    { id: 's3', email: 'c@x', fullName: 'Nonaktif', role: 'siswa', isActive: false, avatarColor: '#047857', createdAt: '' },
  ];
  const profiles: StudentProfile[] = [
    { userId: 's1', nisn: '001', classId: 'c1', weeklyTargetPages: 20, points: 0, streakDays: 2 },
    { userId: 's2', nisn: '002', classId: 'c1', weeklyTargetPages: 20, points: 0, streakDays: 4 },
  ];
  const classes: ClassRoom[] = [{ id: 'c1', name: 'XI IPA 1', gradeLevel: 'XI', major: 'IPA', academicYear: '2026/2027' }];
  const progress: ReadingProgress[] = [
    { id: 'p1', userId: 's2', ebookId: 'e1', currentPage: 10, totalPages: 10, percentage: 100, pagesReadCount: 10, completed: true, lastReadAt: '', startedAt: '' },
    { id: 'p2', userId: 's1', ebookId: 'e1', currentPage: 2, totalPages: 10, percentage: 20, pagesReadCount: 2, completed: false, lastReadAt: '', startedAt: '' },
  ];

  const board = buildLeaderboard({
    users,
    studentProfiles: profiles,
    classes,
    progressList: progress,
    attemptsList: [],
    notesList: [],
  });

  assert.equal(board.length, 2);
  assert.equal(board[0].fullName, 'Rizki');
  assert.equal(board[0].rank, 1);
  assert.equal(board[1].fullName, 'Aisyah');
  assert.equal(board[1].rank, 2);
});

test('username helpers normalize, validate, and derive clean default usernames', () => {
  assert.equal(normalizeUsername('  @Aisyah.Hidayah  '), 'aisyah.hidayah');
  assert.equal(normalizeUsername('Ust Ahmad!@#'), 'ust.ahmad');
  assert.equal(isValidUsername('aisyah.hidayah'), true);
  assert.equal(isValidUsername('ab'), false);
  assert.equal(isValidUsername('bad user!'), false);
  assert.equal(
    deriveDefaultUsername('rizki.pratama@siswa.mafatihulhuda.sch.id', 'Muhammad Rizki'),
    'rizki.pratama'
  );
  assert.equal(deriveDefaultUsername('x@y.com', 'Siti Rahmawati'), 'siti.rahmawati');
});

