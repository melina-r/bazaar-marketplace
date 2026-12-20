import { useAuthStore } from '../store/useAuthStore';
import { useGuestStore } from '../store/useGuestStore';

// This function handles token access. It can manage GuestNavigation ensuring authentication requirement for guests when accessing protected endpoints. For authenticated users it returns the authentication token to continue using the app normally.

export const requireAuthToken = async (): Promise<string> => {
  const { user } = useAuthStore.getState();
  const { isGuest, requireAuth } = useGuestStore.getState();
  if (!user && isGuest) {
    requireAuth();
    throw new Error('Auth required');
  }
  if (!user) throw new Error('No authenticated user');
  return user.getIdToken();
};
