import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { useAuthStore } from '../store';
import { LoadingSpinner } from '../shared/components';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../services/firebase';

export const RootNavigator = () => {
  let loading = true; // TODO: Implement loading state properly;
  
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      
    });
    loading = false; 
    return unsub;
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <NavigationContainer>
      {user ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
};
