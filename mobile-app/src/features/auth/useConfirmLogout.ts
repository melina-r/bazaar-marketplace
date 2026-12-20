import { Alert, InteractionManager } from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';

export const useConfirmLogout = () => {
  const logout = useAuthStore((state) => state.logout);

  return () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          InteractionManager.runAfterInteractions(async () => {
            try {
              await logout();
            } catch (error) {
              console.error('Error signing out:', error);
            }
          });
        },
      },
    ]);
  };
};
