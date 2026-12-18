#!/usr/bin/env python3
"""Generate edit vectors from manually annotated synthetic grapheme units."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'fixtures' / 'cases.json'
# Prefix and suffix contain one grapheme per code point. The middle value is
# one manually annotated grapheme, including sequences of several code points.
SENTENCES = [
    ('developer', 'Hello ', '👩🏽‍💻', '!'),
    ('flag', 'Meet ', '🇰🇷', ' today.'),
    ('family', 'Family ', '👨‍👩‍👧‍👦', ' photo.'),
    ('coffee', 'Coffee ', '☕️', ' is ready.'),
    ('accent', 'Cafe ', 'e\u0301', ' menu.'),
    ('hangul', '오늘 ', '한', ' 글을 써요.'),
    ('thumb', '새 표정 ', '👍🏽', ' 봤어.'),
    ('kana', 'かな ', 'か\u3099', ' の例。'),
    ('arabic', 'هذا ', 'نَ', ' هنا.'),
    ('keycap', 'Press ', '1️⃣', ' now.'),
    ('newline', 'Line one', '\r\n', 'Line two'),
    ('rainbow', 'Flag ', '🏳️‍🌈', ' waves.'),
    ('devanagari', 'Read ', 'कि', ' aloud.'),
]

def cursor(units, pos):
    prefix = ''.join(units[:pos])
    return {'utf8': len(prefix.encode('utf-8')), 'utf16': len(prefix.encode('utf-16-le')) // 2}

def edit(units, pos, operation):
    kind = operation['type']
    result, next_pos = units[:], pos
    if kind == 'left': next_pos = max(0, pos - 1)
    elif kind == 'right': next_pos = min(len(units), pos + 1)
    elif kind == 'backspace' and pos:
        del result[pos - 1]
        next_pos = pos - 1
    elif kind == 'delete' and pos < len(units): del result[pos]
    elif kind == 'limit':
        result = result[:operation['max']]
        next_pos = min(pos, len(result))
    return {'text': ''.join(result), 'cursor': cursor(result, next_pos)}

def generate():
    sentences, cases = [], []
    for name, prefix, special, suffix in SENTENCES:
        units = list(prefix) + [special] + list(suffix)
        sentences.append({'id': name, 'graphemes': units})
        for profile in ('grapheme', 'codepoint'):
            profile_units = units if profile == 'grapheme' else list(''.join(units))
            before = len(prefix)
            after = before + (1 if profile == 'grapheme' else len(special))
            for kind, pos in [('left', after), ('right', before), ('backspace', after), ('delete', before), ('limit', after)]:
                operation = {'type': kind}
                if kind == 'limit': operation['max'] = before + 1
                cases.append({
                    'id': f'{name}-{profile}-{kind}', 'sentenceId': name, 'profile': profile,
                    'input': {'text': ''.join(profile_units), 'cursor': cursor(profile_units, pos)},
                    'operation': operation, 'expected': edit(profile_units, pos, operation)
                })
    return {'sentences': sentences, 'cases': cases}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = (json.dumps(generate(), ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    if args.check:
        if not DEST.exists() or DEST.read_bytes() != data:
            raise SystemExit('Generated cases differ')
        print(f'Checked {len(SENTENCES)} sentences')
    else:
        DEST.parent.mkdir(exist_ok=True)
        DEST.write_bytes(data)
        print(f'Generated {len(SENTENCES)} sentences')

if __name__ == '__main__':
    main()
