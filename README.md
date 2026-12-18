# Grapheme Edit Cases

Synthetic Unicode editing vectors with expected text and cursor positions in UTF-8 bytes and UTF-16 code units. The corpus contains 13 sentences and 130 cases for movement, backspace, forward delete and length limits.

## Install from GitHub

```sh
npm install github:idiotlabs/grapheme-edit-cases#v0.1.0
```

## Install and use

Install from a local checkout or packed tarball:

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
