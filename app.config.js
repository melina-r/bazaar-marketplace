export default {
  expo: {
    name: 'Bazaar',
    slug: 'bazaar-mobile-app',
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
        foregroundImage: './assets/tentative-logo.png',
        backgroundColor: '#ffffff',
      },
      package: 'com.bazaar.mobile',
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json'
    },
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL,
      eas: {
        projectId: 'f28e1134-0d42-44f7-91a4-6c88b1eaab53',
      },
    },
    plugins: ['@react-native-firebase/app', 'expo-secure-store', 'expo-font', 'expo-image-picker'],
  },
};
