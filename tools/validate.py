#!/usr/bin/env python3
"""Check word batches: python3 tools/validate.py b01 b02   (no argument = every batch that exists)"""
import json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FA = re.compile(r'[\u0600-\u06FF]'); BAD = re.compile('[يكىة]'); LAT = re.compile('[A-Za-z]')
POS = {'noun','verb','adjective','adverb','preposition','conjunction','pronoun','number','expression'}
VOW = 'aeiouàèéìòùAEIOU'
def art_ok(g, s, plural=False):
    m = re.match(r"(il|lo|la|i|gli|le) (.+)|(l')(.+)", s)
    if not m: return False
    a, n = (m[1], m[2]) if m[1] else (m[3], m[4])
    vowel = n[0].lower() in 'aeiouàèéìòùh'; hard = bool(re.match(r's[^aeiouàèéìòù]|z|gn|ps|pn|x|y|i[aeou]', n.lower()))
    if plural: return a == ('le' if g == 'f' else 'gli' if vowel or hard else 'i')
    if g == 'f': return a == ("l'" if vowel and not re.match('i[aeou]', n) else 'la')
    return a in (("l'",) if vowel and not re.match('i[aeou]', n) else ('lo',) if hard else ('il',))
def check(b):
    E = []; src = json.load(open(f'{R}/tools/batches/{b}.json'))
    try: D = json.load(open(f'{R}/data/words/{b}.json'))
    except Exception as e: return [f'{b}: cannot read: {e}'], 0
    if [d.get('id') for d in D] != [s['id'] for s in src]: E.append(f'{b}: ids differ from batch: missing {set(s["id"] for s in src)-set(d.get("id") for d in D)} extra {set(d.get("id") for d in D)-set(s["id"] for s in src)}')
    S = {s['id']: s for s in src}
    for d in D:
        i = d.get('id'); err = lambda m: E.append(f'{b} {i}: {m}')
        try:
            if i in S and (d['lv'], d['topic']) != (S[i]['lv'], S[i]['topic']): err('lv/topic changed')
            for k in ('w','say','pos','en','de','fa'):
                if not d.get(k): err(f'missing {k}')
            if '’' in json.dumps([d['w'], d.get('w2'), d.get('it'), [e['it'] for e in d['ex']]], ensure_ascii=False): err("use straight ' in Italian")
            if not re.search('[àèéìíòóùú]', d['say']): err('say has no stressed vowel mark')
            fas = [d['fa']] + [e['fa'] for e in d['ex']] + [f[3] for f in d['fam']]
            for f in fas:
                if not FA.search(f): err(f'not Persian: {f}')
                if BAD.search(f): err(f'Arabic letter in: {f}')
                if '?' in f or ',' in f: err(f'use Persian punctuation: {f}')
                if re.search(r'(^|\s)ن?می (?=[\u0600-\u06FF])', f): err(f'needs ZWNJ after می: {f}')
            if d['pos'] not in POS: err(f'pos {d["pos"]}')
            n = 4 if d['pos'] == 'verb' else 3
            if len(d['ex']) != n: err(f'{len(d["ex"])} examples, need {n}')
            if not {'A1','A2','B1'} <= {e['lv'] for e in d['ex']}: err('examples need A1, A2 and B1')
            for e in d['ex']:
                if e['it'].count('[') != 1 or e['it'].count(']') != 1: err(f'one [highlight] needed: {e["it"]}')
                if not re.search(r'[.!?…»"]$', e['it']): err(f'end punctuation: {e["it"]}')
                if not 2 <= len(e['it'].split()) <= 18: err(f'length: {e["it"]}')
                if e.get('v') not in (None, 'm'): err('v must be "m" or absent')
                for k in ('en','de'):
                    if not e.get(k) or '[' in e[k]: err(f'bad {k} in example')
                if '[' in e['fa']: err('bracket in fa')
                if e.get('v') != 'm' and re.search(r"\b(sono|ero|sarei|sarò) (stanco|stato|andato|nato|contento|sicuro|arrivato|rimasto|uscito|tornato|partito)\b", re.sub(r'[\[\]]', '', e['it'])) and not re.search(r'\bche (sono|ero)', e['it']): err(f'male speaker needs v=m: {e["it"]}')
            if not 1 <= len(d['fam']) <= 4 or any(len(f) != 4 or not all(f) for f in d['fam']): err('fam: 1-4 rows of [it,en,de,fa]')
            if not d['tip'].get('en') or not d['tip'].get('de'): err('tip en/de')
            if d['pos'] == 'noun':
                for g, s, p, u in d['it']:
                    if g not in 'mf': err('it gender')
                    if s and not art_ok(g, s): err(f'article? {g} {s}')
                    if p and not p.startswith(('i ','gli ','le ')): err(f'plural article? {p}')
                    if u and not re.match(r"(un|uno|una) |un'", u): err(f'indefinite? {u}')
                    if u and (g == 'f') != bool(re.match(r"una |un'", u)): err(f'indefinite gender? {u}')
                for g, s, p, u in d['de_f']:
                    if g not in ('m','f','n','p'): err('de gender')
                    if s and g != 'p' and not s.startswith({'m':'der ','f':'die ','n':'das '}[g]): err(f'German article? {g} {s}')
                    if p and not p.startswith('die '): err(f'German plural? {p}')
                    if u and not u.startswith('eine ' if g == 'f' else 'ein '): err(f'German indefinite? {u}')
            if d['pos'] == 'adjective':
                if [r[0] for r in d['adj']] not in (['m','f'], ['mf']): err('adj rows')
                if [r[0] for r in d['de_adj']] != ['m','f','n']: err('de_adj rows')
                if 'de_comp' not in d: err('de_comp')
            if d['pos'] == 'verb':
                v = d['v']
                if not re.search(r'(are|ere|ire|rre)$', v['base']): err(f'base {v["base"]}')
                if v['aux'] not in ('essere','avere') or not v['pp'].endswith('o') or not v['ger'].endswith('ndo'): err('v aux/pp/ger')
                if v.get('refl') and v['aux'] != 'essere': err('reflexive takes essere')
                if set(v) - {'base','aux','pp','ger','refl','clitic','tail','isc','persons'}: err('unknown key in v')
                if not d['de_v'] or any(len(r) != 5 for r in d['de_v']): err('de_v rows of 5')
                for l, ks in (('en','s be pres past perf ing inf'),('de','pres past perf inf sub imp'),('fa','pres past perf impf fut sub imp')):
                    for k in ks.split():
                        if k not in d['m'][l] or (not d['m'][l][k] and k != 'imp'): err(f'm.{l}.{k} missing')
                for f in d['m']['fa'].values():
                    if BAD.search(f) or LAT.search(f): err(f'm.fa: {f}')
        except Exception as e: err(f'{type(e).__name__}: {e}')
    return E, len(D)
if __name__ == '__main__':
    bs = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(f'{R}/data/words'))
    tot = 0; bad = 0
    for b in bs:
        E, n = check(b); tot += n; bad += len(E); print('\n'.join(E) if E else f'{b}: OK ({n})')
    print(f'{tot} words, {bad} problems'); sys.exit(bool(bad))
