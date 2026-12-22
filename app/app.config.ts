/// <reference types="node" />
import type { ExpoConfig } from 'expo/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Production builds refuse to start while operator details are placeholders.
const profile = process.env.EAS_BUILD_PROFILE;
if (profile === 'production') {
  // process.cwd() is the app folder; __dirname doesn't exist when the config is loaded as an ES module.
  const operator = readFileSync(join(process.cwd(), '..', 'shared', 'src', 'operator.ts'), 'utf8');
  const left = operator.match(/\{\{OPERATOR_[A-Z_]+\}\}/g);
  if (left) {
    throw new Error(`Fill in shared/src/operator.ts before a production build. Missing: ${[...new Set(left)].join(', ')}`);
  }
}

const EAS_PROJECT_ID = '733ffea5-f3a9-4ebc-94da-bd6c6f05ed8b'; // expo.dev project "prijavi-to"

const config: ExpoConfig = {
  name: 'Prijavi To',
  slug: 'prijavi-to',
  scheme: 'prijavi',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'to.prijavi.parking',
    supportsTablet: false,
    entitlements: {
      // App Attest (device integrity). "production" works for TestFlight and the App Store.
      'com.apple.developer.devicecheck.appattest-environment': 'production',
    },
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'to.prijavi.parking',
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    // Only what the app needs: no microphone, no background location.
    blockedPermissions: ['android.permission.RECORD_AUDIO', 'android.permission.ACCESS_BACKGROUND_LOCATION'],
  },
  plugins: [
    'expo-router',
    [
      'expo-camera',
      {
        cameraPermission: 'Kamera je potrebna da slikaš nepropisno parkirano vozilo.',
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission: 'Lokacija je potrebna da prijava ima tačnu adresu i koordinate.',
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
      },
    ],
    ['expo-notifications', { enableRemoteNotifications: false, color: '#C8102E' }],
    ['expo-secure-store', { faceIDPermission: false }],
    'expo-mail-composer',
    './plugins/withMlkitOcrModel',
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    // Filled from environment variables at build time (see README).
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    androidCloudProjectNumber: process.env.EXPO_PUBLIC_ANDROID_CLOUD_PROJECT_NUMBER,
    // Expo project ID (not a secret). Set once after creating the project on expo.dev.
    eas: { projectId: process.env.EAS_PROJECT_ID ?? EAS_PROJECT_ID },
  },
};

export default config;
