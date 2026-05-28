/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  User 
} from 'firebase/auth';
import { 
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore, 
  doc, 
  getDoc as realGetDoc, 
  setDoc as realSetDoc, 
  updateDoc as realUpdateDoc, 
  deleteDoc as realDeleteDoc, 
  collection, 
  getDocs as realGetDocs, 
  query, 
  where, 
  onSnapshot as realOnSnapshot, 
  getDocFromServer 
} from 'firebase/firestore';

// Your personalized production Firebase web configuration
const firebaseConfig = {
  apiKey: "AIzaSyCk42WBiANjtsLxq8SrgGjadQm6HXIXp4U",
  authDomain: "mealpass-1611f.firebaseapp.com",
  projectId: "mealpass-1611f",
  storageBucket: "mealpass-1611f.firebasestorage.app",
  messagingSenderId: "573554767517",
  appId: "1:573554767517:web:a876e66d81e71b07728674"
};

// Initialize the primary live Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore with robust multi-tab offline persistence enabled by default!
let initializedDb;
try {
  initializedDb = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch (err) {
  console.warn("Could not enable persistent IndexedDB cache, falling back to standard cache context:", err);
  initializedDb = getFirestore(app);
}

export const db = initializedDb;
export const auth = getAuth(app);

// --- OFFLINE STATE SYNCHRONIZATION AND MONITORING ---
let databaseOffline = false;

// Pre-initialize status from window navigator if available
if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && !navigator.onLine) {
  databaseOffline = true;
}

const connectionStatusListeners = new Set<(isOffline: boolean) => void>();

export function isDatabaseOffline() {
  return databaseOffline;
}

export function onConnectionStatusChange(listener: (isOffline: boolean) => void) {
  connectionStatusListeners.add(listener);
  listener(databaseOffline);
  return () => {
    connectionStatusListeners.delete(listener);
  };
}

export function setDatabaseOffline(offline: boolean) {
  if (databaseOffline !== offline) {
    databaseOffline = offline;
    connectionStatusListeners.forEach(l => l(offline));
  }
}

// Global browser listeners for network changes
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => setDatabaseOffline(false));
  window.addEventListener('offline', () => setDatabaseOffline(true));
}

// Keep firebase-compatible verification types
export type { User };

// Synchronize authentication changes securely
export { onAuthStateChanged };

/**
 * Perform secure Google Login Popup authenticated flows.
 */
export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    console.error("Firebase Auth OAuth signin error:", error);
    throw error;
  }
}

/**
 * Register a user with email and password.
 */
export async function registerWithEmailAndPassword(email: string, password: string, displayName: string) {
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    if (credential.user) {
      await updateProfile(credential.user, { displayName });
    }
    return credential.user;
  } catch (error) {
    console.error("Firebase Auth Email registration error:", error);
    throw error;
  }
}

/**
 * Sign in a user with email and password.
 */
export async function loginWithEmailAndPassword(email: string, password: string) {
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    return credential.user;
  } catch (error) {
    console.error("Firebase Auth Email signin error:", error);
    throw error;
  }
}

/**
 * Sign out the currently logged in session.
 */
export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Firebase Auth signout error:", error);
    throw error;
  }
}

// --- DATA SECURITY & EXCEPTION HANDLING REDIRECTORS ---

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
  }
}

/**
 * Filter tool to identify genuine security rule validation or permissions violations.
 */
export function isPermissionError(error: any): boolean {
  if (!error) return false;
  const code = error.code || '';
  const message = error.message || String(error);
  return (
    code === 'permission-denied' ||
    message.includes('permission-denied') ||
    message.includes('Permission denied') ||
    message.includes('permission_denied') ||
    message.includes('Missing or insufficient permissions') ||
    message.includes('insufficient_permissions') ||
    message.includes('insufficient permissions')
  );
}

/**
 * Robust non-destructive data sanitizer to recursively clean 'undefined' fields.
 * This completely blocks standard field insertion failures on Firestore databases.
 */
export function cleanUndefined(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;

  const proto = Object.getPrototypeOf(obj);
  if (proto !== null && proto !== Object.prototype && proto !== Array.prototype) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => cleanUndefined(item));
  }

  const clean: any = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val !== undefined) {
      clean[key] = cleanUndefined(val);
    }
  }
  return clean;
}

/**
 * Standardized Firebase errors logger and exception thrower.
 * Matches specifications for early mitigation, sandbox diagnostic tracing and troubleshooting.
 */
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  // If the error is NOT a permission error, bypass the strict diagnostic error parser block!
  if (!isPermissionError(error)) {
    console.warn(`Firestore Standard Local Platform State (Operation: ${operationType}, Path: ${path}):`, error);
    throw error;
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Security / Platform Error logged: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- SECURE WORKFLOW WRAPPERS ---

export { doc, collection, query, where };

export async function getDoc(docRef: any) {
  try {
    const snap = await realGetDoc(docRef);
    return snap;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docRef.path || 'unknown');
    throw error;
  }
}

export async function getDocs(queryOrRef: any) {
  try {
    const snap = await realGetDocs(queryOrRef);
    return snap;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, queryOrRef.path || 'unknown');
    throw error;
  }
}

export async function setDoc(docRef: any, data: any, options?: any) {
  try {
    const cleaned = cleanUndefined(data);
    if (options) {
      await realSetDoc(docRef, cleaned, options);
    } else {
      await realSetDoc(docRef, cleaned);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docRef.path || 'unknown');
    throw error;
  }
}

export async function updateDoc(docRef: any, data: any) {
  try {
    const cleaned = cleanUndefined(data);
    await realUpdateDoc(docRef, cleaned);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docRef.path || 'unknown');
    throw error;
  }
}

export async function deleteDoc(docRef: any) {
  try {
    await realDeleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docRef.path || 'unknown');
    throw error;
  }
}

export function onSnapshot(
  queryOrRef: any,
  onNext: (snapshot: any) => void,
  onError?: (error: any) => void
) {
  return realOnSnapshot(
    queryOrRef,
    (snapshot) => {
      onNext(snapshot);
    },
    (error) => {
      const path = (queryOrRef as any).path || 'unknown';
      if (onError) {
        onError(error);
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

// --- CONTEXT VALIDATION MANDATE ---

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'verification_ping'));
    console.log("Firebase Firestore cluster connectivity verified successfully with MealPass project.");
    setDatabaseOffline(false);
  } catch (error) {
    const isOffline = error instanceof Error && (
      error.message.includes('offline') || 
      error.message.includes('Internet') || 
      error.message.includes('network') || 
      error.message.includes('Failed to get document from server')
    );
    if (isOffline) {
      console.warn("MealPass client is currently offline. Performing local cached queue matching.");
      setDatabaseOffline(true);
    } else {
      console.log("Database ping checked. Ready to serve connection query clusters with localized fallbacks.");
      // If we got permission denied or another non-offline error but standard navigator is offline, match it
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setDatabaseOffline(true);
      } else {
        setDatabaseOffline(false);
      }
    }
  }
}

testConnection();
