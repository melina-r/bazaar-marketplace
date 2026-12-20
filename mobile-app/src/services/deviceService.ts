import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { api } from './api';
import { requireAuthToken } from './requireAuthToken';

const projectId: string = Constants.expoConfig?.extra?.eas?.projectId;

export async function registerDeviceToken(): Promise<void> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;

  const { data: pushToken } = await Notifications.getExpoPushTokenAsync({ projectId });

  const authToken = await requireAuthToken();
  await api.post('/api/devices', { pushToken, platform: Platform.OS }, { authToken });
}

export async function unregisterDeviceToken(): Promise<void> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;

  const { data: pushToken } = await Notifications.getExpoPushTokenAsync({ projectId });

  const authToken = await requireAuthToken();
  await api.delete(`/api/devices/${encodeURIComponent(pushToken)}`, { authToken });
}
