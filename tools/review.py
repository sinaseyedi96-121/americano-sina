#!/usr/bin/env python3
"""Print word batches as compact text for proofreading: review.py b01 b02 ..."""
import json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda r: ' | '.join(x or '-' for x in r)
for b in sys.argv[1:]:
    print('=====', b)
    for d in json.load(open(f'{R}/data/words/{b}.json', encoding='utf-8')):
        print(f"\n# {d['id']} | {d['w']}{' / ' + d['w2'] if d.get('w2') else ''} | {d['say']} | {d['pos']} {d['lv']}")
        print('=', J([d['en'], d['de'], d['fa']]))
        for k in ('it', 'de_f', 'adj', 'de_adj', 'de_v'):
            if d.get(k): print(k, ' ;; '.join(J(x) for x in d[k]))
        if d.get('de_comp'): print('comp', d['de_comp'])
        if 'v' in d:
            print('v', ' '.join(f'{k}={x}' for k, x in d['v'].items()))
            for l in ('en', 'de', 'fa'): print(' m', l, J(d['m'][l].values()))
        for e in d['ex']: print(e['lv'] + ('m' if e.get('v') == 'm' else 'f'), J([e['it'], e['en'], e['de'], e['fa']]))
        for f in d['fam']: print('+', J(f))
        print('?', J([d['tip']['en'], d['tip']['de']]))
