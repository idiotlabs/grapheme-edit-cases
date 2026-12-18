# Contributing

1. Add a synthetic sentence and its intended middle grapheme to `SENTENCES` in `tools/generate.py`. Prefix and suffix must have one grapheme per code point.
2. Run `npm run generate` and inspect the resulting boundaries, operations and UTF-8 and UTF-16 coordinates.
3. Run `npm ci` and `npm test`. Describe the editing policy and runtime version when reporting differences.

Use fictional text. Include a minimal case and the expected behavior when proposing another policy.
