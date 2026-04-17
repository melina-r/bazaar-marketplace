import storage from '@react-native-firebase/storage';
import { useAuthStore } from '../../../store/useAuthStore';

export const uploadProfileImage = async (localUri: string): Promise<string> => {
  const user = useAuthStore.getState().user;
  if (!user) throw new Error('No active session.');

  const filename = `profile-images/${user.uid}.jpg`;
  const ref = storage().ref(filename);

  await ref.putFile(localUri);
  return ref.getDownloadURL();
};
