import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '../../../services/firebase';
import { useAuthStore } from '../../../store/useAuthStore';

const USE_LOCAL_STORAGE = process.env.EXPO_PUBLIC_USE_LOCAL_STORAGE === 'true';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const uploadProfileImage = async (localUri: string): Promise<string> => {
  // Keep Storage initialization below the flag check so local-only setups
  // without a configured Firebase Storage bucket are never touched.
  if (USE_LOCAL_STORAGE) return localUri;

  const user = useAuthStore.getState().user;
  if (!user) throw new Error('No active session.');

  const response = await fetch(localUri);
  if (!response.ok) throw new Error('Failed to read local image.');
  const blob = await response.blob();

  if (!blob.type.startsWith('image/')) throw new Error('Selected file is not an image.');
  if (blob.size > MAX_IMAGE_BYTES) throw new Error('Image exceeds the 5 MB limit.');

  const storage = getStorage(app);
  const storageRef = ref(storage, `profile-images/${user.uid}`);
  await uploadBytes(storageRef, blob, {
    contentType: blob.type,
    cacheControl: 'public, max-age=3600',
  });
  return getDownloadURL(storageRef);
};
