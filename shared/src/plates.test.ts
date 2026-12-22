import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPlates, formatPlate, platesInText } from './plates';

test('clean plate text', () => {
  assert.deepEqual(platesInText('BG 1234-AB'), ['BG 1234-AB']);
  assert.deepEqual(platesInText('NS 123-CD'), ['NS 123-CD']);
  assert.deepEqual(platesInText('BG 12345-ŠĐ'), ['BG 12345-ŠĐ']);
});

test('messy OCR: crest symbols, no dash, lower case, extra spaces', () => {
  assert.deepEqual(platesInText('BG ⚜ 1234 AB'), ['BG 1234-AB']);
  assert.deepEqual(platesInText('bg*1234-ab'), ['BG 1234-AB']);
  assert.deepEqual(platesInText('SRB BG  1234–AB'), ['BG 1234-AB']);
});

test('look-alike characters are corrected in the right part', () => {
  assert.deepEqual(platesInText('BG 12O4-AB'), ['BG 1204-AB']); // letter O read in the digits
  assert.deepEqual(platesInText('8G 1234-A8'), ['BG 1234-AB']); // digit 8 read in the letters
});

test('ordinary words and numbers are not plates', () => {
  assert.deepEqual(platesInText('PARKING ZABRANJEN'), []);
  assert.deepEqual(platesInText('Bulevar kralja Aleksandra 73'), []);
  assert.deepEqual(platesInText('BOIL SOIL'), []);
  assert.deepEqual(platesInText('22.12.2026. u 14:03'), []);
});

test('candidates across photos: known codes first, then frequency', () => {
  const photos = [
    ['SRB', 'BG', '1234-AB', 'AUDI'],
    ['BG 1234-AB'],
    ['XQ 555-AA', 'NS 777-CD'],
  ];
  assert.deepEqual(findPlates(photos), ['BG 1234-AB', 'NS 777-CD', 'XQ 555-AA']);
  assert.deepEqual(findPlates([['nema tablice']]), []);
});

test('typed plates are normalised', () => {
  assert.equal(formatPlate('bg1234ab'), 'BG 1234-AB');
  assert.equal(formatPlate('  bg 1234-ab '), 'BG 1234-AB');
  assert.equal(formatPlate('M AB 1234'), 'M AB 1234'); // foreign plate left as typed
});
