import { PublicProfile } from './types';

export const formatPublicProfileName = (profile: PublicProfile): string => {
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
  if (fullName) return fullName;
  if (profile.username) return `@${profile.username}`;
  return 'Seller';
};
