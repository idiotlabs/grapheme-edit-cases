"""Verify the corpus with Python's standard library and annotated boundaries."""
import json
from pathlib import Path

CORPUS = Path(__file__).resolve().parents[1] / 'fixtures' / 'cases.json'

def cursor(units, pos):
    prefix = ''.join(units[:pos])
    return {'utf8': len(prefix.encode('utf-8')), 'utf16': len(prefix.encode('utf-16-le')) // 2}

def apply(case, graphemes):
    text = case['input']['text']
    units = graphemes[:] if case['profile'] == 'grapheme' else list(text)
    if ''.join(units) != text:
        raise ValueError('Sentence does not match its annotation')
    pos = next((i for i in range(len(units) + 1) if cursor(units, i) == case['input']['cursor']), None)
    if pos is None: raise ValueError('Invalid cursor')
    op = case['operation']
    kind = op['type']
    if kind == 'left': pos = max(0, pos - 1)
    elif kind == 'right': pos = min(len(units), pos + 1)
    elif kind == 'backspace' and pos:
        del units[pos - 1]
        pos -= 1
    elif kind == 'delete' and pos < len(units): del units[pos]
    elif kind == 'limit':
        units = units[:op['max']]
        pos = min(pos, len(units))
    return {'text': ''.join(units), 'cursor': cursor(units, pos)}

def main():
    corpus = json.loads(CORPUS.read_text(encoding='utf-8'))
    sentences = {s['id']: s['graphemes'] for s in corpus['sentences']}
    for case in corpus['cases']:
        if apply(case, sentences[case['sentenceId']]) != case['expected']:
            raise SystemExit('Mismatch: ' + case['id'])
    print(f"Python verified {len(corpus['cases'])} edit cases")

if __name__ == '__main__':
    main()
