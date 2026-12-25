import FaceDetect, { type FaceBox } from './src/FaceDetectModule';

export type { FaceBox };

/** Whether this build can find faces on the phone. */
export const isAvailable = FaceDetect != null;

/**
 * Finds faces in a photo file, on the phone only. Boxes are fractions (0..1)
 * of the upright photo, origin top-left. Throws if the search fails.
 */
export async function detectFaces(uri: string): Promise<FaceBox[]> {
  if (!FaceDetect) throw new Error('Face detection is not available in this build');
  return FaceDetect.detectFaces(uri);
}
