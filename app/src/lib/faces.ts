import { faceBoxesToBlur, type BlurBox } from '@prijavi/shared';
import { detectFaces, isAvailable } from '../../modules/face-detect';

export type FaceSearch = { ok: true; boxes: BlurBox[] } | { ok: false };

/**
 * Finds faces in a photo, on the phone only, and returns the areas to blur
 * (a bit larger than each face). Never throws: a failed search is reported
 * as `ok: false`, so the screen can ask the user to mark faces by hand.
 */
export async function findFacesToBlur(uri: string): Promise<FaceSearch> {
  if (!isAvailable) return { ok: false };
  try {
    return { ok: true, boxes: faceBoxesToBlur(await detectFaces(uri)) };
  } catch {
    return { ok: false };
  }
}
