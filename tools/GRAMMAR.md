# How to write grammar lessons

Output: one JSON file per lesson, `data/grammar/e1-01.json` ... `e1-10.json`, `e2-01` ... `e2-10`, `e3-01` ... `e3-10` (30 files),
following `grammar-outline.md` (Espresso 1 = A1, 2 = A2, 3 = B1). Every item in the outline of a lesson must be covered.
Everything is written new by you. Do not open, quote or imitate the book PDFs: only the order of topics comes from them.
Do not use git, do not edit other files, do not call other models or services.
Run `python3 tools/validate_grammar.py` and fix every error.

```json
{"id":"e1-07","book":1,"lesson":7,"lv":"A1","title":{"it":"Raccontare il passato","en":"Talking about the past","de":"Über Vergangenes sprechen"},
 "topics":[
  {"id":"e1-07-passato-prossimo","title":{"it":"Il passato prossimo","en":"The past tense: essere or avere?","de":"Die Vergangenheit: essere oder avere?"},
   "parts":[
    {"h":{"en":"How to build it","it":"Come si forma","de":"So wird es gebildet"},
     "en":"Take the present of avere or essere and add the past participle.","it":"Si prende il presente di avere o essere e si aggiunge il participio passato.","de":"Man nimmt das Präsens von avere oder essere und fügt das Partizip hinzu.",
     "tb":[["-are","-ato","lavorare, lavorato"],["-ere","-uto","vendere, venduto"]],
     "ex":[{"it":"Ieri [ho lavorato] molto.","v":"m","en":"Yesterday I worked a lot.","de":"Gestern habe ich viel gearbeitet.","fa":"دیروز خیلی کار کردم."}]}],
   "quiz":[{"q":"Ieri Anna ___ al cinema.","o":["è andata","ha andato","è andato"],"a":0,"why":{"en":"Andare takes essere, and Anna is a woman, so the ending is -a.","it":"Andare vuole essere e Anna è una donna, quindi la desinenza è -a.","de":"Andare steht mit essere, und Anna ist eine Frau, deshalb die Endung -a."}}],
   "words":["andare","lavorare"]}]}
```
- Lesson titles are your own, not the book's lesson titles. Topic ids: lesson id + short ascii slug, unique.
- 3 to 6 topics per lesson (group small outline items together). Each topic: 2 to 4 parts, 3 to 5 quiz questions, 0 to 5 `words`
  (ids that exist in `tools/wordlist.json`, only clearly relevant ones, mostly verbs).
- Each part: 1 to 3 clear sentences in `en`, `it` and `de` with the same content (simple Italian that a learner at that level can follow);
  2 to 4 `ex` with exactly one [highlight], translations in en, de, fa; `tb` optional: rows of 2 to 4 short cells, for conjugations, forms and endings.
  Prefer a table to a long list in prose. In table cells use Italian forms and short English where a gloss is needed.
- These topics must exist with exactly these ids, because verb tables link to them: e1-02-presente (regular present), e1-07-passato-prossimo,
  e2-01-imperativo, e2-02-imperfetto, e2-03-condizionale, e2-04-stare-gerundio (present and past continuous), e2-08-futuro, e2-10-congiuntivo, e3-05-passato-remoto.
- `"v":"m"` when a man must be speaking, or for about half of the neutral sentences. Never a female voice (no v) with "sono andato".
- Quiz: `___` marks the gap once, 2 to 4 options, exactly one correct, `a` = index of the correct one (vary the position). Wrong options must be truly wrong.
- Explain the contrast with German or English when it really helps. Straight apostrophe ' in Italian. No markdown, no emoji.
- Persian: natural written Iranian Persian, ی and ک, zero-width non-joiner (می‌روم), Persian punctuation (؟ ،).
