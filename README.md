# Grapheme Edit Cases

[Check emoji backspace with Intl.Segmenter](https://idiotlabs.github.io/oss-tools/guides/emoji-backspace/)

[![npm version](https://img.shields.io/npm/v/grapheme-edit-cases)](https://www.npmjs.com/package/grapheme-edit-cases) [![CI](https://github.com/idiotlabs/grapheme-edit-cases/actions/workflows/ci.yml/badge.svg)](https://github.com/idiotlabs/grapheme-edit-cases/actions/workflows/ci.yml)

```sh
npm install -D grapheme-edit-cases
```

Unicode editing test cases with UTF-8 and UTF-16 cursor coordinates for backspace, deletion, movement and limits.

## Test an editor with Intl.Segmenter

This example checks an independent grapheme backspace handler against the published vectors. Replace the handler with your editor’s implementation. Save as `intl-segmenter.mjs` and run `node intl-segmenter.mjs` in your project.

```js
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
```

## Library reference

For a local checkout or packed tarball:

```sh
npm install /path/to/grapheme-edit-cases
```

```js
import { applyEdit, loadCases } from 'grapheme-edit-cases';
import assert from 'node:assert/strict';

for (const c of await loadCases()) {
  const result = applyEdit({ ...c.input, operation: c.operation, profile: c.profile });
  assert.deepEqual(result, c.expected, c.id);
}
```

`loadCases()` returns case objects with `id`, `sentenceId`, `profile`, `input`, `operation` and `expected`. Cursor offsets start at zero and must agree in both encodings. `splitUnits(text, profile)` exposes the unit boundaries used by the editor.

## Editing policies

The `grapheme` profile uses the runtime's `Intl.Segmenter`. The `codepoint` profile moves and deletes one Unicode code point at a time and can split a visible character. These are explicit test policies. They do not claim to reproduce every operating system or input method.

`left` and `right` move one unit. `backspace` removes the preceding unit and `delete` removes the following unit. `{ type: 'limit', max: N }` keeps the first N units and clamps the cursor to the retained text. After an edit, if neighboring graphemes join, the cursor moves to the next boundary. Invalid coordinates and unpaired surrogates are rejected.

The corpus annotations are in `fixtures/cases.json`. Node's Unicode data can vary by version, so record the runtime version when reporting a segmentation difference. Python's standard library example verifies the vectors using the supplied grapheme annotations:

```sh
python3 examples/verify.py
```

## Development

```sh
npm ci
npm test
npm run generate
python3 tools/generate.py --check
```

Requires Node 18 or later with `Intl.Segmenter` and Python 3. The generator uses manually annotated synthetic graphemes. See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under [MIT](LICENSE).
