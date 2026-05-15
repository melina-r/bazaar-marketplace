import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  verifyBeforeUpdateEmail,
  setPersistence,
  inMemoryPersistence,
  User,
} from 'firebase/auth';

import { auth } from '../../../services/firebase';
import { useProfileStore } from '../../profile/store/useProfileStore';
import { restoreAttemptsAndLockStatus } from './pinSecureStore';
import { reauthenticate, signIn } from './common';

export const login = async (email: string, password: string, keepSignedIn: boolean): Promise<void> => {
  if (!keepSignedIn) {
    await setPersistence(auth, inMemoryPersistence);
  }
  await signIn(email, password);
  await restoreAttemptsAndLockStatus();
};

export const register = async (email: string, password: string, username: string): Promise<void> => {
  let userCredential: any = null;
  try {
    userCredential = await createUserWithEmailAndPassword(auth, email, password);
  } catch (error: any) {
    console.error('[Auth] Registration error:', error);
    switch (error?.code) {
      case "auth/email-already-in-use":
      case "auth/invalid-email":
      case "auth/weak-password":
      case "auth/password-does-not-meet-requirements":
        throw error;

      default:
        throw new Error("Something went wrong. Please try again later.");
    }
  }

  const { user } = userCredential;

  try {
    const token = await user.getIdToken();
    await useProfileStore.getState().createProfile(username, email, token);
    // refresh token to ensure role is included in the token claims
    await user.getIdToken(true);
  } catch (error) {
    try { await user.delete(); } catch (deleteError) { console.error('[Auth] Failed to delete user from Firebase after profile creation error:', deleteError); }
    throw error;
  }
};

export const resetPassword = async (email: string): Promise<void> => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    console.error('[Auth] Password reset error:', error);
    switch (error?.code) {
      case "auth/user-not-found":
        throw error;

      default:
        throw new Error("Something went wrong. Please try again later.");
    }
  }
};

export const logout = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('[Auth] Logout error:', error);
    throw new Error("Something went wrong. Please try again later.");
  }
};


export const changeEmail = async (user: User, newEmail: string, currentPassword: string): Promise<void> => {
  try {
    await reauthenticate(user, currentPassword);
  } catch (error: any) {
    console.error('[Auth] Email change error:', error);
    switch (error?.code) {
      case "auth/wrong-password":
      case "auth/user-not-found":
        throw error;

      default:
        throw new Error("Something went wrong. Please try again later.");
    }
  }

  try {
    await verifyBeforeUpdateEmail(user, newEmail);
  } catch (error: any) {
    console.error('[Auth] Email update error:', error);
    switch (error?.code) {
      case "auth/email-already-in-use":
        throw error;

      default:
        throw new Error("Something went wrong. Please try again later.");
    }
  };
};

export const changePassword = async (user: User, currentPassword: string, newPassword: string): Promise<void> => {
  try {
    await reauthenticate(user, currentPassword);
  } catch (error: any) {
    console.error('[Auth] Password change error:', error);
    switch (error?.code) {
      case "auth/wrong-password":
      case "auth/user-not-found":
        throw error;

      default:
        throw new Error("Something went wrong. Please try again later.");
    }
  }
  try {
    await updatePassword(user, newPassword);
  } catch (error: any) {
    console.error('[Auth] Password update error:', error);
    switch (error?.code) {
      case 'auth/weak-password':
      case 'auth/password-does-not-meet-requirements':
        throw new Error('Password must be at least 6 characters long and include at least one uppercase letter, one lowercase letter, and one special character.');

      default:
        throw new Error('Something went wrong. Please try again later.');
    }
  }
};

