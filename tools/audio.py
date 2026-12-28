#!/usr/bin/env python3
"""Record every Italian text in data/ that has no clip yet (free Edge voices, 32 kbit mono).
Run: uv run --with "edge-tts>=7.4.3" python tools/audio.py [--prune] [--seconds N]"""
import asyncio, json, os, re, sys, time
sys.dont_write_bytecode = True
from common import clip, tense_text, spoken
from conj import table
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{R}/audio'
VOICES = {'f': 'it-IT-ElsaNeural', 'm': 'it-IT-DiegoNeural'}
plain = lambda s: re.sub(r'[\[\]]', '', s)
def texts():
    seen = {}
    def add(t, v='f'):
        if t: seen.setdefault(clip(t, v or 'f'), (t, v or 'f'))
    first, later = [], []
    for f in sorted(os.listdir(f'{R}/data/words')):
        try: D = json.load(open(f'{R}/data/words/{f}', encoding='utf-8'))
        except ValueError: continue
        for d in D:
            add(d['w']); add(d.get('w2'))
            for e in d['ex']: add(plain(e['it']), e.get('v'))
            for r in d.get('it', []) + d.get('adj', []): add(r[1]); add(r[2])
            for x in d['fam']: add(x[0])
            if d['pos'] == 'verb':
                for t in table(d['v']).values():
                    if any(t): add(tense_text(t))
    for f in sorted(os.listdir(f'{R}/data/grammar')):
        try: L = json.load(open(f'{R}/data/grammar/{f}', encoding='utf-8'))
        except ValueError: continue
        for t in L['topics']:
            for p in t['parts']:
                for e in p.get('ex', []): add(plain(e['it']), e.get('v'))
    return seen
async def main():
    import edge_tts
    T = texts(); todo = [(p, *tv) for p, tv in T.items() if not os.path.exists(f'{OUT}/{p}')]
    if '--prune' in sys.argv:
        old = [os.path.join(d, x) for d, _, fs in os.walk(OUT) for x in fs if x.endswith('.mp3') and x != 'silence.mp3' and os.path.relpath(os.path.join(d, x), OUT) not in T]
        for x in old: os.remove(x)
        print('removed', len(old), 'unused clips')
    limit = float(sys.argv[sys.argv.index('--seconds') + 1]) if '--seconds' in sys.argv else 1e9
    t0 = time.time(); print(len(T), 'clips needed,', len(todo), 'to record', flush=True); q = asyncio.Queue(); done = bad = 0
    for x in todo: q.put_nowait(x)
    async def worker():
        nonlocal done, bad
        while not q.empty() and time.time() - t0 < limit:
            p, t, v = q.get_nowait(); path = f'{OUT}/{p}'; os.makedirs(os.path.dirname(path), exist_ok=True)
            for k in range(4):
                try:
                    data = b''
                    async for c in edge_tts.Communicate(t, voice=VOICES[v]).stream():
                        if c['type'] == 'audio': data += c['data']
                    if len(data) < 1500: raise ValueError('empty')
                    ff = await asyncio.create_subprocess_exec('ffmpeg', '-loglevel', 'error', '-y', '-i', 'pipe:0', '-ac', '1', '-b:a', '32k', '-map_metadata', '-1', '-f', 'mp3', path + '.tmp', stdin=asyncio.subprocess.PIPE)
                    await ff.communicate(data)
                    if ff.returncode: raise ValueError('ffmpeg')
                    os.replace(path + '.tmp', path); done += 1; break
                except Exception as e:
                    if k == 3: bad += 1; print('failed', t, type(e).__name__, e, flush=True)
                    else: await asyncio.sleep(3 * 2 ** k)
            if done and done % 500 == 0: print(done, 'done', round(time.time() - t0), 's', flush=True)
    await asyncio.gather(*(worker() for _ in range(14)))
    print('recorded', done, 'failed', bad, 'left', q.qsize(), 'in', round(time.time() - t0), 's')
if __name__ == '__main__': asyncio.run(main())
