import React, { useEffect } from 'react';
import { Linking } from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { RootNavigator } from './src/navigation';
import { LoadingSpinner, AppToast } from './src/shared/components';
import { navigationRef } from './src/services/navigationService';
import {
  configureNotificationHandler,
  requestNotificationPermissions,
  setupNotificationChannels,
  handleNotificationNavigation,
} from './src/services/notificationService';

try {
  configureNotificationHandler();
} catch (e) {
  console.warn('[Notifications] handler setup failed:', e);
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    'Manrope-ExtraBold': require('./assets/fonts/Manrope/Manrope-ExtraBold.ttf'),
    'Manrope-Bold': require('./assets/fonts/Manrope/Manrope-Bold.ttf'),
    'Manrope-SemiBold': require('./assets/fonts/Manrope/Manrope-SemiBold.ttf'),
    'Manrope-Medium': require('./assets/fonts/Manrope/Manrope-Medium.ttf'),
    'PublicSans-Regular': require('./assets/fonts/Public_Sans/PublicSans-Regular.ttf'),
    'PublicSans-Medium': require('./assets/fonts/Public_Sans/PublicSans-Medium.ttf'),
    'PublicSans-Bold': require('./assets/fonts/Public_Sans/PublicSans-Bold.ttf'),
    'PublicSans-Italic': require('./assets/fonts/Public_Sans/PublicSans-Italic.ttf'),
    'PublicSans-ThinItalic': require('./assets/fonts/Public_Sans/PublicSans-ThinItalic.ttf'),
  });

  useEffect(() => {
    requestNotificationPermissions().then((granted) => {
      if (!granted) return;
      setupNotificationChannels().catch((e) => console.warn('[Notifications] channel setup failed:', e));
    });

    const foregroundSub = Notifications.addNotificationReceivedListener(() => {});

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      handleNotificationNavigation(
        response.notification.request.content.data as Record<string, unknown>,
      );
    });

    const lastResponse = Notifications.getLastNotificationResponse();
    if (lastResponse) {
      const data = lastResponse.notification.request.content.data as Record<string, unknown>;
      const tryNavigate = () => {
        if (navigationRef.isReady()) {
          handleNotificationNavigation(data);
        } else {
          setTimeout(tryNavigate, 50);
        }
      };
      tryNavigate();
    }

    return () => {
      foregroundSub.remove();
      responseSub.remove();
    };
  }, []);

  useEffect(() => {
    const handleDeepLink = ({ url }: { url: string }) => {
      let screen: 'CheckoutSuccess' | 'CheckoutFailure' | null = null;
      if (url.includes('/payment/success')) screen = 'CheckoutSuccess';
      else if (url.includes('/payment/cancel')) screen = 'CheckoutFailure';
      if (!screen) return;

      const orderIdMatch = url.match(/[?&]orderId=(\d+)/);
      const orderId = orderIdMatch ? parseInt(orderIdMatch[1], 10) : undefined;

      const target = screen;
      const tryNavigate = () => {
        if (navigationRef.isReady()) {
          navigationRef.dispatch(
            CommonActions.navigate('CartFlow', {
              screen: target,
              params: orderId != null ? { orderId } : undefined,
            }),
          );
        } else {
          setTimeout(tryNavigate, 50);
        }
      };
      tryNavigate();
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink({ url });
    });

    return () => subscription.remove();
  }, []);

  if (fontError) {
    console.error('Font loading error:', fontError);
  }

  if (!fontsLoaded) {
    return <LoadingSpinner />;
  }

  return (
    <SafeAreaProvider>
      <RootNavigator />
      <AppToast />
    </SafeAreaProvider>
  );
}
