"""Shared by build.py and audio.py: what gets spoken and under which file name (app.js uses the same rules)."""
import re
def spoken(x): return re.sub(r'/[ae]\b', '', x.split(' / ')[0])
def tense_text(forms): return ', '.join(spoken(f) for f in forms if f) + '.'
def clip(text, v='f'):
    """cyrb53 hash of 'voice|text' -> 'ab/abcdef0123456.mp3'"""
    h1, h2, M = 0xdeadbeef, 0x41c6ce57, 0xffffffff
    b = f'{v}|{text}'.encode('utf-16-le')
    for i in range(0, len(b), 2):
        c = b[i] | b[i+1] << 8
        h1 = (h1 ^ c) * 2654435761 & M; h2 = (h2 ^ c) * 1597334677 & M
    h1 = ((h1 ^ h1 >> 16) * 2246822507 & M) ^ ((h2 ^ h2 >> 13) * 3266489909 & M)
    h2 = ((h2 ^ h2 >> 16) * 2246822507 & M) ^ ((h1 ^ h1 >> 13) * 3266489909 & M)
    n = f'{4294967296 * (2097151 & h2) + h1:014x}'
    return f'{n[-2:]}/{n}.mp3'
