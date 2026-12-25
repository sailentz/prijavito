/**
 * Areas of a photo to blur (faces). All coordinates are fractions of the
 * upright photo, 0..1, with the origin in the top-left corner, so they stay
 * valid whatever size the photo is drawn or saved at.
 */
export interface BlurBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Face detectors return a tight box around the face; blur hair and chin too. */
export const FACE_GROW_WIDTH = 1.6;
export const FACE_GROW_HEIGHT = 1.8;

/** A tap adds a square this big, as a fraction of the photo's shorter side. */
export const TAP_BOX_SIZE = 0.12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Keeps a box inside the photo, cutting off whatever sticks out. */
export function clampBox(b: BlurBox): BlurBox {
  const x1 = clamp01(b.x);
  const y1 = clamp01(b.y);
  const x2 = clamp01(b.x + b.width);
  const y2 = clamp01(b.y + b.height);
  return { x: x1, y: y1, width: Math.max(0, x2 - x1), height: Math.max(0, y2 - y1) };
}

/** Grows a detected face box around its centre, a little more upwards (hair). */
export function growFaceBox(face: BlurBox): BlurBox {
  const w = face.width * FACE_GROW_WIDTH;
  const h = face.height * FACE_GROW_HEIGHT;
  const cx = face.x + face.width / 2;
  const cy = face.y + face.height / 2 - face.height * 0.1;
  return clampBox({ x: cx - w / 2, y: cy - h / 2, width: w, height: h });
}

/** Keeps only usable detector output: finite numbers, a real size. */
export function faceBoxesToBlur(faces: BlurBox[]): BlurBox[] {
  return faces
    .filter((f) => [f.x, f.y, f.width, f.height].every(Number.isFinite) && f.width > 0 && f.height > 0)
    .map(growFaceBox)
    .filter((b) => b.width > 0 && b.height > 0);
}

/**
 * The square added where the user tapped. `aspect` is the photo's width
 * divided by its height. Near an edge the square is moved inside the photo
 * rather than cut off, so it keeps its full size.
 */
export function tapBox(x: number, y: number, aspect: number, size = TAP_BOX_SIZE): BlurBox {
  const width = Math.min(1, aspect >= 1 ? size / aspect : size);
  const height = Math.min(1, aspect >= 1 ? size : size * aspect);
  const left = Math.min(1 - width, Math.max(0, x - width / 2));
  const top = Math.min(1 - height, Math.max(0, y - height / 2));
  return { x: left, y: top, width, height };
}

/** Index of the topmost box under a point, or -1. */
export function boxAt(boxes: BlurBox[], x: number, y: number): number {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) return i;
  }
  return -1;
}

/** "lice" or "lica", for Serbian counts (1 lice, 2 lica, 5 lica, 21 lice). */
export function liceWord(n: number): string {
  return n % 10 === 1 && n % 100 !== 11 ? 'lice' : 'lica';
}
