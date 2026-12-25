import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxAt, clampBox, faceBoxesToBlur, growFaceBox, liceWord, tapBox } from './blur';

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('a face box grows around the face, a bit more upwards', () => {
  const b = growFaceBox({ x: 0.4, y: 0.4, width: 0.1, height: 0.1 });
  close(b.width, 0.16);
  close(b.height, 0.18);
  close(b.x, 0.37);
  close(b.y, 0.4 + 0.05 - 0.01 - 0.09); // centre 0.45, raised by 0.01, half height 0.09
});

test('a face at the edge is cut to the photo, never outside it', () => {
  const b = growFaceBox({ x: 0, y: 0, width: 0.2, height: 0.2 });
  assert.equal(b.x, 0);
  assert.equal(b.y, 0);
  assert.ok(b.x + b.width <= 1 && b.y + b.height <= 1);
  const c = clampBox({ x: 0.9, y: 0.9, width: 0.5, height: 0.5 });
  close(c.width, 0.1);
  close(c.height, 0.1);
});

test('broken detector output is dropped', () => {
  const out = faceBoxesToBlur([
    { x: NaN, y: 0, width: 0.1, height: 0.1 },
    { x: 0.1, y: 0.1, width: 0, height: 0.1 },
    { x: 0.1, y: 0.1, width: 0.1, height: 0.1 },
  ]);
  assert.equal(out.length, 1);
});

test('a tap adds a square (in pixels) centred on the tap', () => {
  // 4:3 landscape photo: 12% of the height, so width = 0.12 / (4/3) = 0.09
  const b = tapBox(0.5, 0.5, 4 / 3);
  close(b.height, 0.12);
  close(b.width, 0.09);
  close(b.x + b.width / 2, 0.5);
  close(b.y + b.height / 2, 0.5);
  // portrait 3:4
  const p = tapBox(0.5, 0.5, 3 / 4);
  close(p.width, 0.12);
  close(p.height, 0.09);
});

test('a tap near the edge keeps the full size, moved inside', () => {
  const b = tapBox(0.99, 0.01, 1);
  close(b.width, 0.12);
  close(b.x, 0.88);
  close(b.y, 0);
});

test('tapping a box finds it; the topmost wins', () => {
  const boxes = [
    { x: 0.1, y: 0.1, width: 0.3, height: 0.3 },
    { x: 0.2, y: 0.2, width: 0.3, height: 0.3 },
  ];
  assert.equal(boxAt(boxes, 0.25, 0.25), 1);
  assert.equal(boxAt(boxes, 0.15, 0.15), 0);
  assert.equal(boxAt(boxes, 0.9, 0.9), -1);
});

test('Serbian word for faces', () => {
  assert.deepEqual([1, 2, 5, 11, 21, 22].map(liceWord), ['lice', 'lica', 'lica', 'lica', 'lice', 'lica']);
});
