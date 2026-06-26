import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer, CommonActions } from '@react-navigation/native';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { GuestNavigator } from './GuestNavigator';
import { LoadingSpinner, GuestAuthPromptModal, SessionRevokedModal } from '../shared/components';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useAuthStore } from '../store/useAuthStore';
import { useGuestStore } from '../store/useGuestStore';
import { useAppModeStore } from '../store/useAppModeStore';
import { navigationRef } from '../services/navigationService';
import { setUnauthorizedHandler } from '../services/api';

export const RootNavigator = () => {
  const user = useAuthStore((state) => state.user);
  const initializing = useAuthStore((state) => state.initializing);
  const isRegistering = useAuthStore((state) => state.isRegistering);
  const isGuest = useGuestStore((state) => state.isGuest);
  const setUser = useAuthStore((state) => state.setUser);
  const setInitializing = useAuthStore((state) => state.setInitializing);

  const wasAuthenticatedRef = useRef(false);
  const [sessionRevoked, setSessionRevoked] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setInitializing(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSessionRevoked(true);
    });
  }, []);

  const handleSessionRevokedDismiss = () => {
    setSessionRevoked(false);
    useAuthStore.getState().logout().catch(() => {});
  };

  const isAuthenticated = !!user && !isRegistering;

  useEffect(() => {
    if (isAuthenticated && !wasAuthenticatedRef.current) {
      const { pendingRoute, clearPendingRoute } = useGuestStore.getState();
      if (pendingRoute) {
        // Pending routes always belong to the buyer catalog, so land there.
        useAppModeStore.getState().setMode('buyer');
        const tryNavigate = () => {
          if (navigationRef.isReady()) {
            navigationRef.dispatch(
              CommonActions.navigate('Tabs', {
                screen: 'HomeTab',
                params: {
                  screen: pendingRoute.name,
                  params: pendingRoute.params,
                },
              })
            );
            clearPendingRoute();
          } else {
            setTimeout(tryNavigate, 50);
          }
        };
        setTimeout(tryNavigate, 0);
      }
    }
    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  if (initializing) {
    return <LoadingSpinner />;
  }

  const renderNavigator = () => {
    if (isAuthenticated) return <AppNavigator />;
    if (isGuest) return <GuestNavigator />;
    return <AuthNavigator />;
  };

  return (
    <NavigationContainer ref={navigationRef}>
      {renderNavigator()}
      <GuestAuthPromptModal />
      <SessionRevokedModal visible={sessionRevoked} onDismiss={handleSessionRevokedDismiss} />
    </NavigationContainer>
  );
};
