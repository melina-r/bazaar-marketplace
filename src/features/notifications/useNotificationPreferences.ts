import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import { registerDeviceToken } from '../../services/deviceService';

export const useNotificationPreferences = () => {
  const [enabled, setEnabled] = useState(false);

  const syncPermissionState = useCallback(async () => {
    const { status } = await Notifications.getPermissionsAsync();
    setEnabled(status === 'granted');
  }, []);

  useEffect(() => {
    void syncPermissionState();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncPermissionState();
      }
    });

    return () => subscription.remove();
  }, [syncPermissionState]);

  const toggle = useCallback(async (value: boolean) => {
    if (value) {
      const { status } = await Notifications.requestPermissionsAsync();
      const granted = status === 'granted';
      setEnabled(granted);
      if (granted) {
        registerDeviceToken().catch(() => {});
      }
      return;
    }

    Linking.openSettings();
  }, []);

  return { enabled, toggle };
};
