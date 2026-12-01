import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export async function signInWithGoogleFirebase() {
  const result = await signInWithPopup(auth, googleAuthProvider);
  return result.user;
}

export async function signOutFirebase() {
  try {
    await signOut(auth);
  } catch {
    // Ignore if not signed into Firebase
  }
}

export async function syncProgressToFirestore(params: {
  ebookId: string;
  currentPage: number;
  totalPages: number;
  percentage: number;
  completed: boolean;
}) {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  const progressId = `${currentUser.uid}_${params.ebookId}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  const path = `reading_progress/${progressId}`;
  try {
    await setDoc(
      doc(db, 'reading_progress', progressId),
      {
        userId: currentUser.uid,
        ebookId: params.ebookId,
        currentPage: Math.max(1, Math.min(5000, Math.round(params.currentPage))),
        totalPages: Math.max(1, Math.min(5000, Math.round(params.totalPages))),
        percentage: Math.max(0, Math.min(100, Math.round(params.percentage))),
        completed: Boolean(params.completed),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    // Log structured Firestore error info without crashing non-Firebase demo sessions
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Already logged with full FirestoreErrorInfo context
    }
  }
}
