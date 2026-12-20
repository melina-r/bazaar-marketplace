import * as Notifications from 'expo-notifications';
import { CommonActions } from '@react-navigation/native';
import { navigationRef } from './navigationService';
import { useAppModeStore } from '../store/useAppModeStore';
import { MODE_SPLASH_IN_MS } from '../navigation/modeTransitionTiming';

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function requestNotificationPermissions() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function setupNotificationChannels() {
  await Notifications.setNotificationChannelAsync('orders', {
    name: 'Actualizaciones de órdenes',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export function handleNotificationNavigation(data: Record<string, unknown>) {
  if (!navigationRef.isReady()) return;

  const store = useAppModeStore.getState();
  const needsModeSwitch = store.mode !== 'buyer';
  if (needsModeSwitch) store.setMode('buyer');

  const doNavigate = () => {
    if (data?.orderId) {
      navigationRef.dispatch(
        CommonActions.navigate('Tabs', {
          screen: 'OrdersTab',
          params: {
            screen: 'BuyerOrderDetail',
            params: { orderId: Number(data.orderId) },
          },
        }),
      );
    } else {
      navigationRef.dispatch(
        CommonActions.navigate('Tabs', {
          screen: 'OrdersTab',
          params: { screen: 'PurchaseHistory' },
        }),
      );
    }
  };

  if (needsModeSwitch) {
    setTimeout(doNavigate, MODE_SPLASH_IN_MS + 100);
  } else {
    doNavigate();
  }
}
