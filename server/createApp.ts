import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  calculateAnalyticsSummary,
  canManageEbook,
  computeReadingPoints,
  deriveDefaultUsername,
  evaluateStudentAchievements,
  gradeQuizAttempt,
  isValidUsername,
  normalizeUsername,
} from '../src/utils/libraryLogic.ts';
import type {
  Announcement,
  Bookmark,
  ClassRoom,
  Ebook,
  EbookCategory,
  Question,
  Quiz,
  ReadingNote,
  SafeUser,
  Subject,
  UserRole,
} from '../src/types/library.ts';
import { hashPassword, verifyPassword } from './seedData.ts';
import {
  createPasswordResetToken,
  ensureSamplePdfByFilename,
  getDb,
  initializeStore,
  logActivity,
  MEDIA_DIR,
  PDF_DIR,
  saveDb,
  signSessionToken,
  toSafeUser,
  verifyPasswordResetToken,
  verifySessionToken,
} from './store.ts';

interface AuthRequest extends Request {
  authUser?: SafeUser;
}

const ADMIN_BOOTSTRAP_EMAIL = 'faisoljatiwaluyo@gmail.com';

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function resolveConfinedPath(baseDir: string, filename: string): string | null {
  const safeBase = path.basename(filename);
  if (!safeBase || safeBase.includes('..') || safeBase.includes('/') || safeBase.includes('\\')) {
    return null;
  }
  const resolved = path.resolve(baseDir, safeBase);
  if (!resolved.startsWith(path.resolve(baseDir) + path.sep)) {
    return null;
  }
  return resolved;
}

function isPdfBuffer(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

function generateTemporaryPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 8; i += 1) {
    suffix += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return `MH-${suffix}`;
}

function isImageBuffer(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 8) return null;
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: '.png', mime: 'image/png' };
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // WebP
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

function attachOptionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const payload = verifySessionToken(token);
    if (payload) {
      const db = getDb();
      const user = toSafeUser(db, payload.userId);
      if (user && user.isActive) {
        req.authUser = user;
      }
    }
  }
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  attachOptionalAuth(req, res, () => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' });
    }
    next();
  });
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    requireAuth(req, res, () => {
      if (!req.authUser || !roles.includes(req.authUser.role)) {
        return res.status(403).json({ error: 'Anda tidak memiliki hak akses untuk operasi ini.' });
      }
      next();
    });
  };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', async (_req, _res, next) => {
    try {
      await initializeStore();
      next();
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // 1. PUBLIC & AUTHENTICATION ROUTES
  // =========================================================================

  app.get('/api/public/bootstrap', (_req, res) => {
    const db = getDb();
    const approvedBooks = db.ebooks.filter((e) => e.status === 'approved');
    res.json({
      settings: db.school_settings,
      adminClaimed: db.adminClaimed || Boolean(process.env.INITIAL_ADMIN_PASSWORD?.trim()),
      stats: {
        totalStudents: db.users.filter((u) => u.role === 'siswa' && u.isActive).length,
        totalTeachers: db.users.filter((u) => u.role === 'guru' && u.isActive).length,
        totalEbooks: approvedBooks.length,
        totalSubjects: db.subjects.length,
        totalQuizzes: db.quizzes.filter((q) => q.isPublished).length,
      },
      subjects: db.subjects,
      classes: db.classes,
      categories: db.ebook_categories,
      publicEbooks: db.school_settings.publicCatalogEnabled ? approvedBooks : [],
    });
  });

  app.get('/api/auth/status', (_req, res) => {
    const db = getDb();
    const demoAccounts = db.users
      .filter((u) => u.role !== 'admin' && u.isActive)
      .slice(0, 6)
      .map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        role: u.role,
        className:
          u.role === 'siswa'
            ? db.classes.find(
                (c) => c.id === db.student_profiles.find((p) => p.userId === u.id)?.classId
              )?.name
            : 'Pengajar Madrasah',
      }));
    res.json({
      adminClaimed: db.adminClaimed || Boolean(process.env.INITIAL_ADMIN_PASSWORD?.trim()),
      adminEmail: 'admin@mafatihulhuda.sch.id',
      demoAccounts,
    });
  });

  // Secure one-time initial Admin setup (never uses hardcoded password)
  app.post('/api/auth/setup-admin', (req, res) => {
    const db = getDb();
    if (db.adminClaimed || process.env.INITIAL_ADMIN_PASSWORD?.trim()) {
      return res.status(409).json({
        error: 'Akun Administrator awal sudah dikonfigurasi. Silakan login menggunakan kata sandi Anda.',
      });
    }

    const { password, fullName, email } = req.body as {
      password?: string;
      fullName?: string;
      email?: string;
    };

    if (!password || typeof password !== 'string' || password.trim().length < 8) {
      return res.status(400).json({ error: 'Kata sandi administrator minimal 8 karakter.' });
    }

    const admin = db.users.find((u) => u.role === 'admin');
    if (!admin) {
      return res.status(500).json({ error: 'Akun administrator tidak ditemukan.' });
    }

    const { hash, salt } = hashPassword(password.trim());
    admin.passwordHash = hash;
    admin.passwordSalt = salt;
    if (fullName && fullName.trim().length >= 3) {
      admin.fullName = fullName.trim().slice(0, 120);
    }
    if (email && email.includes('@')) {
      admin.email = email.trim().toLowerCase().slice(0, 180);
    }
    admin.lastLoginAt = new Date().toISOString();
    db.adminClaimed = true;
    saveDb();

    logActivity({
      userId: admin.id,
      userName: admin.fullName,
      userRole: 'admin',
      action: 'CLAIM_INITIAL_ADMIN',
      targetType: 'user',
      targetId: admin.id,
      details: 'Aktivasi dan penetapan kata sandi awal akun Administrator',
    });

    const token = signSessionToken(admin.id, 'admin');
    res.json({ token, user: toSafeUser(db, admin.id) });
  });

  // Standard email/NISN/NIP + password login
  app.post('/api/auth/login', (req, res) => {
    const db = getDb();
    const { identifier, password } = req.body as { identifier?: string; password?: string };
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Username/Email/NISN/NIP dan kata sandi wajib diisi.' });
    }

    const key = identifier.trim().toLowerCase();
    const keyNoAt = key.replace(/^@+/, '');
    let user = db.users.find(
      (u) =>
        u.email.toLowerCase() === key ||
        (u.username && u.username.toLowerCase() === keyNoAt)
    );

    if (!user) {
      const sp = db.student_profiles.find((p) => p.nisn.toLowerCase() === key);
      if (sp) user = db.users.find((u) => u.id === sp.userId);
    }
    if (!user) {
      const tp = db.teacher_profiles.find((p) => p.nip.toLowerCase() === key);
      if (tp) user = db.users.find((u) => u.id === tp.userId);
    }

    if (!user) {
      return res.status(401).json({ error: 'Akun tidak ditemukan atau kredensial salah.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh Administrator.' });
    }

    // If admin and env INITIAL_ADMIN_PASSWORD is set, verify against it first
    const envAdminPass = process.env.INITIAL_ADMIN_PASSWORD?.trim();
    let valid = false;
    if (user.role === 'admin' && envAdminPass) {
      const a = Buffer.from(password.trim());
      const b = Buffer.from(envAdminPass);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (user.passwordHash && user.passwordSalt) {
      valid = verifyPassword(password, user.passwordHash, user.passwordSalt);
    } else if (user.role === 'admin' && !db.adminClaimed) {
      return res.status(400).json({
        error: 'Akun Administrator belum diaktivasi. Silakan gunakan tab Aktivasi Admin Awal.',
      });
    }

    if (!valid) {
      return res.status(401).json({ error: 'Kata sandi yang dimasukkan tidak sesuai.' });
    }

    user.lastLoginAt = new Date().toISOString();
    saveDb();

    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'LOGIN',
      targetType: 'session',
      details: `${user.fullName} masuk ke platform sebagai ${user.role}`,
    });

    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: toSafeUser(db, user.id) });
  });

  // Demo quick login strictly for non-admin demo accounts (Siswa & Guru) for testing
  app.post('/api/auth/demo-login', (req, res) => {
    const db = getDb();
    const { userId } = req.body as { userId?: string };
    const user = db.users.find((u) => u.id === userId && u.role !== 'admin' && u.isActive);
    if (!user) {
      return res.status(404).json({ error: 'Akun demo tidak tersedia.' });
    }
    user.lastLoginAt = new Date().toISOString();
    saveDb();
    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'DEMO_LOGIN',
      targetType: 'session',
      details: `Masuk menggunakan akun pengujian ${user.role}: ${user.fullName}`,
    });
    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: toSafeUser(db, user.id) });
  });

  // Firebase Google Sign-In bridge (auto-recognizes bootstrapped admin email)
  app.post('/api/auth/firebase-login', (req, res) => {
    const db = getDb();
    const { email, fullName, emailVerified } = req.body as {
      uid?: string;
      email?: string;
      fullName?: string;
      emailVerified?: boolean;
    };

    if (!email || !emailVerified) {
      return res.status(400).json({ error: 'Akun Google harus memiliki email yang terverifikasi.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user && normalizedEmail === ADMIN_BOOTSTRAP_EMAIL) {
      user = db.users.find((u) => u.role === 'admin');
    }

    if (!user) {
      const newId = `usr-g-${crypto.randomUUID().slice(0, 8)}`;
      user = {
        id: newId,
        email: normalizedEmail,
        fullName: (fullName || normalizedEmail.split('@')[0]).slice(0, 120),
        role: 'siswa',
        isActive: true,
        avatarColor: '#059669',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      };
      db.users.push(user);
      db.student_profiles.push({
        userId: newId,
        nisn: `009${String(Math.floor(1000000 + Math.random() * 8999999))}`,
        classId: db.classes[0]?.id || 'cls-x-ipa-1',
        weeklyTargetPages: 20,
        points: 0,
        streakDays: 1,
      });
      saveDb();
    } else {
      if (!user.isActive) {
        return res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh Administrator.' });
      }
      user.lastLoginAt = new Date().toISOString();
      saveDb();
    }

    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'GOOGLE_LOGIN',
      targetType: 'session',
      details: `${user.fullName} masuk menggunakan Google Sign-In`,
    });

    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: toSafeUser(db, user.id) });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const db = getDb();
    const { email } = req.body as { email?: string };
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Masukkan alamat email akun Anda.' });
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return res.status(404).json({ error: 'Email tidak terdaftar pada sistem perpustakaan madrasah.' });
    }
    if (user.role === 'admin' && process.env.INITIAL_ADMIN_PASSWORD?.trim()) {
      return res.status(403).json({
        error: 'Kata sandi admin dikelola melalui konfigurasi server (INITIAL_ADMIN_PASSWORD).',
      });
    }
    const resetCode = createPasswordResetToken(user.email);
    res.json({
      message: 'Kode verifikasi pemulihan kata sandi telah dibuat. Gunakan kode di bawah untuk mengatur ulang sandi (simulasi notifikasi madrasah).',
      previewCode: resetCode,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const db = getDb();
    const { email, code, newPassword } = req.body as {
      email?: string;
      code?: string;
      newPassword?: string;
    };
    if (!email || !code || !newPassword || newPassword.trim().length < 6) {
      return res.status(400).json({ error: 'Lengkapi email, kode verifikasi, dan sandi baru (minimal 6 karakter).' });
    }
    if (!verifyPasswordResetToken(email, code)) {
      return res.status(400).json({ error: 'Kode verifikasi tidak valid atau sudah kedaluwarsa.' });
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    }
    const { hash, salt } = hashPassword(newPassword.trim());
    user.passwordHash = hash;
    user.passwordSalt = salt;
    saveDb();
    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'RESET_PASSWORD',
      targetType: 'user',
      targetId: user.id,
      details: 'Memperbarui kata sandi melalui fitur lupa password',
    });
    res.json({ message: 'Kata sandi berhasil diperbarui. Silakan login kembali.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.authUser });
  });

  app.patch('/api/profile', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const me = db.users.find((u) => u.id === req.authUser!.id);
    if (!me) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });

    const { fullName, phone, weeklyTargetPages, currentPassword, newPassword } = req.body as {
      fullName?: string;
      phone?: string;
      weeklyTargetPages?: number;
      currentPassword?: string;
      newPassword?: string;
    };

    if (fullName && fullName.trim().length >= 2) {
      me.fullName = fullName.trim().slice(0, 120);
    }
    if (typeof phone === 'string') {
      me.phone = phone.trim().slice(0, 32);
    }
    if (me.role === 'siswa' && typeof weeklyTargetPages === 'number' && weeklyTargetPages >= 5 && weeklyTargetPages <= 200) {
      const sp = db.student_profiles.find((p) => p.userId === me.id);
      if (sp) sp.weeklyTargetPages = Math.round(weeklyTargetPages);
    }
    if (newPassword) {
      if (newPassword.trim().length < 6) {
        return res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      }
      if (me.passwordHash && me.passwordSalt) {
        if (!currentPassword || !verifyPassword(currentPassword, me.passwordHash, me.passwordSalt)) {
          return res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
        }
      }
      const { hash, salt } = hashPassword(newPassword.trim());
      me.passwordHash = hash;
      me.passwordSalt = salt;
    }

    saveDb();
    res.json({ user: toSafeUser(db, me.id) });
  });

  // =========================================================================
  // 2. REFERENCE METADATA & E-BOOK CATALOG + PROTECTED PDF STREAMING
  // =========================================================================

  app.get('/api/meta', requireAuth, (_req, res) => {
    const db = getDb();
    res.json({
      classes: db.classes,
      subjects: db.subjects,
      categories: db.ebook_categories,
      settings: db.school_settings,
    });
  });

  // Single atomic workspace payload (reduces 6-8 parallel serverless calls on login to 1)
  app.get('/api/workspace', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;

    let ebooks = [...db.ebooks];
    if (user.role === 'siswa') {
      ebooks = ebooks.filter((e) => e.status === 'approved');
    } else if (user.role === 'guru') {
      ebooks = ebooks.filter((e) => e.status === 'approved' || e.uploadedBy === user.id);
    }

    let rawQuizzes = [...db.quizzes];
    if (user.role === 'siswa') {
      rawQuizzes = rawQuizzes.filter((q) => q.isPublished);
    }
    const quizzes = rawQuizzes.map((q) => ({
      ...q,
      questionCount: db.questions.filter((item) => item.quizId === q.id).length,
      ebookTitle: db.ebooks.find((e) => e.id === q.ebookId)?.title ?? '-',
      subjectName: db.subjects.find((s) => s.id === q.subjectId)?.name ?? '-',
      className: db.classes.find((c) => c.id === q.classId)?.name ?? 'Semua Kelas',
      attemptCount: db.quiz_attempts.filter((a) => a.quizId === q.id).length,
    }));

    let rawAttempts = [...db.quiz_attempts];
    if (user.role === 'siswa') {
      rawAttempts = rawAttempts.filter((a) => a.userId === user.id);
    }
    const attempts = rawAttempts.map((a) => {
      const student = db.users.find((u) => u.id === a.userId);
      const sp = db.student_profiles.find((p) => p.userId === a.userId);
      const quiz = db.quizzes.find((q) => q.id === a.quizId);
      return {
        ...a,
        studentName: student?.fullName ?? 'Siswa',
        className: sp ? db.classes.find((c) => c.id === sp.classId)?.name ?? '-' : '-',
        quizTitle: quiz?.title ?? 'Kuis',
        subjectName: quiz ? db.subjects.find((s) => s.id === quiz.subjectId)?.name ?? '-' : '-',
      };
    });

    let announcements = [...db.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (user.role === 'siswa') {
      const cls = user.studentProfile?.classId;
      announcements = announcements.filter((a) => a.targetClassId === 'all' || a.targetClassId === cls);
    }

    const analytics = calculateAnalyticsSummary({
      users: db.users,
      studentProfiles: db.student_profiles,
      classes: db.classes,
      subjects: db.subjects,
      ebooks: db.ebooks,
      readingProgress: db.reading_progress,
      quizAttempts: db.quiz_attempts,
      readingNotes: db.reading_notes,
    });

    if (user.role === 'siswa') {
      const myProgress = db.reading_progress
        .filter((p) => p.userId === user.id)
        .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt));
      const myFavorites = db.favorites.filter((f) => f.userId === user.id);
      const myBookmarks = db.bookmarks.filter((b) => b.userId === user.id);
      const myNotes = db.reading_notes.filter((n) => n.userId === user.id);
      const myAttempts = db.quiz_attempts
        .filter((a) => a.userId === user.id)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      const points = computeReadingPoints(myProgress, myAttempts, myNotes.length);
      const weeklyTarget = user.studentProfile?.weeklyTargetPages ?? 25;
      const totalPagesRead = myProgress.reduce((acc, p) => acc + p.pagesReadCount, 0);
      const achievements = evaluateStudentAchievements({
        progressList: myProgress,
        attemptsList: myAttempts,
        notesList: myNotes,
        weeklyTargetPages: weeklyTarget,
      });

      return res.json({
        classes: db.classes,
        subjects: db.subjects,
        categories: db.ebook_categories,
        settings: db.school_settings,
        ebooks,
        quizzes,
        attempts,
        announcements,
        studentDashboard: {
          points,
          weeklyTargetPages: weeklyTarget,
          totalPagesRead,
          booksCompleted: myProgress.filter((p) => p.completed).length,
          progress: myProgress,
          favorites: myFavorites,
          bookmarks: myBookmarks,
          notes: myNotes,
          attempts: myAttempts,
          achievements,
          leaderboard: analytics.topStudents,
          announcements,
        },
      });
    }

    const studentMonitoring = db.users
      .filter((u) => u.role === 'siswa')
      .map((u) => {
        const sp = db.student_profiles.find((p) => p.userId === u.id);
        const prog = db.reading_progress.filter((p) => p.userId === u.id);
        const att = db.quiz_attempts.filter((a) => a.userId === u.id);
        const notes = db.reading_notes.filter((n) => n.userId === u.id);
        return {
          userId: u.id,
          fullName: u.fullName,
          email: u.email,
          nisn: sp?.nisn ?? '-',
          classId: sp?.classId ?? '',
          className: sp ? db.classes.find((c) => c.id === sp.classId)?.name ?? '-' : '-',
          isActive: u.isActive,
          booksStarted: prog.length,
          booksCompleted: prog.filter((p) => p.completed).length,
          pagesRead: prog.reduce((acc, p) => acc + p.pagesReadCount, 0),
          quizzesTaken: att.length,
          avgQuizScore: att.length > 0 ? Math.round(att.reduce((acc, a) => acc + a.score, 0) / att.length) : 0,
          points: computeReadingPoints(prog, att, notes.length),
          lastActiveAt: u.lastLoginAt || u.createdAt,
        };
      });

    if (user.role === 'admin') {
      const users = db.users.map((u) => toSafeUser(db, u.id)).filter(Boolean);
      return res.json({
        classes: db.classes,
        subjects: db.subjects,
        categories: db.ebook_categories,
        settings: db.school_settings,
        ebooks,
        quizzes,
        attempts,
        announcements,
        analytics,
        studentMonitoring,
        users,
        logs: db.activity_logs,
      });
    }

    return res.json({
      classes: db.classes,
      subjects: db.subjects,
      categories: db.ebook_categories,
      settings: db.school_settings,
      ebooks,
      quizzes,
      attempts,
      announcements,
      analytics,
      studentMonitoring,
    });
  });

  app.get('/api/ebooks', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    let list = [...db.ebooks];

    if (user.role === 'siswa') {
      list = list.filter((e) => e.status === 'approved');
    } else if (user.role === 'guru') {
      list = list.filter((e) => e.status === 'approved' || e.uploadedBy === user.id);
    }

    const q = String(req.query.q || '').trim().toLowerCase();
    const subjectId = String(req.query.subjectId || '');
    const classId = String(req.query.classId || '');
    const categoryId = String(req.query.categoryId || '');

    if (q) {
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.author.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q)
      );
    }
    if (subjectId && subjectId !== 'all') list = list.filter((e) => e.subjectId === subjectId);
    if (classId && classId !== 'all') list = list.filter((e) => e.classId === classId);
    if (categoryId && categoryId !== 'all') list = list.filter((e) => e.categoryId === categoryId);

    res.json({ ebooks: list });
  });

  app.get('/api/ebooks/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const ebook = db.ebooks.find((e) => e.id === req.params.id);
    if (!ebook) return res.status(404).json({ error: 'E-Book tidak ditemukan.' });
    if (user.role === 'siswa' && ebook.status !== 'approved') {
      return res.status(403).json({ error: 'E-Book ini belum disetujui untuk diakses siswa.' });
    }

    const progress = db.reading_progress.find((p) => p.userId === user.id && p.ebookId === ebook.id) ?? null;
    const bookmarks = db.bookmarks.filter((b) => b.userId === user.id && b.ebookId === ebook.id);
    const notes = db.reading_notes.filter((n) => n.userId === user.id && n.ebookId === ebook.id);
    const isFavorite = db.favorites.some((f) => f.userId === user.id && f.ebookId === ebook.id);
    const relatedQuizzes = db.quizzes.filter((q) => q.ebookId === ebook.id && (q.isPublished || user.role !== 'siswa'));
    const recommended = db.ebooks
      .filter((e) => e.id !== ebook.id && e.status === 'approved' && (e.subjectId === ebook.subjectId || e.classId === ebook.classId))
      .slice(0, 4);

    res.json({ ebook, progress, bookmarks, notes, isFavorite, relatedQuizzes, recommended });
  });

  // Protected PDF stream (authenticated & role-checked)
  app.get('/api/files/pdf/:id', requireAuth, async (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const ebook = db.ebooks.find((e) => e.id === req.params.id);
    if (!ebook) return res.status(404).json({ error: 'Dokumen PDF tidak ditemukan.' });
    if (user.role === 'siswa' && ebook.status !== 'approved') {
      return res.status(403).json({ error: 'Anda tidak memiliki izin mengakses dokumen ini.' });
    }
    if (user.role === 'guru' && ebook.status !== 'approved' && ebook.uploadedBy !== user.id) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin mengakses dokumen ini.' });
    }

    const resolved = resolveConfinedPath(PDF_DIR, ebook.pdfFilename);
    if (!resolved) {
      return res.status(404).json({ error: 'File PDF tidak tersedia di penyimpanan.' });
    }

    if (!fs.existsSync(resolved)) {
      try {
        await ensureSamplePdfByFilename(ebook.pdfFilename);
      } catch (err) {
        console.error('Gagal menyiapkan file PDF contoh:', err);
      }
    }

    if (!fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'File PDF tidak tersedia di penyimpanan.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${path.basename(resolved)}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    fs.createReadStream(resolved).pipe(res);
  });

  // Safe uploaded media (logo & book covers)
  app.get('/api/files/media/:filename', (req, res) => {
    const resolved = resolveConfinedPath(MEDIA_DIR, req.params.filename);
    if (!resolved || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'File gambar tidak ditemukan.' });
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    fs.createReadStream(resolved).pipe(res);
  });

  // Upload new E-Book (Guru with permission or Admin)
  app.post(
    '/api/ebooks',
    requireRole('guru', 'admin'),
    pdfUpload.fields([
      { name: 'pdfFile', maxCount: 1 },
      { name: 'coverFile', maxCount: 1 },
    ]),
    (req: AuthRequest, res) => {
      const db = getDb();
      const user = req.authUser!;

      if (user.role === 'guru' && !user.teacherProfile?.canUploadEbook) {
        return res.status(403).json({ error: 'Kewenangan unggah e-book Anda belum diaktifkan oleh Admin.' });
      }

      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const pdfFile = files?.pdfFile?.[0];
      const coverFile = files?.coverFile?.[0];

      const {
        title,
        author,
        subjectId,
        categoryId,
        classId,
        semester,
        publishYear,
        description,
        totalPages,
        tocJson,
      } = req.body as Record<string, string>;

      if (!title?.trim() || !author?.trim() || !subjectId || !classId) {
        return res.status(400).json({ error: 'Judul, penulis, mata pelajaran, dan kelas wajib diisi.' });
      }
      if (!pdfFile) {
        return res.status(400).json({ error: 'File PDF e-book wajib diunggah.' });
      }
      if (!isPdfBuffer(pdfFile.buffer)) {
        return res.status(400).json({ error: 'File yang diunggah harus berupa dokumen PDF yang valid.' });
      }

      const ebookId = `ebk-${crypto.randomUUID().slice(0, 8)}`;
      const pdfFilename = `${ebookId}.pdf`;
      const pdfPath = resolveConfinedPath(PDF_DIR, pdfFilename);
      if (!pdfPath) return res.status(400).json({ error: 'Nama file tidak valid.' });
      fs.writeFileSync(pdfPath, pdfFile.buffer);

      let coverUrl = '';
      if (coverFile) {
        const imgInfo = isImageBuffer(coverFile.buffer);
        if (!imgInfo) {
          return res.status(400).json({ error: 'Cover harus berupa gambar PNG, JPG, atau WebP yang valid.' });
        }
        const coverName = `cover-${ebookId}${imgInfo.ext}`;
        const coverPath = resolveConfinedPath(MEDIA_DIR, coverName);
        if (coverPath) {
          fs.writeFileSync(coverPath, coverFile.buffer);
          coverUrl = `/api/files/media/${coverName}`;
        }
      }

      let toc = [{ title: 'Halaman Utama', page: 1 }];
      if (tocJson) {
        try {
          const parsed = JSON.parse(tocJson);
          if (Array.isArray(parsed) && parsed.length > 0) {
            toc = parsed
              .filter((item) => item && typeof item.title === 'string' && Number(item.page) >= 1)
              .map((item) => ({ title: String(item.title).slice(0, 120), page: Math.max(1, Number(item.page)) }));
          }
        } catch {
          // use default TOC
        }
      }

      const now = new Date().toISOString();
      const newBook: Ebook = {
        id: ebookId,
        title: title.trim().slice(0, 160),
        author: author.trim().slice(0, 120),
        subjectId,
        categoryId: categoryId || db.ebook_categories[0]?.id || 'cat-pai',
        classId,
        semester: semester === 'Genap' ? 'Genap' : 'Ganjil',
        publishYear: Math.max(2000, Math.min(2035, Number(publishYear) || new Date().getFullYear())),
        description: (description || '').trim().slice(0, 1500),
        coverUrl,
        coverAccent: '#047857',
        pdfFilename,
        totalPages: Math.max(1, Math.min(2000, Number(totalPages) || 6)),
        tableOfContents: toc,
        uploadedBy: user.id,
        status: user.role === 'admin' ? 'approved' : 'pending',
        readCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      db.ebooks.unshift(newBook);
      saveDb();

      logActivity({
        userId: user.id,
        userName: user.fullName,
        userRole: user.role,
        action: 'UPLOAD_EBOOK',
        targetType: 'ebook',
        targetId: newBook.id,
        details: `Mengunggah e-book "${newBook.title}" (${newBook.status})`,
      });

      res.status(201).json({ ebook: newBook });
    }
  );

  // Edit E-Book
  app.put('/api/ebooks/:id', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const ebook = db.ebooks.find((e) => e.id === req.params.id);
    if (!ebook) return res.status(404).json({ error: 'E-Book tidak ditemukan.' });

    if (!canManageEbook(user, ebook, user.teacherProfile)) {
      return res.status(403).json({ error: 'Anda tidak memiliki kewenangan mengubah e-book ini.' });
    }

    const { title, author, subjectId, categoryId, classId, semester, publishYear, description } = req.body as Partial<Ebook>;
    if (title?.trim()) ebook.title = title.trim().slice(0, 160);
    if (author?.trim()) ebook.author = author.trim().slice(0, 120);
    if (subjectId) ebook.subjectId = subjectId;
    if (categoryId) ebook.categoryId = categoryId;
    if (classId) ebook.classId = classId;
    if (semester === 'Ganjil' || semester === 'Genap') ebook.semester = semester;
    if (publishYear) ebook.publishYear = Math.max(2000, Math.min(2035, Number(publishYear)));
    if (typeof description === 'string') ebook.description = description.trim().slice(0, 1500);
    ebook.updatedAt = new Date().toISOString();
    saveDb();

    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'UPDATE_EBOOK',
      targetType: 'ebook',
      targetId: ebook.id,
      details: `Memperbarui informasi e-book "${ebook.title}"`,
    });

    res.json({ ebook });
  });

  // Delete E-Book
  app.delete('/api/ebooks/:id', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const idx = db.ebooks.findIndex((e) => e.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'E-Book tidak ditemukan.' });
    const ebook = db.ebooks[idx];

    if (!canManageEbook(user, ebook, user.teacherProfile)) {
      return res.status(403).json({ error: 'Anda tidak memiliki kewenangan menghapus e-book ini.' });
    }

    db.ebooks.splice(idx, 1);
    db.reading_progress = db.reading_progress.filter((p) => p.ebookId !== ebook.id);
    db.bookmarks = db.bookmarks.filter((b) => b.ebookId !== ebook.id);
    db.favorites = db.favorites.filter((f) => f.ebookId !== ebook.id);
    db.reading_notes = db.reading_notes.filter((n) => n.ebookId !== ebook.id);
    saveDb();

    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'DELETE_EBOOK',
      targetType: 'ebook',
      targetId: ebook.id,
      details: `Menghapus e-book "${ebook.title}"`,
    });

    res.json({ deleted: true });
  });

  // Admin Moderation of Teacher E-Books
  app.patch('/api/ebooks/:id/moderate', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const ebook = db.ebooks.find((e) => e.id === req.params.id);
    if (!ebook) return res.status(404).json({ error: 'E-Book tidak ditemukan.' });

    const { status, moderationNote } = req.body as { status?: Ebook['status']; moderationNote?: string };
    if (status !== 'approved' && status !== 'pending' && status !== 'rejected') {
      return res.status(400).json({ error: 'Status moderasi tidak valid.' });
    }

    ebook.status = status;
    ebook.moderationNote = (moderationNote || '').trim().slice(0, 300);
    ebook.updatedAt = new Date().toISOString();
    saveDb();

    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: 'admin',
      action: 'MODERATE_EBOOK',
      targetType: 'ebook',
      targetId: ebook.id,
      details: `Mengubah status moderasi "${ebook.title}" menjadi ${status}`,
    });

    res.json({ ebook });
  });

  // =========================================================================
  // 3. STUDENT INTERACTIVE READING, BOOKMARKS, FAVORITES, NOTES, DASHBOARD
  // =========================================================================

  app.get('/api/student/dashboard', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const myProgress = db.reading_progress
      .filter((p) => p.userId === user.id)
      .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt));
    const myFavorites = db.favorites.filter((f) => f.userId === user.id);
    const myBookmarks = db.bookmarks.filter((b) => b.userId === user.id);
    const myNotes = db.reading_notes.filter((n) => n.userId === user.id);
    const myAttempts = db.quiz_attempts
      .filter((a) => a.userId === user.id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

    const points = computeReadingPoints(myProgress, myAttempts, myNotes.length);
    const weeklyTarget = user.studentProfile?.weeklyTargetPages ?? 25;
    const totalPagesRead = myProgress.reduce((acc, p) => acc + p.pagesReadCount, 0);
    const achievements = evaluateStudentAchievements({
      progressList: myProgress,
      attemptsList: myAttempts,
      notesList: myNotes,
      weeklyTargetPages: weeklyTarget,
    });

    const analytics = calculateAnalyticsSummary({
      users: db.users,
      studentProfiles: db.student_profiles,
      classes: db.classes,
      subjects: db.subjects,
      ebooks: db.ebooks,
      readingProgress: db.reading_progress,
      quizAttempts: db.quiz_attempts,
      readingNotes: db.reading_notes,
    });

    const myClassId = user.studentProfile?.classId;
    const announcements = db.announcements
      .filter((a) => a.targetClassId === 'all' || a.targetClassId === myClassId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      points,
      weeklyTargetPages: weeklyTarget,
      totalPagesRead,
      booksCompleted: myProgress.filter((p) => p.completed).length,
      progress: myProgress,
      favorites: myFavorites,
      bookmarks: myBookmarks,
      notes: myNotes,
      attempts: myAttempts,
      achievements,
      leaderboard: analytics.topStudents,
      announcements,
    });
  });

  app.put('/api/reading/progress/:ebookId', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const ebook = db.ebooks.find((e) => e.id === req.params.ebookId);
    if (!ebook) return res.status(404).json({ error: 'E-Book tidak ditemukan.' });

    const { currentPage, totalPages } = req.body as { currentPage?: number; totalPages?: number };
    const safeTotal = Math.max(1, Number(totalPages) || ebook.totalPages || 1);
    const safePage = Math.max(1, Math.min(safeTotal, Number(currentPage) || 1));
    const percentage = Math.min(100, Math.round((safePage / safeTotal) * 100));
    const now = new Date().toISOString();

    let record = db.reading_progress.find((p) => p.userId === user.id && p.ebookId === ebook.id);
    if (!record) {
      record = {
        id: `rp-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        ebookId: ebook.id,
        currentPage: safePage,
        totalPages: safeTotal,
        percentage,
        pagesReadCount: safePage,
        completed: safePage >= safeTotal,
        startedAt: now,
        lastReadAt: now,
      };
      db.reading_progress.push(record);
      ebook.readCount += 1;
    } else {
      record.currentPage = safePage;
      record.totalPages = safeTotal;
      record.pagesReadCount = Math.max(record.pagesReadCount, safePage);
      record.percentage = Math.max(record.percentage, percentage);
      record.completed = record.completed || safePage >= safeTotal;
      record.lastReadAt = now;
    }

    // Update cached student points
    const sp = db.student_profiles.find((p) => p.userId === user.id);
    if (sp) {
      const userProg = db.reading_progress.filter((p) => p.userId === user.id);
      const userAtt = db.quiz_attempts.filter((a) => a.userId === user.id);
      const userNotes = db.reading_notes.filter((n) => n.userId === user.id);
      sp.points = computeReadingPoints(userProg, userAtt, userNotes.length);
    }

    saveDb();
    res.json({ progress: record });
  });

  app.post('/api/reading/bookmarks', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const { ebookId, pageNumber, label } = req.body as {
      ebookId?: string;
      pageNumber?: number;
      label?: string;
    };
    if (!ebookId || !pageNumber) {
      return res.status(400).json({ error: 'E-Book dan nomor halaman wajib diisi.' });
    }
    const bm: Bookmark = {
      id: `bm-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      ebookId,
      pageNumber: Math.max(1, Number(pageNumber)),
      label: (label?.trim() || `Halaman ${pageNumber}`).slice(0, 140),
      createdAt: new Date().toISOString(),
    };
    db.bookmarks.unshift(bm);
    saveDb();
    res.status(201).json({ bookmark: bm });
  });

  app.delete('/api/reading/bookmarks/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const idx = db.bookmarks.findIndex((b) => b.id === req.params.id && (b.userId === user.id || user.role === 'admin'));
    if (idx === -1) return res.status(404).json({ error: 'Bookmark tidak ditemukan.' });
    db.bookmarks.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/reading/favorites/toggle', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const { ebookId } = req.body as { ebookId?: string };
    if (!ebookId) return res.status(400).json({ error: 'ID e-book wajib diisi.' });

    const idx = db.favorites.findIndex((f) => f.userId === user.id && f.ebookId === ebookId);
    if (idx !== -1) {
      db.favorites.splice(idx, 1);
      saveDb();
      return res.json({ isFavorite: false });
    }
    db.favorites.unshift({
      id: `fav-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      ebookId,
      createdAt: new Date().toISOString(),
    });
    saveDb();
    res.json({ isFavorite: true });
  });

  app.post('/api/reading/notes', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const { ebookId, pageNumber, content, highlightText, highlightColor } = req.body as {
      ebookId?: string;
      pageNumber?: number;
      content?: string;
      highlightText?: string;
      highlightColor?: 'emerald' | 'amber' | 'sky';
    };
    if (!ebookId || !content?.trim()) {
      return res.status(400).json({ error: 'Isi catatan tidak boleh kosong.' });
    }
    const note: ReadingNote = {
      id: `note-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      ebookId,
      pageNumber: Math.max(1, Number(pageNumber) || 1),
      content: content.trim().slice(0, 2000),
      highlightText: highlightText?.trim().slice(0, 500) || undefined,
      highlightColor: highlightColor || 'emerald',
      createdAt: new Date().toISOString(),
    };
    db.reading_notes.unshift(note);
    saveDb();
    res.status(201).json({ note });
  });

  app.delete('/api/reading/notes/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const idx = db.reading_notes.findIndex((n) => n.id === req.params.id && (n.userId === user.id || user.role === 'admin'));
    if (idx === -1) return res.status(404).json({ error: 'Catatan tidak ditemukan.' });
    db.reading_notes.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  // =========================================================================
  // 4. QUIZZES, QUESTION BANK & SERVER-AUTHORITATIVE AUTO-GRADING
  // =========================================================================

  app.get('/api/quizzes', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    let quizzes = [...db.quizzes];
    if (user.role === 'siswa') {
      quizzes = quizzes.filter((q) => q.isPublished);
    }
    const enriched = quizzes.map((q) => ({
      ...q,
      questionCount: db.questions.filter((item) => item.quizId === q.id).length,
      ebookTitle: db.ebooks.find((e) => e.id === q.ebookId)?.title ?? '-',
      subjectName: db.subjects.find((s) => s.id === q.subjectId)?.name ?? '-',
      className: db.classes.find((c) => c.id === q.classId)?.name ?? 'Semua Kelas',
      attemptCount: db.quiz_attempts.filter((a) => a.quizId === q.id).length,
    }));
    res.json({ quizzes: enriched });
  });

  app.get('/api/quizzes/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const quiz = db.quizzes.find((q) => q.id === req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Kuis tidak ditemukan.' });
    if (user.role === 'siswa' && !quiz.isPublished) {
      return res.status(403).json({ error: 'Kuis ini belum dipublikasikan.' });
    }

    const rawQuestions = db.questions
      .filter((q) => q.quizId === quiz.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);

    // Strip correct answers when sending to Siswa so answers cannot be inspected in network payload
    const questions =
      user.role === 'siswa'
        ? rawQuestions.map(({ correctAnswer: _c, acceptedAnswers: _a, explanation: _e, ...safeQ }) => safeQ)
        : rawQuestions;

    res.json({ quiz, questions });
  });

  app.post('/api/quizzes', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    if (user.role === 'guru' && !user.teacherProfile?.canCreateQuiz) {
      return res.status(403).json({ error: 'Anda tidak memiliki kewenangan membuat kuis.' });
    }

    const { title, description, ebookId, subjectId, classId, timeLimitMinutes, passingScore, isPublished, questions } =
      req.body as Partial<Quiz> & { questions?: Omit<Question, 'id' | 'quizId'>[] };

    if (!title?.trim() || !ebookId || !subjectId) {
      return res.status(400).json({ error: 'Judul kuis, e-book terkait, dan mata pelajaran wajib diisi.' });
    }

    const now = new Date().toISOString();
    const quizId = `quiz-${crypto.randomUUID().slice(0, 8)}`;
    const newQuiz: Quiz = {
      id: quizId,
      title: title.trim().slice(0, 160),
      description: (description || '').trim().slice(0, 600),
      ebookId,
      subjectId,
      classId: classId || db.classes[0]?.id || 'cls-xi-ipa-1',
      timeLimitMinutes: Math.max(5, Math.min(180, Number(timeLimitMinutes) || 15)),
      passingScore: Math.max(40, Math.min(100, Number(passingScore) || 75)),
      isPublished: isPublished !== false,
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    };

    db.quizzes.unshift(newQuiz);

    if (Array.isArray(questions)) {
      questions.forEach((q, idx) => {
        if (!q.prompt?.trim() || !q.correctAnswer?.trim()) return;
        db.questions.push({
          id: `q-${crypto.randomUUID().slice(0, 8)}`,
          quizId,
          type: q.type || 'multiple_choice',
          prompt: q.prompt.trim().slice(0, 500),
          options:
            q.type === 'true_false'
              ? ['Benar', 'Salah']
              : q.type === 'multiple_choice'
              ? (q.options || []).map((o) => o.trim()).filter(Boolean)
              : undefined,
          correctAnswer: q.correctAnswer.trim(),
          acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : undefined,
          explanation: (q.explanation || 'Pembahasan sesuai materi e-book.').trim(),
          points: Math.max(5, Math.min(100, Number(q.points) || 20)),
          orderIndex: idx + 1,
        });
      });
    }

    saveDb();
    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'CREATE_QUIZ',
      targetType: 'quiz',
      targetId: quizId,
      details: `Membuat kuis interaktif "${newQuiz.title}"`,
    });

    res.status(201).json({ quiz: newQuiz });
  });

  app.post('/api/quizzes/:id/questions', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const quiz = db.quizzes.find((q) => q.id === req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Kuis tidak ditemukan.' });
    if (user.role === 'guru' && quiz.createdBy !== user.id) {
      return res.status(403).json({ error: 'Anda hanya dapat mengelola soal pada kuis Anda sendiri.' });
    }

    const q = req.body as Partial<Question>;
    if (!q.prompt?.trim() || !q.correctAnswer?.trim()) {
      return res.status(400).json({ error: 'Pertanyaan dan kunci jawaban wajib diisi.' });
    }
    const existingCount = db.questions.filter((item) => item.quizId === quiz.id).length;
    const newQ: Question = {
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      quizId: quiz.id,
      type: q.type || 'multiple_choice',
      prompt: q.prompt.trim().slice(0, 500),
      options:
        q.type === 'true_false'
          ? ['Benar', 'Salah']
          : q.type === 'multiple_choice'
          ? (q.options || []).map((o) => o.trim()).filter(Boolean)
          : undefined,
      correctAnswer: q.correctAnswer.trim(),
      acceptedAnswers: q.acceptedAnswers,
      explanation: (q.explanation || 'Pembahasan sesuai modul.').trim(),
      points: Math.max(5, Math.min(100, Number(q.points) || 20)),
      orderIndex: existingCount + 1,
    };
    db.questions.push(newQ);
    saveDb();
    res.status(201).json({ question: newQ });
  });

  app.delete('/api/quizzes/:quizId/questions/:questionId', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const quiz = db.quizzes.find((q) => q.id === req.params.quizId);
    if (!quiz) return res.status(404).json({ error: 'Kuis tidak ditemukan.' });
    if (user.role === 'guru' && quiz.createdBy !== user.id) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin menghapus soal ini.' });
    }
    const idx = db.questions.findIndex((q) => q.id === req.params.questionId && q.quizId === quiz.id);
    if (idx === -1) return res.status(404).json({ error: 'Soal tidak ditemukan.' });
    db.questions.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  app.delete('/api/quizzes/:id', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const idx = db.quizzes.findIndex((q) => q.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Kuis tidak ditemukan.' });
    const quiz = db.quizzes[idx];
    if (user.role === 'guru' && quiz.createdBy !== user.id) {
      return res.status(403).json({ error: 'Anda hanya dapat menghapus kuis yang Anda buat.' });
    }
    db.quizzes.splice(idx, 1);
    db.questions = db.questions.filter((q) => q.quizId !== quiz.id);
    saveDb();
    res.json({ deleted: true });
  });

  // Server-authoritative quiz grading (students cannot manipulate scores)
  app.post('/api/quizzes/:id/submit', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const quiz = db.quizzes.find((q) => q.id === req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Kuis tidak ditemukan.' });

    const questions = db.questions
      .filter((q) => q.quizId === quiz.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    if (questions.length === 0) {
      return res.status(400).json({ error: 'Kuis belum memiliki soal.' });
    }

    const { answers, durationSeconds } = req.body as {
      answers?: { questionId: string; answer: string }[];
      durationSeconds?: number;
    };

    const graded = gradeQuizAttempt(questions, Array.isArray(answers) ? answers : [], quiz.passingScore);
    const attemptId = `qa-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const attempt = {
      id: attemptId,
      quizId: quiz.id,
      userId: user.id,
      score: graded.score,
      earnedPoints: graded.earnedPoints,
      maxPoints: graded.maxPoints,
      correctCount: graded.correctCount,
      totalQuestions: graded.totalQuestions,
      passed: graded.passed,
      durationSeconds: Math.max(1, Math.min(7200, Number(durationSeconds) || 60)),
      submittedAt: now,
    };

    db.quiz_attempts.unshift(attempt);
    for (const item of graded.breakdown) {
      db.quiz_answers.push({
        id: `qans-${crypto.randomUUID().slice(0, 8)}`,
        attemptId,
        questionId: item.questionId,
        submittedAnswer: item.submittedAnswer,
        isCorrect: item.isCorrect,
        pointsEarned: item.pointsEarned,
      });
    }

    // Recompute student points
    const sp = db.student_profiles.find((p) => p.userId === user.id);
    if (sp) {
      sp.points = computeReadingPoints(
        db.reading_progress.filter((p) => p.userId === user.id),
        db.quiz_attempts.filter((a) => a.userId === user.id),
        db.reading_notes.filter((n) => n.userId === user.id).length
      );
    }

    saveDb();

    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'COMPLETE_QUIZ',
      targetType: 'quiz',
      targetId: quiz.id,
      details: `Menyelesaikan kuis "${quiz.title}" dengan nilai ${graded.score}`,
    });

    const review = questions.map((q) => {
      const b = graded.breakdown.find((x) => x.questionId === q.id);
      return {
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        submittedAnswer: b?.submittedAnswer ?? '',
        correctAnswer: q.correctAnswer,
        isCorrect: b?.isCorrect ?? false,
        explanation: q.explanation,
        pointsEarned: b?.pointsEarned ?? 0,
        maxPoints: q.points,
      };
    });

    res.status(201).json({ attempt, review });
  });

  app.get('/api/quiz-attempts', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    let attempts = [...db.quiz_attempts];
    if (user.role === 'siswa') {
      attempts = attempts.filter((a) => a.userId === user.id);
    }

    const enriched = attempts.map((a) => {
      const student = db.users.find((u) => u.id === a.userId);
      const sp = db.student_profiles.find((p) => p.userId === a.userId);
      const quiz = db.quizzes.find((q) => q.id === a.quizId);
      return {
        ...a,
        studentName: student?.fullName ?? 'Siswa',
        className: sp ? db.classes.find((c) => c.id === sp.classId)?.name ?? '-' : '-',
        quizTitle: quiz?.title ?? 'Kuis',
        subjectName: quiz ? db.subjects.find((s) => s.id === quiz.subjectId)?.name ?? '-' : '-',
      };
    });
    res.json({ attempts: enriched });
  });

  // =========================================================================
  // 5. ANNOUNCEMENTS
  // =========================================================================

  app.get('/api/announcements', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    let list = [...db.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (user.role === 'siswa') {
      const cls = user.studentProfile?.classId;
      list = list.filter((a) => a.targetClassId === 'all' || a.targetClassId === cls);
    }
    res.json({ announcements: list });
  });

  app.post('/api/announcements', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    if (user.role === 'guru' && !user.teacherProfile?.canSendAnnouncement) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin mengirim pengumuman.' });
    }
    const { title, content, targetClassId, priority } = req.body as Partial<Announcement>;
    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({ error: 'Judul dan isi pengumuman wajib diisi.' });
    }
    const ann: Announcement = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title: title.trim().slice(0, 160),
      content: content.trim().slice(0, 2000),
      authorId: user.id,
      authorName: user.fullName,
      authorRole: user.role,
      targetClassId: targetClassId || 'all',
      priority: priority === 'penting' ? 'penting' : 'normal',
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(ann);
    saveDb();
    logActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action: 'CREATE_ANNOUNCEMENT',
      targetType: 'announcement',
      targetId: ann.id,
      details: `Mengirim pengumuman "${ann.title}"`,
    });
    res.status(201).json({ announcement: ann });
  });

  app.delete('/api/announcements/:id', requireRole('guru', 'admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const user = req.authUser!;
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Pengumuman tidak ditemukan.' });
    if (user.role === 'guru' && db.announcements[idx].authorId !== user.id) {
      return res.status(403).json({ error: 'Anda hanya dapat menghapus pengumuman milik Anda.' });
    }
    db.announcements.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  // =========================================================================
  // 6. ANALYTICS & MONITORING (GURU & ADMIN)
  // =========================================================================

  app.get('/api/analytics', requireRole('guru', 'admin'), (_req, res) => {
    const db = getDb();
    const analytics = calculateAnalyticsSummary({
      users: db.users,
      studentProfiles: db.student_profiles,
      classes: db.classes,
      subjects: db.subjects,
      ebooks: db.ebooks,
      readingProgress: db.reading_progress,
      quizAttempts: db.quiz_attempts,
      readingNotes: db.reading_notes,
    });

    const studentMonitoring = db.users
      .filter((u) => u.role === 'siswa')
      .map((u) => {
        const sp = db.student_profiles.find((p) => p.userId === u.id);
        const prog = db.reading_progress.filter((p) => p.userId === u.id);
        const att = db.quiz_attempts.filter((a) => a.userId === u.id);
        const notes = db.reading_notes.filter((n) => n.userId === u.id);
        return {
          userId: u.id,
          fullName: u.fullName,
          email: u.email,
          nisn: sp?.nisn ?? '-',
          classId: sp?.classId ?? '',
          className: sp ? db.classes.find((c) => c.id === sp.classId)?.name ?? '-' : '-',
          isActive: u.isActive,
          booksStarted: prog.length,
          booksCompleted: prog.filter((p) => p.completed).length,
          pagesRead: prog.reduce((acc, p) => acc + p.pagesReadCount, 0),
          quizzesTaken: att.length,
          avgQuizScore: att.length > 0 ? Math.round(att.reduce((acc, a) => acc + a.score, 0) / att.length) : 0,
          points: computeReadingPoints(prog, att, notes.length),
          lastActiveAt: u.lastLoginAt || u.createdAt,
        };
      });

    res.json({ analytics, studentMonitoring });
  });

  // =========================================================================
  // 7. ADMIN MANAGEMENT ROUTES (STRICTLY ADMIN-ONLY)
  // =========================================================================

  app.get('/api/admin/users', requireRole('admin'), (_req, res) => {
    const db = getDb();
    const users = db.users.map((u) => toSafeUser(db, u.id)).filter(Boolean);
    res.json({ users });
  });

  app.post('/api/admin/users', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const admin = req.authUser!;
    const { fullName, username, email, password, role, classId, nisn, nip, subjectIds, canUploadEbook, canCreateQuiz, canSendAnnouncement } =
      req.body as {
        fullName?: string;
        username?: string;
        email?: string;
        password?: string;
        role?: UserRole;
        classId?: string;
        nisn?: string;
        nip?: string;
        subjectIds?: string[];
        canUploadEbook?: boolean;
        canCreateQuiz?: boolean;
        canSendAnnouncement?: boolean;
      };

    if (!fullName?.trim() || !email?.includes('@') || !password || password.length < 6) {
      return res.status(400).json({ error: 'Nama, email valid, dan kata sandi (min. 6 karakter) wajib diisi.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ error: 'Email sudah digunakan oleh pengguna lain.' });
    }

    let finalUsername = '';
    if (typeof username === 'string' && username.trim().length > 0) {
      finalUsername = normalizeUsername(username);
      if (!isValidUsername(finalUsername)) {
        return res.status(400).json({
          error: 'Username minimal 3 karakter dan hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung.',
        });
      }
      if (db.users.some((u) => (u.username || '').toLowerCase() === finalUsername)) {
        return res.status(409).json({ error: 'Username sudah digunakan oleh akun lain.' });
      }
    } else {
      const base = deriveDefaultUsername(normalizedEmail, fullName.trim());
      finalUsername = base;
      let suffix = 2;
      while (db.users.some((u) => (u.username || '').toLowerCase() === finalUsername)) {
        finalUsername = `${base}.${suffix++}`.slice(0, 32);
      }
    }

    const userRole: UserRole = role === 'guru' || role === 'admin' ? role : 'siswa';
    const userId = `usr-${userRole}-${crypto.randomUUID().slice(0, 6)}`;
    const { hash, salt } = hashPassword(password);

    db.users.unshift({
      id: userId,
      username: finalUsername,
      email: normalizedEmail,
      fullName: fullName.trim().slice(0, 120),
      role: userRole,
      isActive: true,
      avatarColor: userRole === 'guru' ? '#0F766E' : userRole === 'admin' ? '#047857' : '#059669',
      createdAt: new Date().toISOString(),
      passwordUpdatedAt: new Date().toISOString(),
      passwordHash: hash,
      passwordSalt: salt,
    });

    if (userRole === 'siswa') {
      db.student_profiles.push({
        userId,
        nisn: nisn?.trim() || `008${String(Math.floor(1000000 + Math.random() * 8999999))}`,
        classId: classId || db.classes[0]?.id || 'cls-x-ipa-1',
        weeklyTargetPages: 20,
        points: 0,
        streakDays: 1,
      });
    } else if (userRole === 'guru') {
      db.teacher_profiles.push({
        userId,
        nip: nip?.trim() || `198${String(Math.floor(100000000000000 + Math.random() * 899999999999999))}`.slice(0, 18),
        subjectIds: Array.isArray(subjectIds) && subjectIds.length > 0 ? subjectIds : [db.subjects[0]?.id || 'sub-qh'],
        classIds: db.classes.map((c) => c.id),
        canUploadEbook: canUploadEbook !== false,
        canCreateQuiz: canCreateQuiz !== false,
        canSendAnnouncement: canSendAnnouncement !== false,
      });
    }

    saveDb();
    logActivity({
      userId: admin.id,
      userName: admin.fullName,
      userRole: 'admin',
      action: 'CREATE_USER',
      targetType: 'user',
      targetId: userId,
      details: `Menambahkan akun ${userRole}: ${fullName.trim()}`,
    });

    res.status(201).json({ user: toSafeUser(db, userId) });
  });

  app.put('/api/admin/users/:id', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const admin = req.authUser!;
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });

    const { fullName, isActive, role, classId, nisn, nip, subjectIds, canUploadEbook, canCreateQuiz, canSendAnnouncement } =
      req.body as {
        fullName?: string;
        isActive?: boolean;
        role?: UserRole;
        classId?: string;
        nisn?: string;
        nip?: string;
        subjectIds?: string[];
        canUploadEbook?: boolean;
        canCreateQuiz?: boolean;
        canSendAnnouncement?: boolean;
      };

    if (target.id === admin.id && isActive === false) {
      return res.status(400).json({ error: 'Administrator tidak dapat menonaktifkan akunnya sendiri.' });
    }

    if (fullName?.trim()) target.fullName = fullName.trim().slice(0, 120);
    if (typeof isActive === 'boolean') target.isActive = isActive;
    if (role && (role === 'siswa' || role === 'guru' || role === 'admin') && target.id !== admin.id) {
      target.role = role;
    }

    if (target.role === 'siswa') {
      let sp = db.student_profiles.find((p) => p.userId === target.id);
      if (!sp) {
        sp = { userId: target.id, nisn: nisn || '0080000000', classId: classId || db.classes[0]?.id || 'cls-x-ipa-1', weeklyTargetPages: 20, points: 0, streakDays: 1 };
        db.student_profiles.push(sp);
      } else {
        if (classId) sp.classId = classId;
        if (nisn) sp.nisn = nisn.trim();
      }
    } else if (target.role === 'guru') {
      let tp = db.teacher_profiles.find((p) => p.userId === target.id);
      if (!tp) {
        tp = { userId: target.id, nip: nip || '-', subjectIds: subjectIds || [], classIds: db.classes.map((c) => c.id), canUploadEbook: true, canCreateQuiz: true, canSendAnnouncement: true };
        db.teacher_profiles.push(tp);
      } else {
        if (nip) tp.nip = nip.trim();
        if (Array.isArray(subjectIds)) tp.subjectIds = subjectIds;
        if (typeof canUploadEbook === 'boolean') tp.canUploadEbook = canUploadEbook;
        if (typeof canCreateQuiz === 'boolean') tp.canCreateQuiz = canCreateQuiz;
        if (typeof canSendAnnouncement === 'boolean') tp.canSendAnnouncement = canSendAnnouncement;
      }
    }

    saveDb();
    logActivity({
      userId: admin.id,
      userName: admin.fullName,
      userRole: 'admin',
      action: 'UPDATE_USER',
      targetType: 'user',
      targetId: target.id,
      details: `Memperbarui data/hak akses pengguna ${target.fullName}`,
    });

    res.json({ user: toSafeUser(db, target.id) });
  });

  app.post('/api/admin/users/:id/reset-credentials', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const admin = req.authUser!;
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }
    if (target.role !== 'siswa' && target.role !== 'guru') {
      return res.status(403).json({
        error: 'Reset kredensial melalui manajemen pengguna hanya berlaku untuk akun Siswa dan Guru.',
      });
    }

    const { username, resetUsernameToDefault, newPassword, generatePassword } = req.body as {
      username?: unknown;
      resetUsernameToDefault?: unknown;
      newPassword?: unknown;
      generatePassword?: unknown;
    };

    const currentUsername = target.username || deriveDefaultUsername(target.email, target.fullName);
    let nextUsername = currentUsername;
    let usernameChanged = false;

    if (resetUsernameToDefault === true) {
      const base = deriveDefaultUsername(target.email, target.fullName);
      let candidate = base;
      let suffix = 2;
      while (db.users.some((u) => u.id !== target.id && (u.username || '').toLowerCase() === candidate)) {
        candidate = `${base}.${suffix++}`.slice(0, 32);
      }
      nextUsername = candidate;
      usernameChanged = nextUsername !== currentUsername;
    } else if (typeof username === 'string' && username.trim().length > 0) {
      const cleaned = normalizeUsername(username);
      if (!isValidUsername(cleaned)) {
        return res.status(400).json({
          error: 'Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).',
        });
      }
      if (db.users.some((u) => u.id !== target.id && (u.username || '').toLowerCase() === cleaned)) {
        return res.status(409).json({ error: `Username "${cleaned}" sudah digunakan oleh akun lain.` });
      }
      nextUsername = cleaned;
      usernameChanged = nextUsername !== currentUsername;
    }

    let plainResetPassword: string | null = null;
    if (generatePassword === true) {
      plainResetPassword = generateTemporaryPassword();
    } else if (typeof newPassword === 'string' && newPassword.trim().length > 0) {
      const trimmed = newPassword.trim();
      if (trimmed.length < 6 || trimmed.length > 72) {
        return res.status(400).json({ error: 'Kata sandi baru harus terdiri dari 6 hingga 72 karakter.' });
      }
      plainResetPassword = trimmed;
    }

    if (!usernameChanged && !plainResetPassword) {
      return res.status(400).json({
        error: 'Tidak ada perubahan username maupun permintaan reset kata sandi yang dikirim.',
      });
    }

    target.username = nextUsername;
    if (plainResetPassword) {
      const { hash, salt } = hashPassword(plainResetPassword);
      target.passwordHash = hash;
      target.passwordSalt = salt;
      target.passwordUpdatedAt = new Date().toISOString();
    }

    saveDb();

    const changeParts: string[] = [];
    if (usernameChanged) changeParts.push(`username menjadi @${nextUsername}`);
    if (plainResetPassword) changeParts.push('kata sandi baru');

    logActivity({
      userId: admin.id,
      userName: admin.fullName,
      userRole: 'admin',
      action: 'RESET_CREDENTIALS',
      targetType: 'user',
      targetId: target.id,
      details: `Memperbarui ${changeParts.join(' dan ')} untuk ${target.role} ${target.fullName}`,
    });

    res.json({
      user: toSafeUser(db, target.id),
      username: target.username,
      usernameChanged,
      passwordReset: Boolean(plainResetPassword),
      temporaryPassword: plainResetPassword,
    });
  });

  app.delete('/api/admin/users/:id', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const admin = req.authUser!;
    if (req.params.id === admin.id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun Administrator yang sedang aktif.' });
    }
    const idx = db.users.findIndex((u) => u.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    const removed = db.users[idx];
    db.users.splice(idx, 1);
    db.student_profiles = db.student_profiles.filter((p) => p.userId !== removed.id);
    db.teacher_profiles = db.teacher_profiles.filter((p) => p.userId !== removed.id);
    saveDb();
    logActivity({
      userId: admin.id,
      userName: admin.fullName,
      userRole: 'admin',
      action: 'DELETE_USER',
      targetType: 'user',
      targetId: removed.id,
      details: `Menghapus akun ${removed.fullName}`,
    });
    res.json({ deleted: true });
  });

  // Classes CRUD
  app.post('/api/admin/classes', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const { name, gradeLevel, major, academicYear, homeroomTeacher } = req.body as Partial<ClassRoom>;
    if (!name?.trim()) return res.status(400).json({ error: 'Nama kelas wajib diisi.' });
    const cls: ClassRoom = {
      id: `cls-${crypto.randomUUID().slice(0, 6)}`,
      name: name.trim().slice(0, 40),
      gradeLevel: gradeLevel === 'X' || gradeLevel === 'XI' || gradeLevel === 'XII' ? gradeLevel : 'X',
      major: major === 'IPA' || major === 'IPS' || major === 'Keagamaan' ? major : 'IPA',
      academicYear: academicYear?.trim() || db.school_settings.academicYear,
      homeroomTeacher: homeroomTeacher?.trim() || '',
    };
    db.classes.push(cls);
    saveDb();
    res.status(201).json({ classRoom: cls });
  });

  app.delete('/api/admin/classes/:id', requireRole('admin'), (req, res) => {
    const db = getDb();
    db.classes = db.classes.filter((c) => c.id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  // Subjects CRUD
  app.post('/api/admin/subjects', requireRole('admin'), (req, res) => {
    const db = getDb();
    const { code, name, group, description } = req.body as Partial<Subject>;
    if (!name?.trim()) return res.status(400).json({ error: 'Nama mata pelajaran wajib diisi.' });
    const sub: Subject = {
      id: `sub-${crypto.randomUUID().slice(0, 6)}`,
      code: (code?.trim() || 'MPL-00').slice(0, 20),
      name: name.trim().slice(0, 80),
      group:
        group === 'PAI & Bahasa Arab' || group === 'MIPA' || group === 'IPS & Humaniora' || group === 'Bahasa & Literasi'
          ? group
          : 'PAI & Bahasa Arab',
      description: (description || '').trim().slice(0, 300),
    };
    db.subjects.push(sub);
    saveDb();
    res.status(201).json({ subject: sub });
  });

  app.delete('/api/admin/subjects/:id', requireRole('admin'), (req, res) => {
    const db = getDb();
    db.subjects = db.subjects.filter((s) => s.id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireRole('admin'), (req, res) => {
    const db = getDb();
    const { name, description } = req.body as Partial<EbookCategory>;
    if (!name?.trim()) return res.status(400).json({ error: 'Nama kategori wajib diisi.' });
    const cat: EbookCategory = {
      id: `cat-${crypto.randomUUID().slice(0, 6)}`,
      name: name.trim().slice(0, 80),
      slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: (description || '').trim().slice(0, 250),
    };
    db.ebook_categories.push(cat);
    saveDb();
    res.status(201).json({ category: cat });
  });

  app.delete('/api/admin/categories/:id', requireRole('admin'), (req, res) => {
    const db = getDb();
    db.ebook_categories = db.ebook_categories.filter((c) => c.id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  // School Settings & Logo Upload
  app.put('/api/admin/settings', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const admin = req.authUser!;
    const allowed = req.body as Partial<typeof db.school_settings>;
    if (allowed.schoolName?.trim()) db.school_settings.schoolName = allowed.schoolName.trim().slice(0, 120);
    if (allowed.appName?.trim()) db.school_settings.appName = allowed.appName.trim().slice(0, 120);
    if (allowed.tagline?.trim()) db.school_settings.tagline = allowed.tagline.trim().slice(0, 200);
    if (allowed.npsn?.trim()) db.school_settings.npsn = allowed.npsn.trim().slice(0, 32);
    if (allowed.accreditation?.trim()) db.school_settings.accreditation = allowed.accreditation.trim().slice(0, 60);
    if (allowed.address?.trim()) db.school_settings.address = allowed.address.trim().slice(0, 240);
    if (allowed.phone?.trim()) db.school_settings.phone = allowed.phone.trim().slice(0, 40);
    if (allowed.email?.trim()) db.school_settings.email = allowed.email.trim().slice(0, 120);
    if (allowed.principalName?.trim()) db.school_settings.principalName = allowed.principalName.trim().slice(0, 120);
    if (allowed.academicYear?.trim()) db.school_settings.academicYear = allowed.academicYear.trim().slice(0, 20);
    if (typeof allowed.publicCatalogEnabled === 'boolean') {
      db.school_settings.publicCatalogEnabled = allowed.publicCatalogEnabled;
    }
    db.school_settings.updatedAt = new Date().toISOString();
    saveDb();

    logActivity({
      userId: admin.id,
      userName: admin.fullName,
      userRole: 'admin',
      action: 'UPDATE_SETTINGS',
      targetType: 'school_settings',
      details: 'Memperbarui profil dan pengaturan MA Mafatihul Huda Cipari',
    });

    res.json({ settings: db.school_settings });
  });

  app.post('/api/admin/settings/logo', requireRole('admin'), imageUpload.single('logo'), (req: AuthRequest, res) => {
    const db = getDb();
    const admin = req.authUser!;
    if (!req.file) return res.status(400).json({ error: 'File logo wajib dipilih.' });
    const imgInfo = isImageBuffer(req.file.buffer);
    if (!imgInfo) {
      return res.status(400).json({ error: 'Format logo harus PNG, JPG, atau WebP yang valid.' });
    }
    const filename = `madrasah-logo-${Date.now()}${imgInfo.ext}`;
    const dest = resolveConfinedPath(MEDIA_DIR, filename);
    if (!dest) return res.status(400).json({ error: 'Nama file tidak valid.' });
    fs.writeFileSync(dest, req.file.buffer);
    db.school_settings.logoUrl = `/api/files/media/${filename}`;
    db.school_settings.updatedAt = new Date().toISOString();
    saveDb();

    logActivity({
      userId: admin.id,
      userName: admin.fullName,
      userRole: 'admin',
      action: 'UPLOAD_LOGO',
      targetType: 'school_settings',
      details: 'Mengunggah logo baru MA Mafatihul Huda Cipari',
    });

    res.json({ logoUrl: db.school_settings.logoUrl, settings: db.school_settings });
  });

  app.get('/api/admin/activity-logs', requireRole('admin'), (_req, res) => {
    const db = getDb();
    res.json({ logs: db.activity_logs });
  });

  app.get('/api/admin/backup', requireRole('admin'), (req: AuthRequest, res) => {
    const db = getDb();
    const safeExport = {
      exportedAt: new Date().toISOString(),
      institution: db.school_settings.schoolName,
      summary: {
        users: db.users.length,
        classes: db.classes.length,
        subjects: db.subjects.length,
        ebooks: db.ebooks.length,
        quizzes: db.quizzes.length,
        quizAttempts: db.quiz_attempts.length,
      },
      data: {
        ...db,
        users: db.users.map(({ passwordHash: _h, passwordSalt: _s, ...u }) => u),
      },
    };

    logActivity({
      userId: req.authUser!.id,
      userName: req.authUser!.fullName,
      userRole: 'admin',
      action: 'EXPORT_BACKUP',
      targetType: 'system',
      details: 'Mengunduh salinan backup database sistem',
    });

    res.setHeader('Content-Disposition', `attachment; filename="backup-mafatihul-huda-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(safeExport);
  });

  // Consistent JSON 404 & error responses for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled API error:', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
  });

  return app;
}
