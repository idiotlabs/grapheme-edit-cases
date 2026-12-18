import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyEdit, splitUnits, loadCases } from 'grapheme-edit-cases';

const corpus = JSON.parse(readFileSync(new URL('../fixtures/cases.json', import.meta.url), 'utf8'));
assert.ok(corpus.sentences.length >= 10);
test('loads the published corpus', async () => assert.deepEqual(await loadCases(), corpus.cases));
for (const sentence of corpus.sentences) {
  test(`${sentence.id} matches the annotated graphemes`, () => {
    assert.deepEqual(splitUnits(sentence.graphemes.join('')), sentence.graphemes);
  });
}
for (const c of corpus.cases) {
  test(c.id, () => assert.deepEqual(applyEdit({ ...c.input, operation: c.operation, profile: c.profile }), c.expected));
}
test('moves the cursor forward when deletion joins regional indicators', () => {
  const text = '🇰x🇷';
  const expected = { text: '🇰🇷', cursor: { utf8: 8, utf16: 4 } };
  assert.deepEqual(applyEdit({ text, cursor: { utf8: 5, utf16: 3 }, operation: { type: 'backspace' } }), expected);
  assert.deepEqual(applyEdit({ text, cursor: { utf8: 4, utf16: 2 }, operation: { type: 'delete' } }), expected);
  assert.deepEqual(applyEdit({ ...expected, operation: { type: 'left' } }).cursor, { utf8: 0, utf16: 0 });
});
test('rejects invalid cursors, limits and malformed Unicode', () => {
  const edit = (extra) => applyEdit({ text: '👍🏽', cursor: { utf8: 0, utf16: 0 }, operation: { type: 'right' }, ...extra });
  assert.throws(() => edit({ cursor: { utf8: 4, utf16: 2 } }), RangeError);
  assert.throws(() => edit({ cursor: { utf8: 9, utf16: 0 } }), RangeError);
  assert.throws(() => edit({ operation: { type: 'limit', max: -1 } }), RangeError);
  assert.throws(() => edit({ profile: 'unknown' }), RangeError);
  assert.throws(() => splitUnits('\ud800'), RangeError);
  assert.throws(() => splitUnits('\udc00'), RangeError);
  assert.deepEqual(edit({ operation: { type: 'limit', max: 0 } }), { text: '', cursor: { utf8: 0, utf16: 0 } });
});
