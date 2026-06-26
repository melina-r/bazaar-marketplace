import { useEffect, useState } from 'react';
import { getPublicProfile } from './services/profileService';
import { formatPublicProfileName } from './formatPublicProfileName';

export const useSellerDisplayNames = (sellerIds: string[]) => {
  const [names, setNames] = useState<Record<string, string>>({});

  useEffect(() => {
    const uniqueIds = [...new Set(sellerIds.filter(Boolean))];
    if (uniqueIds.length === 0) {
      setNames({});
      return;
    }

    let cancelled = false;

    void Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const profile = await getPublicProfile(id);
          return [id, formatPublicProfileName(profile)] as const;
        } catch {
          return [id, 'Seller'] as const;
        }
      }),
    ).then((entries) => {
      if (!cancelled) setNames(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
  }, [sellerIds]);

  return names;
};
