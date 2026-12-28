#!/usr/bin/env python3
"""Check grammar lessons: python3 tools/validate_grammar.py [e1-01 ...]"""
import json, os, re, sys
from validate import FA, BAD, R
W = {w['id'] for w in json.load(open(f'{R}/tools/wordlist.json'))}
NEED = 'e1-02-presente e1-07-passato-prossimo e2-01-imperativo e2-02-imperfetto e2-03-condizionale e2-04-stare-gerundio e2-08-futuro e2-10-congiuntivo e3-05-passato-remoto'.split()
allf = sorted(f[:-5] for f in os.listdir(f'{R}/data/grammar') if f.endswith('.json')); fs = sys.argv[1:] or allf
E = []; ids = set(); nt = 0; tri = lambda o: isinstance(o, dict) and all(o.get(k) for k in ('en', 'it', 'de'))
for f in fs:
    err = lambda m: E.append(f'{f}: {m}')
    try:
        L = json.load(open(f'{R}/data/grammar/{f}.json'))
        if L['id'] != f or f != f"e{L['book']}-{L['lesson']:02d}" or L['lv'] != ['A1','A2','B1'][L['book']-1]: err('id/book/lesson/lv')
        if not tri(L['title']): err('title')
        if not 3 <= len(L['topics']) <= 6: err('3-6 topics')
        for t in L['topics']:
            nt += 1; e = lambda m: err(f"{t['id']}: {m}")
            if not t['id'].startswith(f + '-') or t['id'] in ids: e('id')
            ids.add(t['id'])
            if not tri(t['title']): e('title')
            if not 2 <= len(t['parts']) <= 4: e('2-4 parts')
            if not 3 <= len(t['quiz']) <= 5: e('3-5 quiz')
            for p in t['parts']:
                if not tri(p['h']) or not tri(p): e('part en/it/de')
                if any(not 2 <= len(r) <= 4 for r in p.get('tb', [])) or len({len(r) for r in p.get('tb', [])}) > 1: e('table rows 2-4 cells, same length')
                if not 1 <= len(p.get('ex', [])) <= 4: e('1-4 examples')
                for x in p['ex']:
                    if x['it'].count('[') != 1 or x['it'].count(']') != 1: e(f"one [highlight]: {x['it']}")
                    if not (x.get('en') and x.get('de')) or not FA.search(x['fa']) or BAD.search(x['fa']) or '?' in x['fa'] or ',' in x['fa']: e(f"translations: {x['it']}")
            for q in t['quiz']:
                if q['q'].count('___') != 1 or not 2 <= len(q['o']) <= 4 or len(set(q['o'])) != len(q['o']) or not 0 <= q['a'] < len(q['o']) or not tri(q['why']): e(f"quiz: {q['q']}")
            for w in t['words']:
                if w not in W: e(f'unknown word id {w}')
            if '’' in json.dumps([[x['it'] for x in p['ex']] for p in t['parts']], ensure_ascii=False): e("straight ' in Italian")
    except Exception as x: err(f'{type(x).__name__}: {x}')
if not sys.argv[1:]: E += [f'missing topic {n}' for n in NEED if n not in ids]
print('\n'.join(E)); print(f'{len(fs)} lessons, {nt} topics, {len(E)} problems'); sys.exit(bool(E))
