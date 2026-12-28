#!/usr/bin/env python3
"""Turn data/ (written by hand) into d/ (what the app loads). Run after every content change."""
import json, os, sys, shutil
from collections import defaultdict
sys.dont_write_bytecode = True
from conj import table
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(p): return json.load(open(p, encoding='utf-8'))
def dump(o, p): json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
def words():
    for f in sorted(os.listdir(f'{R}/data/words')):
        try: D = load(f'{R}/data/words/{f}')
        except ValueError: print('skipped, not readable:', f); continue
        yield f[:-5], D
def with_tables(d):
    if d['pos'] == 'verb':
        t = table(d['v'])
        if not d['m']['de'].get('imp') or not d['m']['fa'].get('imp'): t['imper'] = []
        d['t'] = {k: f for k, f in t.items() if any(f)}
    return d
def main():
    out = f'{R}/d'; shutil.rmtree(out, ignore_errors=True); os.makedirs(f'{out}/w'); os.makedirs(f'{out}/g')
    rows = []
    for b, D in words():
        for d in D: with_tables(d); rows.append([d['id'], d['w'], d.get('w2', ''), d['en'], d['de'], d['fa'], d['lv'], d['topic'], d['pos'], b])
        dump({d['id']: d for d in D}, f'{out}/w/{b}.json')
    # study order: level by level, topics mixed so a day is never all one theme
    q = defaultdict(lambda: defaultdict(list))
    for r in rows: q[r[6]][r[7]].append(r)
    order = []
    for lv in sorted(q):
        T = q[lv]; tot = {t: len(x) for t, x in T.items()}
        order += [r for _, _, r in sorted(((i + .5) / tot[t], t, r) for t, x in T.items() for i, r in enumerate(x))]
    dump(order, f'{out}/words.json')
    G = []
    for f in sorted(os.listdir(f'{R}/data/grammar')):
        try: L = load(f'{R}/data/grammar/{f}')
        except ValueError: print('skipped, not readable:', f); continue
        dump(L, f'{out}/g/{f}'); G.append({'id': L['id'], 'lv': L['lv'], 'lesson': L['lesson'], 'title': L['title'], 'topics': [{'id': t['id'], 'title': t['title']} for t in L['topics']]})
    dump(G, f'{out}/grammar.json')
    print(len(order), 'words,', sum(r[8] == 'verb' for r in order), 'verbs,', len(G), 'lessons,', sum(len(g['topics']) for g in G), 'topics')
if __name__ == '__main__': main()
