import { useEffect, useState } from 'react';
import { auth } from '../../../services/firebase';
import { getProfileInformation } from '../services/profileService';
import { Profile } from '../types';

export const useProfile = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        if (isMounted) {
          setError('No active session found.');
          setIsLoading(false);
        }
        return;
      }

      try {
        const token = await currentUser.getIdToken();
        const data = await getProfileInformation(token, currentUser.uid);
        if (isMounted) setProfile(data);
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Could not load profile.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    load();
    return () => { isMounted = false; };
  }, []);

  return { profile, isLoading, error };
};
