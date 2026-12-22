import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const INSTALL_ID = 'install-id';
let deviceKeyCache: string | null = null;

/**
 * A random ID created on first launch and kept in the secure store. The
 * server only ever sees its SHA-256 hash ("device key"), used for the rate
 * limit and for "delete my data". It is not linked to any identity.
 */
export async function getDeviceKey(): Promise<string> {
  if (deviceKeyCache) return deviceKeyCache;
  let id = await SecureStore.getItemAsync(INSTALL_ID);
  if (!id) {
    id = Crypto.randomUUID();
    await SecureStore.setItemAsync(INSTALL_ID, id);
  }
  deviceKeyCache = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, id);
  return deviceKeyCache;
}

/** Forgets the install ID; the next launch creates a new device key. */
export async function resetDeviceKey(): Promise<void> {
  await SecureStore.deleteItemAsync(INSTALL_ID);
  deviceKeyCache = null;
}

export function randomBytes(n: number): Uint8Array {
  return Crypto.getRandomBytes(n);
}
