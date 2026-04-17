export default {
  expo: {
    name: '',
    slug: 'bazaar-mobile-app',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/tentative-logo.png',
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'com.bazaar.mobile',
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      package: 'com.bazaar.mobile',
      googleServicesFile: './google-services.json'
    },
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL,
      eas: {
        projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID,
      },
    },
    plugins: ['@react-native-firebase/app', 'expo-secure-store', 'expo-font', 'expo-image-picker'],
  },
};
