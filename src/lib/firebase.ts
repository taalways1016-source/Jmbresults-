import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDoc,
  type Firestore,
} from 'firebase/firestore/lite';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// CRITICAL: Pass explicit firestoreDatabaseId from firebase-applet-config.json.
// Using firebase/firestore/lite avoids persistent WebChannel Listen streams
// that trigger 10-second "Could not reach Cloud Firestore backend" timeouts
// in proxied/iframe browsers while keeping full Auth, Rules, Transactions & Batches.
function createDb(): Firestore {
  try {
    return initializeFirestore(
      app,
      { ignoreUndefinedProperties: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createDb();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export async function testConnection(): Promise<boolean> {
  try {
    await getDoc(doc(db, 'settings', 'portal'));
    return true;
  } catch (error) {
    if (error instanceof Error && /offline|network|fetch/i.test(error.message)) {
      console.warn('Firestore connection warning:', error.message);
      return false;
    }
    // Missing doc or permission denied still proves server reachability
    return true;
  }
}

export const BOOTSTRAP_ADMIN_EMAIL = 'tawrk389@gmail.com';
export const DEFAULT_CREST_URL = '/assets/aistudio/jmb_logo_transparent.png';
export const HEADER_BLUE_MOSQUE_URL = '/src/assets/images/header_blue_mosque_sky_1798723192068.jpg';
export const RESULT_GREEN_MOSQUE_URL = '/src/assets/images/result_green_mosque_sky_1798723191984.jpg';
export const SEARCH_WATERMARK_URL = '/src/assets/images/search_mosque_watermark_1798723193680.jpg';
export const QURAN_PEDESTAL_URL = '/src/assets/images/quran_light_pedestal_1798723191443.jpg';
