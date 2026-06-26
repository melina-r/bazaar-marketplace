import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, Persistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// getReactNativePersistence exists in the RN build at runtime but is absent from
// the browser types that TypeScript resolves to, so we use require to bypass that.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getReactNativePersistence } = require('@firebase/auth') as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const apps = getApps();
export const app = apps.length ? getApp() : initializeApp(firebaseConfig);

export const auth = apps.length
  ? getAuth(app)
  : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });

export const getFirebaseErrorMessage = (err: any, fallback: string = 'Authentication failed.'): string => {
  const errorCode = err?.code || '';
  switch (errorCode) {
    case 'auth/invalid-email':
      return 'The email address format is invalid.';
    case 'auth/user-disabled':
      return 'This user account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'This email address is already registered.';
    case 'auth/weak-password':
      return 'The password is too weak. It must be at least 6 characters.';
    case 'auth/network-request-failed':
      return 'Network error. Please make sure you are connected to the internet.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. This account has been temporarily locked.';
    default:
      console.log('[Firebase] Unhandled error:', errorCode, err?.message);
      return err?.message || fallback;
  }
};