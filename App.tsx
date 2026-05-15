import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { RootNavigator } from './src/navigation';
import { LoadingSpinner, AppToast } from './src/shared/components';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    'Manrope-ExtraBold': require('./assets/fonts/Manrope/Manrope-ExtraBold.ttf'),
    'Manrope-Bold':      require('./assets/fonts/Manrope/Manrope-Bold.ttf'),
    'Manrope-SemiBold':  require('./assets/fonts/Manrope/Manrope-SemiBold.ttf'),
    'Manrope-Medium':    require('./assets/fonts/Manrope/Manrope-Medium.ttf'),
    'PublicSans-Regular': require('./assets/fonts/Public_Sans/PublicSans-Regular.ttf'),
    'PublicSans-Medium':  require('./assets/fonts/Public_Sans/PublicSans-Medium.ttf'),
    'PublicSans-Bold':    require('./assets/fonts/Public_Sans/PublicSans-Bold.ttf'),
    'PublicSans-Italic':      require('./assets/fonts/Public_Sans/PublicSans-Italic.ttf'),
    'PublicSans-ThinItalic':  require('./assets/fonts/Public_Sans/PublicSans-ThinItalic.ttf'),
  });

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
