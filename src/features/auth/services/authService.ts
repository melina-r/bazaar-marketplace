import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  verifyBeforeUpdateEmail,
  reauthenticateWithCredential,
  setPersistence,
  inMemoryPersistence,
  EmailAuthProvider,
  User,
} from 'firebase/auth';
import { auth } from '../../../services/firebase';
import { useProfileStore } from '../../profile/store/useProfileStore';

export const login = async (email: string, password: string, keepSignedIn: boolean): Promise<void> => {
  if (!keepSignedIn) {
    await setPersistence(auth, inMemoryPersistence);
  }
  await signInWithEmailAndPassword(auth, email, password);
};

export const register = async (email: string, password: string, username: string): Promise<void> => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const { user } = userCredential;

  try {
    const token = await user.getIdToken();
    await useProfileStore.getState().createProfile(username, token);
  } catch (error) {
    try { await user.delete(); } catch (deleteError) { console.error('[Auth] Failed to delete user from Firebase after profile creation error:', deleteError); }
    throw error;
  }
};

export const resetPassword = async (email: string): Promise<void> => {
  await sendPasswordResetEmail(auth, email);
};

export const logout = async (): Promise<void> => {
  await signOut(auth);
};

const reauthenticate = async (user: User, password: string): Promise<void> => {
  if (!user.email) throw new Error('No email associated with this account.');
  const credential = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, credential);
};

export const changeEmail = async (user: User, newEmail: string, currentPassword: string): Promise<void> => {
  await reauthenticate(user, currentPassword);
  await verifyBeforeUpdateEmail(user, newEmail);
};

export const changePassword = async (user: User, currentPassword: string, newPassword: string): Promise<void> => {
  await reauthenticate(user, currentPassword);
  await updatePassword(user, newPassword);
};
