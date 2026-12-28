# Americano Sina

A free web app to learn Italian from A1 to B1. Works on the iPhone Home Screen and offline.

**Open it:** https://sinaseyedi96-121.github.io/americano-sina/ (in Safari: Share, then Add to Home Screen)

- **Learn:** one word at a time with English, German and Persian, sentences at A1, A2 and B1, gender and plural in Italian and German, full verb tables, word family. Swipe right = I know it, left = important.
- **Review:** important words come back after 1, 3, 7 and 14 days, with the meanings hidden.
- **Words:** all words by level or topic, search in any language.
- **Listen:** plays words and sentences one after another.
- **Grammar:** 30 lessons (A1 to B1) in English, Italian and German, with quizzes.
- Progress is saved only on each person's phone (`localStorage` key `americano-sina-v1`; never rename it, and never change word ids).

## Changing content
1. Edit `data/words/*.json` or `data/grammar/*.json` (rules: `tools/WORDS.md`, `tools/GRAMMAR.md`).
2. `python3 tools/validate.py` and `python3 tools/validate_grammar.py`
3. `python3 tools/build.py` (writes `d/`, which the app loads; verb tables come from `tools/conj.py`)
4. `uv run --with "edge-tts>=7.4.3" python tools/audio.py --prune` (records only what is new)

Fonts: Newsreader, Hanken Grotesk, Vazirmatn (SIL Open Font License).
