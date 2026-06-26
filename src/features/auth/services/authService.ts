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

import { auth, getFirebaseErrorMessage } from '../../../services/firebase';
import { useProfileStore } from '../../profile/store/useProfileStore';
import { restoreAttemptsAndLockStatus } from './pinSecureStore';
import { reauthenticate, signIn } from './common';
import { unregisterDeviceToken } from '../../../services/deviceService';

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
    const localizedErrorMessage = getFirebaseErrorMessage(error, 'An error occurred during registration. Please try again later.');
    throw new Error(localizedErrorMessage);
  }

  const { user } = userCredential;

  try {
    const token = await user.getIdToken();
    await useProfileStore.getState().createProfile(username, email, token);
    // refresh token to ensure role is included in the token claims
    await user.getIdToken(true);
  } catch (error) {
    console.error('[Auth] Profile creation error:', error);
    console.error('[Auth] Attempting to delete user due to profile creation failure.');
    try { await user.delete(); } catch (deleteError) { console.error('[Auth] Failed to delete user from Firebase after profile creation error:', deleteError); }
    throw error;
  }
};

export const resetPassword = async (email: string): Promise<void> => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    console.error('[Auth] Password reset error:', error);
    const localizedErrorMessage = getFirebaseErrorMessage(error, 'An error occurred during password reset.');
    throw new Error(localizedErrorMessage);
  }
};

export const logout = async (): Promise<void> => {
  try {
    await unregisterDeviceToken().catch(() => { });
    await signOut(auth);
  } catch (error) {
    console.error('[Auth] Logout error:', error);
    const localizedErrorMessage = getFirebaseErrorMessage(error, 'An error occurred during logout. Please try again later.');
    throw new Error(localizedErrorMessage);
  }
};


export const changeEmail = async (user: User, newEmail: string, currentPassword: string): Promise<void> => {
  try {
    await reauthenticate(user, currentPassword);
  } catch (error: any) {
    console.error('[Auth] Email change error:', error);
    const localizedErrorMessage = getFirebaseErrorMessage(error, 'An error occurred during email change. Please try again later.');
    throw new Error(localizedErrorMessage);
  }

  try {
    await verifyBeforeUpdateEmail(user, newEmail);
  } catch (error: any) {
    console.error('[Auth] Email update error:', error);
    const localizedErrorMessage = getFirebaseErrorMessage(error, 'An error occurred during email update. Please try again later.');
    throw new Error(localizedErrorMessage);
  };
};

export const changePassword = async (user: User, currentPassword: string, newPassword: string): Promise<void> => {
  try {
    await reauthenticate(user, currentPassword);
  } catch (error: any) {
    console.error('[Auth] Password change error:', error);
    const localizedErrorMessage = getFirebaseErrorMessage(error, 'An error occurred during password change. Please try again later.');
    throw new Error(localizedErrorMessage);
  }

  try {
    await updatePassword(user, newPassword);
  } catch (error: any) {
    console.error('[Auth] Password update error:', error);
    const localizedErrorMessage = getFirebaseErrorMessage(error, 'An error occurred during password update. Please try again later.');
    throw new Error(localizedErrorMessage);
  }
};

