import { ImageFormat, Skia, matchFont } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { formatDateTimeSr } from '@prijavi/shared';

export interface RawPhoto {
  uri: string;
  width: number;
  height: number;
  takenAt: number;
  lat: number;
  lon: number;
  accuracy: number;
}

export interface StampedPhoto {
  uri: string;
  hash: string;
}

/**
 * Resizes a photo, burns the stamp (date and time, address, report ID) into
 * its lower-left corner, saves it as JPEG and returns its SHA-256 fingerprint.
 * The fingerprint is computed on exactly the file that gets attached.
 */
export async function stampPhoto(
  photo: RawPhoto,
  lines: { address: string; id: string },
  opts: { longSide: number; quality: number; index: number },
): Promise<StampedPhoto> {
  const bytes = await new File(photo.uri).bytes();
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
  if (!image) throw new Error('Cannot decode photo');

  const srcW = image.width();
  const srcH = image.height();
  const scale = Math.min(1, opts.longSide / Math.max(srcW, srcH));
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);

  const surface = Skia.Surface.Make(w, h);
  if (!surface) throw new Error('Cannot create drawing surface');
  const canvas = surface.getCanvas();
  canvas.drawImageRect(image, Skia.XYWHRect(0, 0, srcW, srcH), Skia.XYWHRect(0, 0, w, h), Skia.Paint());

  // Stamp: three lines on a dark band, sized relative to the photo.
  const fontSize = Math.max(18, Math.round(w / 42));
  const font = matchFont({ fontFamily: Platform.select({ ios: 'Helvetica', default: 'sans-serif' }), fontSize, fontWeight: 'bold' });
  const text = [formatDateTimeSr(new Date(photo.takenAt)), lines.address, lines.id];
  const pad = Math.round(fontSize * 0.6);
  const lineH = Math.round(fontSize * 1.3);
  const bandW = Math.min(w - pad * 2, Math.max(...text.map((t) => font.measureText(t).width)) + pad * 2);
  const bandH = lineH * text.length + pad;
  const bandX = pad;
  const bandY = h - bandH - pad;

  const band = Skia.Paint();
  band.setColor(Skia.Color('rgba(0,0,0,0.6)'));
  canvas.drawRect(Skia.XYWHRect(bandX, bandY, bandW, bandH), band);

  const ink = Skia.Paint();
  ink.setColor(Skia.Color('white'));
  text.forEach((t, i) => canvas.drawText(t, bandX + pad, bandY + pad / 2 + lineH * (i + 1) - lineH * 0.25, ink, font));

  surface.flush();
  const out = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, opts.quality);

  const file = new File(Paths.cache, `prijava-${lines.id}-${opts.index + 1}.jpg`);
  if (file.exists) file.delete();
  file.create();
  await file.write(out);
  const hash = await file.digest('SHA-256');
  return { uri: file.uri, hash };
}

/** Removes the stamped and raw photo files of a finished report. */
export function deletePhotos(uris: string[]): void {
  for (const uri of uris) {
    try {
      const f = new File(uri);
      if (f.exists) f.delete();
    } catch {
      // already gone
    }
  }
}
