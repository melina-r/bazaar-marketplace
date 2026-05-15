import React from 'react';
import { useGuestStore } from '../store/useGuestStore';
import { TabNavigator } from './TabNavigator';

export const GuestNavigator = () => {
  const requireAuth = useGuestStore((s) => s.requireAuth);

  const blockForGuest = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    requireAuth();
  };

  return <TabNavigator onBlockedTabPress={blockForGuest} />;
};
