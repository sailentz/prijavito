import { extractTextFromImage, isSupported } from 'expo-text-extractor';
import { findPlates } from '@prijavi/shared';

/**
 * Reads plate candidates from the raw photos, on the phone only (Apple Vision
 * on iPhone, Google ML Kit on Android). Runs on the photos before the stamp is
 * added, so the app never reads its own stamp. Never throws: any failure,
 * including the Android model not being downloaded yet, just means no suggestion.
 */
export async function recognizePlates(photoUris: string[]): Promise<string[]> {
  if (!isSupported) return [];
  const perPhoto: string[][] = [];
  for (const uri of photoUris) {
    try {
      perPhoto.push(await extractTextFromImage(uri));
    } catch {
      perPhoto.push([]);
    }
  }
  return findPlates(perPhoto).slice(0, 4);
}
