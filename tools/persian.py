#!/usr/bin/env python3
"""Write the Persian ezafe after ه one way everywhere: خانه‌ی (not خانهٔ). Usage: persian.py [files]"""
import glob, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); n = 0
for f in sys.argv[1:] or sorted(glob.glob(f'{R}/data/words/*.json') + glob.glob(f'{R}/data/grammar/*.json')):
    s = open(f, encoding='utf-8').read(); t, k = re.subn('هٔ|ۀ|ه‌ٔ', 'ه‌ی', s)
    if k: open(f, 'w', encoding='utf-8').write(t); n += k
print('changed', n)
