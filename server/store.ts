import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ActivityLog, LibraryDatabase, SafeUser, UserRole } from '../src/types/library.ts';
import { deriveDefaultUsername } from '../src/utils/libraryLogic.ts';
import { createInitialDatabase, SAMPLE_PDF_SPECS } from './seedData.ts';
import { ensureSamplePdfFile } from './pdfGenerator.ts';

const IS_VERCEL = Boolean(process.env.VERCEL);
const RUNTIME_BASE_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'mafatihul-huda-library')
  : process.cwd();

const DATA_DIR = path.resolve(RUNTIME_BASE_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'library-db.json');
export const UPLOADS_DIR = path.resolve(RUNTIME_BASE_DIR, 'uploads');
export const PDF_DIR = path.join(UPLOADS_DIR, 'pdfs');
export const MEDIA_DIR = path.join(UPLOADS_DIR, 'media');

function resolveSessionSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) {
    return explicit;
  }

  // In multi-container serverless deployments (e.g. Vercel), concurrent requests
  // right after login can hit different containers. Derive a deterministic key
  // from server-side environment variables so containers agree on HMAC tokens.
  const envEntropy = [
    process.env.INITIAL_ADMIN_PASSWORD?.trim(),
    process.env.GEMINI_API_KEY?.trim(),
    process.env.VERCEL_PROJECT_ID?.trim(),
    process.env.VERCEL_ORG_ID?.trim(),
    process.env.VERCEL_DEPLOYMENT_ID?.trim(),
    process.env.VERCEL_URL?.trim(),
  ].filter(Boolean);

  if (IS_VERCEL && envEntropy.length > 0) {
    console.warn(
      '[Mafatihul Huda] SESSION_SECRET belum disetel (minimal 16 karakter) di Vercel Environment Variables. Menggunakan kunci turunan deployment; disarankan mengatur SESSION_SECRET secara eksplisit.'
    );
    return crypto
      .createHmac('sha256', envEntropy.join('|'))
      .update('mafatihul-huda-session-key-v1')
      .digest('hex');
  }

  if (IS_VERCEL) {
    console.warn(
      '[Mafatihul Huda] SESSION_SECRET belum disetel (minimal 16 karakter) di Vercel Environment Variables. Sesi login dapat berakhir saat serverless cold start.'
    );
  }

  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = resolveSessionSecret();

interface SessionPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

const resetTokens = new Map<string, { email: string; code: string; expiresAt: number }>();

let cachedDb: LibraryDatabase | null = null;
let initPromise: Promise<LibraryDatabase> | null = null;

export async function ensureSamplePdfByFilename(filename: string): Promise<void> {
  const safeName = path.basename(filename);
  const spec = SAMPLE_PDF_SPECS.find((s) => s.filename === safeName);
  if (!spec) return;
  fs.mkdirSync(PDF_DIR, { recursive: true });
  await ensureSamplePdfFile(PDF_DIR, spec);
}

async function performInitializeStore(): Promise<LibraryDatabase> {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PDF_DIR, { recursive: true });
  fs.mkdirSync(MEDIA_DIR, { recursive: true });

  // Pre-generate sample PDFs eagerly on persistent servers; on Vercel Serverless,
  // generate lazily in /api/files/pdf/:id to keep cold starts fast.
  if (!IS_VERCEL) {
    for (const spec of SAMPLE_PDF_SPECS) {
      await ensureSamplePdfFile(PDF_DIR, spec);
    }
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw) as LibraryDatabase;
      // Sync env INITIAL_ADMIN_PASSWORD if freshly configured
      if (process.env.INITIAL_ADMIN_PASSWORD?.trim()) {
        cachedDb.adminClaimed = true;
      }
      // Ensure all persisted users have a unique normalized username
      const seenUsernames = new Set<string>();
      let changed = false;
      for (const u of cachedDb.users) {
        if (!u.username || !u.username.trim()) {
          const base = deriveDefaultUsername(u.email, u.fullName);
          let candidate = base;
          let idx = 2;
          while (seenUsernames.has(candidate)) {
            candidate = `${base}.${idx++}`.slice(0, 32);
          }
          u.username = candidate;
          changed = true;
        }
        seenUsernames.add(u.username.toLowerCase());
      }
      if (changed) {
        saveDb();
      }
      return cachedDb;
    } catch {
      // Recreate if corrupted
    }
  }

  cachedDb = createInitialDatabase();
  saveDb();
  return cachedDb;
}

export async function initializeStore(): Promise<LibraryDatabase> {
  if (cachedDb) return cachedDb;
  if (!initPromise) {
    initPromise = performInitializeStore().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export function getDb(): LibraryDatabase {
  if (!cachedDb) {
    cachedDb = createInitialDatabase();
    saveDb();
  }
  return cachedDb;
}

export function saveDb(): void {
  if (!cachedDb) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(cachedDb, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_FILE);
}

export function toSafeUser(db: LibraryDatabase, userId: string): SafeUser | null {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  const { passwordHash: _ph, passwordSalt: _ps, ...publicUser } = user;
  const studentProfile = db.student_profiles.find((p) => p.userId === user.id) ?? null;
  const teacherProfile = db.teacher_profiles.find((p) => p.userId === user.id) ?? null;
  const className = studentProfile
    ? db.classes.find((c) => c.id === studentProfile.classId)?.name
    : undefined;
  return {
    ...publicUser,
    username: publicUser.username || deriveDefaultUsername(publicUser.email, publicUser.fullName),
    studentProfile,
    teacherProfile,
    className,
  };
}

export function signSessionToken(userId: string, role: UserRole): string {
  const payload: SessionPayload = {
    userId,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.userId || !parsed.role || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createPasswordResetToken(email: string): string {
  const code = String(crypto.randomInt(100000, 999999));
  resetTokens.set(email.toLowerCase(), {
    email: email.toLowerCase(),
    code,
    expiresAt: Date.now() + 15 * 60 * 1000,
  });
  return code;
}

export function verifyPasswordResetToken(email: string, code: string): boolean {
  const rec = resetTokens.get(email.toLowerCase());
  if (!rec) return false;
  if (rec.expiresAt < Date.now()) {
    resetTokens.delete(email.toLowerCase());
    return false;
  }
  if (rec.code !== code.trim()) return false;
  resetTokens.delete(email.toLowerCase());
  return true;
}

export function logActivity(params: {
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  targetType: string;
  targetId?: string;
  details: string;
}): void {
  const db = getDb();
  const entry: ActivityLog = {
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details,
    createdAt: new Date().toISOString(),
  };
  db.activity_logs.unshift(entry);
  if (db.activity_logs.length > 250) {
    db.activity_logs = db.activity_logs.slice(0, 250);
  }
  saveDb();
}
