import { ClipOp, FilterMode, ImageFormat, MipmapMode, Skia, TileMode, matchFont } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { formatDateTimeSr, type BlurBox } from '@prijavi/shared';

export interface RawPhoto {
  uri: string;
  width: number;
  height: number;
  takenAt: number;
  lat: number;
  lon: number;
  accuracy: number;
  /**
   * True once faces have been blurred into the file (or none were marked).
   * From then on the unblurred original no longer exists on the phone.
   */
  cleaned?: boolean;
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

/** Long side of the blurred copy. Larger than the sent photo so the plate stays readable. */
const CLEAN_LONG_SIDE = 3000;
const CLEAN_QUALITY = 92;

/**
 * Bakes the blur into the photo: each box is first reduced to a few coarse
 * blocks and then blurred, so the face cannot be recovered from the file.
 * Saves a new file, deletes the original and returns the cleaned photo.
 * Without boxes the file is kept as it is (nothing to hide) and only marked.
 */
export async function blurPhoto(photo: RawPhoto, boxes: BlurBox[]): Promise<RawPhoto> {
  if (boxes.length === 0) return { ...photo, cleaned: true };

  const bytes = await new File(photo.uri).bytes();
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
  if (!image) throw new Error('Cannot decode photo');
  const srcW = image.width();
  const srcH = image.height();
  const scale = Math.min(1, CLEAN_LONG_SIDE / Math.max(srcW, srcH));
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);

  const surface = Skia.Surface.Make(w, h);
  if (!surface) throw new Error('Cannot create drawing surface');
  const canvas = surface.getCanvas();
  canvas.drawImageRect(image, Skia.XYWHRect(0, 0, srcW, srcH), Skia.XYWHRect(0, 0, w, h), Skia.Paint());

  for (const b of boxes) {
    const src = Skia.XYWHRect(b.x * srcW, b.y * srcH, b.width * srcW, b.height * srcH);
    const dst = Skia.XYWHRect(b.x * w, b.y * h, b.width * w, b.height * h);
    if (dst.width < 1 || dst.height < 1) continue;

    // 1. Average the area down to about 8 blocks across.
    const cols = 8;
    const rows = Math.max(1, Math.round((cols * dst.height) / dst.width));
    const tiny = Skia.Surface.Make(cols, rows);
    if (!tiny) throw new Error('Cannot create drawing surface');
    tiny.getCanvas().drawImageRectOptions(image, src, Skia.XYWHRect(0, 0, cols, rows), FilterMode.Linear, MipmapMode.Linear);
    tiny.flush();
    const blocks = tiny.makeImageSnapshot();

    // 2. Draw the blocks back over the face, blurred, inside a rounded shape.
    const sigma = Math.max(4, Math.max(dst.width, dst.height) / 8);
    const paint = Skia.Paint();
    paint.setImageFilter(Skia.ImageFilter.MakeBlur(sigma, sigma, TileMode.Clamp, null));
    const radius = Math.min(dst.width, dst.height) * 0.3;
    canvas.save();
    canvas.clipRRect(Skia.RRectXY(dst, radius, radius), ClipOp.Intersect, true);
    canvas.drawImageRectOptions(blocks, Skia.XYWHRect(0, 0, cols, rows), dst, FilterMode.Linear, MipmapMode.None, paint);
    canvas.restore();
  }

  surface.flush();
  const out = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, CLEAN_QUALITY);
  const file = new File(Paths.cache, `foto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`);
  file.create();
  await file.write(out);
  deletePhotos([photo.uri]);
  return { ...photo, uri: file.uri, width: w, height: h, cleaned: true };
}

/**
 * Deletes photos a closed or crashed session left behind: the camera's
 * unblurred originals and blurred copies. Run at app start, when no report
 * is open. Stamped attachments are left alone: a mail app may still be
 * sending them; they are removed when the user starts a new report.
 */
export function sweepLeftoverPhotos(): void {
  try {
    const camera = new Directory(Paths.cache, 'Camera');
    if (camera.exists) camera.delete();
  } catch {
    // nothing to do
  }
  try {
    for (const entry of new Directory(Paths.cache).list()) {
      if (entry instanceof File && entry.name.startsWith('foto-')) entry.delete();
    }
  } catch {
    // nothing to do
  }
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
