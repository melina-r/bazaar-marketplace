import React from 'react';
import { useGuestStore } from '../store/useGuestStore';
import { BuyerTabNavigator } from './BuyerTabNavigator';

export const GuestNavigator = () => {
  const requireAuth = useGuestStore((s) => s.requireAuth);

  const blockForGuest = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    requireAuth();
  };

  return <BuyerTabNavigator onBlockedTabPress={blockForGuest} />;
};
