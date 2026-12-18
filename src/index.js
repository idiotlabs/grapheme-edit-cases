import { readFile } from 'node:fs/promises';

const segmenter = new Intl.Segmenter('und', { granularity: 'grapheme' });
function checkText(text) {
  if (typeof text !== 'string') throw new TypeError('Expected a string');
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(++i);
      if (!(next >= 0xdc00 && next <= 0xdfff)) throw new RangeError('Unpaired surrogate');
    } else if (code >= 0xdc00 && code <= 0xdfff) throw new RangeError('Unpaired surrogate');
  }
}

/** Return units for an explicit editing policy. */
export function splitUnits(text, profile = 'grapheme') {
  checkText(text);
  if (profile === 'grapheme') return Array.from(segmenter.segment(text), s => s.segment);
  if (profile === 'codepoint') return Array.from(text);
  throw new RangeError('Unknown editing profile');
}
function cursorAt(text, utf16) {
  return { utf8: Buffer.byteLength(text.slice(0, utf16), 'utf8'), utf16 };
}
/** Apply one edit at a cursor expressed in both UTF-8 bytes and UTF-16 units. */
export function applyEdit({ text, cursor, operation, profile = 'grapheme' }) {
  const units = splitUnits(text, profile);
  const offsets = [0];
  for (const unit of units) offsets.push(offsets.at(-1) + unit.length);
  const pos = offsets.indexOf(cursor?.utf16);
  if (pos < 0 || cursor.utf8 !== cursorAt(text, offsets[pos]).utf8) throw new RangeError('Cursor must be a matching unit boundary');
  if (!operation || typeof operation.type !== 'string') throw new TypeError('Expected an operation');
  let start = pos, end = pos, next = pos;
  switch (operation.type) {
    case 'left': next = Math.max(0, pos - 1); break;
    case 'right': next = Math.min(units.length, pos + 1); break;
    case 'backspace': start = Math.max(0, pos - 1); next = start; break;
    case 'delete': end = Math.min(units.length, pos + 1); break;
    case 'limit':
      if (!Number.isSafeInteger(operation.max) || operation.max < 0) throw new RangeError('Limit must be a nonnegative integer');
      end = units.length; start = Math.min(operation.max, units.length); next = Math.min(pos, start); break;
    default: throw new RangeError('Unknown edit operation');
  }
  const result = units.slice(0, start).concat(units.slice(end)).join('');
  const desiredOffset = units.slice(0, next).join('').length;
  // Deleting a separator can join adjacent graphemes. Move to the next
  // boundary so the returned cursor can be used in a subsequent edit.
  let nextOffset = 0;
  for (const unit of splitUnits(result, profile)) {
    if (nextOffset >= desiredOffset) break;
    nextOffset += unit.length;
  }
  return { text: result, cursor: cursorAt(result, nextOffset) };
}
/** Load the published synthetic cases with their expected results. */
export async function loadCases() {
  const corpus = JSON.parse(await readFile(new URL('../fixtures/cases.json', import.meta.url), 'utf8'));
  return corpus.cases;
}
