import * as AppIntegrity from '@expo/app-integrity';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { attestKey, getChallenge } from './api';
import { ANDROID_CLOUD_PROJECT_NUMBER } from './config';

/**
 * Device integrity proof for one report registration.
 * - Android: Google Play Integrity token bound to the SHA-256 of the payload.
 * - iOS: App Attest assertion over the payload, with a key attested once per install.
 * Any failure returns an empty object: the server then marks the report
 * "unverified" (kept, but not published while INTEGRITY_MODE is enforce/record rules apply).
 */
export async function integrityFor(payload: string, deviceKey: string): Promise<{
  androidToken?: string; iosKeyId?: string; iosAssertion?: string;
}> {
  try {
    if (Platform.OS === 'android') {
      if (!ANDROID_CLOUD_PROJECT_NUMBER) return {};
      await prepareAndroid();
      const requestHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, payload);
      const androidToken = await AppIntegrity.requestIntegrityCheckAsync(requestHash);
      return { androidToken };
    }
    if (Platform.OS === 'ios') {
      if (!AppIntegrity.isSupported) return {};
      const keyId = await ensureIosKey(deviceKey);
      if (!keyId) return {};
      const iosAssertion = await AppIntegrity.generateAssertionAsync(keyId, payload);
      return { iosKeyId: keyId, iosAssertion };
    }
  } catch (e) {
    console.warn('integrity', e);
  }
  return {};
}

let androidReady: Promise<void> | null = null;
function prepareAndroid(): Promise<void> {
  if (!androidReady) {
    androidReady = AppIntegrity.prepareIntegrityTokenProviderAsync(ANDROID_CLOUD_PROJECT_NUMBER).catch((e) => {
      androidReady = null;
      throw e;
    });
  }
  return androidReady;
}

const IOS_KEY = 'appattest-key-id';

/** Creates and attests an App Attest key once per install. */
async function ensureIosKey(deviceKey: string): Promise<string | null> {
  const existing = await SecureStore.getItemAsync(IOS_KEY);
  if (existing) return existing;
  const keyId = await AppIntegrity.generateKeyAsync();
  const { challenge } = await getChallenge();
  const attestation = await AppIntegrity.attestKeyAsync(keyId, challenge);
  await attestKey({ deviceKey, keyId, attestation, challenge });
  await SecureStore.setItemAsync(IOS_KEY, keyId);
  return keyId;
}

export async function forgetIosKey(): Promise<void> {
  await SecureStore.deleteItemAsync(IOS_KEY);
}
