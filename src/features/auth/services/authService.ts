import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updatePassword,
  verifyBeforeUpdateEmail,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User,
} from 'firebase/auth';
import { auth } from '../../../services/firebase';
import { api } from '../../../services/api';

export const login = async (email: string, password: string): Promise<void> => {
  await signInWithEmailAndPassword(auth, email, password);
};

export const register = async (email: string, password: string, username: string): Promise<void> => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const { user } = userCredential;

  try {
    const token = await user.getIdToken();
    await api.post('/user-profiles', { username }, {
      authToken: token,
      headers: { 'X-End-User-Id': user.uid },
    });
  } catch (error) {
    await user.delete();
    throw error;
  }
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
