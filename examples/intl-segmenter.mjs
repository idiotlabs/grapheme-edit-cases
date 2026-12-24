import assert from 'node:assert/strict';
import { loadCases } from 'grapheme-edit-cases';

const segmenter = new Intl.Segmenter('und', { granularity: 'grapheme' });

// Replace this function with the backspace handler from your editor.
function backspace(text, cursor) {
  const preceding = cursor > 0 ? segmenter.segment(text).containing(cursor - 1) : null;
  const start = preceding?.index ?? cursor;
  const result = text.slice(0, start) + text.slice(cursor);
  return {
    text: result,
    cursor: { utf16: start, utf8: Buffer.byteLength(result.slice(0, start)) }
  };
}

const cases = (await loadCases()).filter(c =>
  c.profile === 'grapheme' && c.operation.type === 'backspace'
);
assert.ok(cases.length > 0);
for (const c of cases) {
  assert.deepEqual(backspace(c.input.text, c.input.cursor.utf16), c.expected, c.id);
}
console.log(`Checked ${cases.length} grapheme backspace cases`);
