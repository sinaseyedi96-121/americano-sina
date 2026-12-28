'use strict';
{
const KEY = 'americano-sina-v1';                       // never rename: people's progress lives under this key
const STEPS = [1, 3, 7, 14];                           // smart review: days until a word comes back
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const endings = s => esc(s).replace(/(^|[\s(\/])(-\p{L}[\p{L}-]*)/gu, '$1<span class="nw">$2</span>');   // keep “-iate” in one piece
const stress = d => {                                  // one-syllable words need no stress mark (dì and dà are other words)
  const bare = d.say.normalize('NFD').replace(/\u0300|\u0301/g, ''), word = d.w.replace(/^(il|lo|la|i|gli|le) |^l'/, '');
  return !/[· ]/.test(d.say) && bare === word ? '' : `<p class="say">Stress: ${esc(d.say)}</p>`;
};
const plain = s => s.replace(/[\[\]]/g, '');
const marked = s => esc(s).replace('[', '<mark>').replace(']', '</mark>');
const icon = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const SPK = icon('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>');
const SUN = icon('<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>');
const MOON = icon('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>');
const GENDER = {m:'masculine', f:'feminine', n:'neuter', p:'plural only', mf:'masculine and feminine'};
const PEOPLE = ['io','tu','lui, lei, Lei','noi','voi','loro'];
const LANGS = [['en','English'],['de','German'],['fa','Persian']];
const TENSES = [
  ['pres','Presente','present','e1-02-presente'], ['prescont','Presente continuo','happening right now: stare + gerundio','e2-04-stare-gerundio'],
  ['pp','Passato prossimo','finished past','e1-07-passato-prossimo'], ['imperf','Imperfetto','past habits and descriptions','e2-02-imperfetto'],
  ['pastcont','Passato continuo','was happening: stavo + gerundio','e2-04-stare-gerundio'], ['fut','Futuro','future','e2-08-futuro'],
  ['cond','Condizionale','would','e2-03-condizionale'], ['cong','Congiuntivo','present subjunctive','e2-10-congiuntivo'],
  ['imper','Imperativo','commands','e2-01-imperativo'], ['rem','Passato remoto','literary past: just recognise it','e3-05-passato-remoto']];

// ---------- saved state (this phone only) ----------
const S = {tab:'learn', mode:'new', by:'level', pick:'all', tense:'pres', slow:false, test:false, dark:null,
  en:true, de:true, fa:true, gen:true, git:true, gde:true, goal:10, w:{}, seen:{}, log:{}, done:{}, filter:'all', wpick:'all', src:'imp', book:'A1'};
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const day = (d = new Date()) => Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5);     // local day number
const log = k => { const l = S.log[day()] ||= {n:0, r:0}; l[k]++; };
const today = () => S.log[day()] || {n:0, r:0};
function streak() { let d = day(), n = 0; if (!S.log[d]) d--; while (S.log[d]) { n++; d--; } return n; }

let W = [], BY = {}, G = [], only = null, topic = null, query = '', shown = 60, quiz = {}, past = [], toastTimer, chunks = {}, lessons = {};
const isImp = id => S.w[id]?.s === 'imp', isKnown = id => S.w[id]?.s === 'known';
const inPick = (r, p) => p === 'all' || r.lv === p || r.topic === p;
const fresh = () => W.filter(r => !S.w[r.id] && inPick(r, S.pick)).sort((a, b) => (S.seen[a.id] || 0) - (S.seen[b.id] || 0));
const due = () => W.filter(r => isImp(r.id) && S.w[r.id].due <= day()).sort((a, b) => S.w[a.id].due - S.w[b.id].due);
const current = () => only ? BY[only] : (S.mode === 'review' ? due() : fresh())[0];

const get = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); });
const chunk = b => chunks[b] ||= get(`d/w/${b}.json`).catch(e => { delete chunks[b]; throw e; });
const entry = r => chunk(r.b).then(c => c[r.id]);

// ---------- sound ----------
const spoken = x => x.split(' / ')[0].replace(/\/[ae]\b/g, '');
const tenseText = f => f.filter(Boolean).map(spoken).join(', ') + '.';
function clip(text, v = 'f') {                         // same naming as tools/common.py
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const s = v + '|' + text;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const n = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
  return `audio/${n.slice(-2)}/${n}.mp3`;
}
const player = new Audio(); player.preload = 'auto';
function start(src, rate) {
  player.src = src; player.preservesPitch = true; player.webkitPreservesPitch = true;
  player.defaultPlaybackRate = player.playbackRate = rate; return player.play();
}
function speak(text, done) {                           // no recording yet: use the phone's own Italian voice
  if (!('speechSynthesis' in window)) return done?.();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'it-IT'; u.rate = S.slow ? .6 : .95; u.onend = u.onerror = () => done?.();
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function play(text, v, el) {
  stopListening(false); clearPlaying();
  if (el) el.classList.add('playing');
  const end = () => el?.classList.remove('playing');
  player.onended = end;
  player.onerror = () => { player.onerror = null; speak(text, end); };
  start(clip(text, v), S.slow ? .65 : 1).catch(e => { if (e.name === 'NotAllowedError') end(); });
}
const clearPlaying = () => document.querySelectorAll('.playing').forEach(x => x.classList.remove('playing'));
const audio = (t, v) => `data-act="play" data-v="${esc(t)}"${v ? ` data-voice="${v}"` : ''}`;

// ---------- pieces ----------
const tr = (lang, text, tag = 'p') => S[lang] && text ? `<${tag} class="tr" lang="${lang}">${esc(text)}</${tag}>` : '';
const allTr = o => LANGS.map(l => tr(l[0], o[l[0]])).join('');
const example = (e, lv = true) => `<div class="ex">${lv ? `<span class="lv">${e.lv}</span>` : ''}<button type="button" class="it" lang="it" ${audio(plain(e.it), e.v)}><span>${marked(e.it)}</span>${SPK}</button>${allTr(e)}</div>`;
const chip = g => `<span class="g" title="${GENDER[g]}" aria-label="${GENDER[g]}">${g === 'p' ? 'pl' : g === 'mf' ? 'm f' : g}</span>`;
const say = t => t ? `<button type="button" lang="it" ${audio(t)}>${esc(t)}</button>` : '<span></span>';
const modeBtn = () => `<button type="button" class="icon" data-act="dark" aria-label="${dark() ? 'Turn dark mode off' : 'Turn dark mode on'}">${dark() ? SUN : MOON}</button>`;
const head = t => `<div class="head"><h1>${t}</h1>${modeBtn()}</div>`;
const dark = () => S.dark ?? matchMedia('(prefers-color-scheme:dark)').matches;
const seg = (act, on, opts) => `<div class="seg">${opts.map(o => `<button type="button" data-act="${act}" data-v="${o[0]}" aria-pressed="${on === o[0]}">${o[1]}</button>`).join('')}</div>`;

function nounForms(d) {
  const note = (g, u) => `<small>${GENDER[g]}${u ? `, “a” is ${esc(u)}` : ''}</small>`;
  return `<section><h2>Gender and plural</h2><p class="lab">Italian</p><div class="forms">${d.it.map(([g, s, p, u]) => `<div class="f g-${g}">${chip(g)}${say(s)}${say(p)}${note(g, u)}</div>`).join('')}</div>
  ${S.de && d.de_f?.length ? `<p class="lab">German</p><div class="forms">${d.de_f.map(([g, s, p, u]) => `<div class="f g-${g}">${chip(g)}<b lang="de">${esc(s)}</b><b lang="de">${esc(p)}</b>${note(g, u)}</div>`).join('')}</div>` : ''}<p class="key">Singular on the left, plural on the right.</p></section>`;
}
function adjForms(d) {
  return `<section><h2>Masculine and feminine</h2><p class="lab">Italian</p><div class="forms">${d.adj.filter(x => x[1] || x[2]).map(([g, s, p]) => `<div class="f g-${g}">${chip(g)}${say(s)}${say(p)}</div>`).join('')}</div><p class="key">Singular on the left, plural on the right.</p>
  ${S.de && d.de_adj?.length ? `<p class="lab">German</p><div class="forms">${d.de_adj.filter(x => x[1]).map(([g, s]) => `<div class="f two g-${g}">${chip(g)}<b lang="de">${esc(s)}</b></div>`).join('')}</div>${d.de_comp ? `<p class="key" lang="de">${esc(d.de_comp)}</p>` : ''}` : ''}</section>`;
}
function meaning(d, t) {                               // meaning of each tense from the principal parts
  const {en: e, de: g, fa: f} = d.m, was = 'was', q = '؟';
  return {
    pres: [`${e.s} ${e.pres}`, g.pres, f.pres], prescont: [`${e.s} ${e.be} ${e.ing} (right now)`, `${g.pres} (gerade jetzt)`, `${d.v.persons ? 'دارد' : 'دارم'} ${f.pres}`],
    pp: [`${e.s} ${e.past}, ${e.s} ${e.perf}`, g.perf, `${f.past}، ${f.perf}`], imperf: [`${e.s} used to ${e.inf}`, `${g.past} (früher, oft)`, f.impf],
    pastcont: [`${e.s} ${was} ${e.ing}`, `${g.past} (gerade in dem Moment)`, `${d.v.persons ? 'داشت' : 'داشتم'} ${f.impf}`], fut: [`${e.s} will ${e.inf}`, `${d.v.persons ? 'es wird' : 'ich werde'} ${g.inf}`, f.fut],
    cond: [`${e.s} would ${e.inf}`, `${d.v.persons ? 'es würde' : 'ich würde'} ${g.inf}`, `${f.impf} (اگر…)`], cong: [`(I think) that ${e.s} ${e.pres}`, `(…,) ${g.sub}`, `(…که) ${f.sub}`],
    imper: [`${e.inf}!`, g.imp, f.imp], rem: [`${e.s} ${e.past}`, g.past, f.past]}[t];
}
function verb(d) {
  const T = TENSES.filter(x => d.t[x[0]]), t = T.find(x => x[0] === S.tense) || T[0], m = meaning(d, t[0]), f = d.t[t[0]], v = d.v;
  return `<section id="conj"><h2>Conjugation</h2>
  <div class="tenses">${T.map(x => `<button type="button" data-act="tense" data-v="${x[0]}" aria-pressed="${x === t}">${x[1]}</button>`).join('')}</div>
  <div class="ten"><b>${t[1]}: ${t[2]}</b>${LANGS.map((l, i) => S[l[0]] ? `<div class="tr" lang="${l[0]}">${esc(m[i])}</div>` : '').join('')}</div>
  <table class="conj"><tbody>${f.map((x, i) => x ? `<tr><td>${t[0] === 'imper' && i === 2 ? 'Lei' : v.persons ? (i === 2 ? 'singular' : 'plural') : PEOPLE[i]}</td><td lang="it">${esc(x)}</td></tr>` : '').join('')}</tbody></table>
  <div class="listen"><button type="button" ${audio(tenseText(f))}>${SPK}Hear this tense</button>${hasTopic(t[3]) ? `<button type="button" data-act="topic" data-v="${t[3]}">Explain this tense</button>` : ''}</div>
  <p class="key">Past with ${v.aux}. Participle: ${esc(v.pp)}. Gerund: ${esc(v.ger)}.</p>
  ${S.de ? `<p class="lab">German: present, past, perfect</p><div class="forms">${d.de_v.map(x => `<div class="f" style="--gbg:var(--sunk);display:block"><b lang="de">${esc(x[0])}${x[4] ? ` (${esc(x[4])})` : ''}</b><small lang="de">${esc(x.slice(1, 4).join(', '))}</small></div>`).join('')}</div>` : ''}</section>`;
}
const hasTopic = id => G.some(l => l.topics.some(t => t.id === id));
function card(r, d) {
  const n = LANGS.filter(l => S[l[0]]).length || 1;
  return `<article class="card${S.test || S.mode === 'review' && !only ? ' test' : ''}" id="card" data-id="${d.id}">
  <div class="stamp r">${S.mode === 'review' ? 'I remembered' : 'I know it'}</div><div class="stamp l">${S.mode === 'review' ? 'Again' : 'Important'}</div>
  <section class="top"><div class="meta"><span>${d.lv}, ${d.pos}, ${esc(d.topic.toLowerCase())}</span><button type="button" class="save" data-act="mark" data-v="${d.id}" aria-pressed="${isImp(d.id)}">${isImp(d.id) ? 'Important' : 'Mark'}</button></div>
    <button type="button" class="word" lang="it" ${audio(d.w)}>${esc(d.w)}</button>${stress(d)}
    <div class="listen"><button type="button" ${audio(d.w)}>${SPK}Listen</button>${d.w2 ? `<button type="button" lang="it" ${audio(d.w2)}>${SPK}${esc(d.w2)}</button>` : ''}<button type="button" data-act="slow" aria-pressed="${S.slow}">Slow</button></div></section>
  <section><dl class="mean">${LANGS.filter(l => S[l[0]]).map(l => `<dt>${l[1]}</dt><dd class="tr" lang="${l[0]}">${esc(d[l[0]])}</dd>`).join('')}</dl></section>
  <section><h2>In a sentence</h2>${d.ex.map(e => example(e)).join('')}</section>
  ${d.pos === 'verb' ? verb(d) : d.pos === 'noun' ? nounForms(d) : d.pos === 'adjective' ? adjForms(d) : ''}
  <section><h2>Word family</h2><div class="fam" style="--n:${n}">${d.fam.map(f => `<div><button type="button" lang="it" ${audio(f[0])}>${esc(f[0])}</button>${LANGS.map((l, i) => tr(l[0], f[i + 1], 'span')).join('')}</div>`).join('')}</div></section>
  <section><h2>Good to know</h2>${S.en || !S.de ? `<p class="tip">${esc(d.tip.en)}</p>` : ''}${S.de ? `<p class="tip" lang="de">${esc(d.tip.de)}</p>` : ''}</section></article>`;
}

// ---------- screens ----------
const topics = () => [...new Set(W.map(r => r.topic))].sort();
const picker = (id, val) => `<select id="${id}" aria-label="Level or topic"><option value="all">All words</option><optgroup label="Level">${['A1','A2','B1'].map(l => `<option ${val === l ? 'selected' : ''}>${l}</option>`).join('')}</optgroup><optgroup label="Topic">${topics().map(t => `<option ${val === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</optgroup></select>`;
const VIEW = {
  learn() {
    const r = current(); let h;
    if (only) h = `<div class="head"><button type="button" class="tog" data-act="back">Back</button><h1></h1>${modeBtn()}</div>`;
    else {
      const l = today(), n = due().length, s = streak(), opts = S.by === 'level' ? ['A1','A2','B1'] : topics();
      h = head('Americano Sina') + `<div class="goal"><p><span><b>${l.n} of ${S.goal}</b> new words today</span><span>${s ? `${s} day${s > 1 ? 's' : ''} in a row` : ''}</span></p><div class="bar"><i style="width:${Math.min(100, l.n / S.goal * 100)}%"></i></div></div>
      <div class="pad">${seg('mode', S.mode, [['new', 'New words'], ['review', `Review ${n}`]])}</div>`;
      if (S.mode === 'new') h += `<div class="chips"><button type="button" data-act="by" aria-pressed="false">${S.by === 'level' ? 'Show topics' : 'Show levels'}</button>${['all', ...opts].map(o => `<button type="button" data-act="pick" data-v="${esc(o)}" aria-pressed="${S.pick === o}">${o === 'all' ? 'All' : esc(o)}</button>`).join('')}</div>`;
      else h += '<div style="height:12px"></div>';
      h += `<div class="row"><span>${r ? (S.mode === 'review' ? 'Try to remember, then tap to check' : `${fresh().length} words left here`) : ''}</span>${past.length ? '<button type="button" class="tog" data-act="undo">Undo</button>' : ''}${S.mode === 'new' && r ? `<button type="button" class="tog" data-act="test" aria-pressed="${S.test}">Hide meanings</button>` : ''}</div>`;
      if (!r) return h + (S.mode === 'review'
        ? `<div class="done"><h2>Nothing to review now</h2><p>Words you mark important come back here after 1, 3, 7 and 14 days.</p><button type="button" class="btn" data-act="mode" data-v="new">Learn new words</button></div>`
        : `<div class="done"><h2>You went through all of these</h2><p>Choose another level or topic, or look at your words.</p><button type="button" class="btn" data-act="tab" data-v="words">Open Words</button></div>`);
    }
    return h + '<div id="slot"><p class="empty">Loading…</p></div>';
  },
  words() {
    const c = {imp:0, known:0}; for (const id in S.w) if (BY[id]) c[S.w[id].s]++;
    return head('Words') + `<div class="pad">${seg('filter', S.filter, [['all', `All ${W.length}`], ['imp', `Important ${c.imp}`], ['known', `Known ${c.known}`]])}</div>
    <div class="filters" style="padding-bottom:0">${picker('wpick', S.wpick)}</div><div class="pad"><input class="search" id="search" type="search" autocapitalize="off" autocorrect="off" placeholder="Search in any language" aria-label="Search words" value="${esc(query)}"><div id="list">${rows()}</div></div>`;
  },
  listen() {
    return head('Listen') + `<div class="pad"><p style="color:var(--soft);margin-bottom:4px">Hear each word and its sentences, one after another.</p></div>
    <div class="filters"><select id="src" aria-label="What to play"><option value="imp" ${S.src === 'imp' ? 'selected' : ''}>My important words</option><option value="due" ${S.src === 'due' ? 'selected' : ''}>Words to review today</option><optgroup label="Level">${['A1','A2','B1'].map(l => `<option ${S.src === l ? 'selected' : ''}>${l}</option>`).join('')}</optgroup><optgroup label="Topic">${topics().map(t => `<option ${S.src === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</optgroup></select><button type="button" class="tog" style="min-height:44px" data-act="slowonly" aria-pressed="${S.slow}">Slow</button></div>
    <div class="player" id="player">${playerBody()}</div>
    <div class="ctrl"><button type="button" data-act="lprev">Previous</button><button type="button" class="main" data-act="ltoggle" id="ltoggle">${L.on ? 'Pause' : 'Play'}</button><button type="button" data-act="lnext">Next</button></div>`;
  },
  grammar() {
    if (topic) return topicView();
    const ls = G.filter(l => l.lv === S.book);
    return head('Grammar') + `<div class="pad" style="padding-bottom:16px">${seg('book', S.book, [['A1','A1'],['A2','A2'],['B1','B1']])}<p style="color:var(--soft);margin-top:12px">In the same order as Espresso ${{A1:1, A2:2, B1:3}[S.book]}.</p></div>
    ${ls.map(l => `<div class="lesson"><h2 lang="it">${l.lesson}. ${esc(l.title.it)}</h2><p>${esc([S.gen && l.title.en, S.gde && l.title.de].filter(Boolean).join(' / '))}</p>${l.topics.map(t => `<button type="button" data-act="topic" data-v="${t.id}"><span><b lang="it">${esc(t.title.it)}</b><small>${esc([S.gen && t.title.en, S.gde && t.title.de].filter(Boolean).join(' / '))}</small></span><i class="tick ${S.done[t.id] ? 'on' : ''}" aria-label="${S.done[t.id] ? 'done' : 'not done'}">✓</i></button>`).join('')}</div>`).join('') || '<p class="empty">These lessons are on their way.</p>'}`;
  },
  settings() {
    const sw = (k, on, a, b) => `<div class="set"><span>${a}${b ? `<small>${b}</small>` : ''}</span><button type="button" class="sw" role="switch" data-act="${k === 'dark' ? 'dark' : 'flag'}" data-v="${k}" aria-checked="${on}" aria-label="${a}"></button></div>`;
    return head('Settings') + `<div class="gram"><h2>Look</h2>${sw('dark', dark(), 'Dark mode')}</div>
    <div class="gram"><h2>Languages for words</h2>${sw('en', S.en, 'English')}${sw('de', S.de, 'German', 'Meanings, sentences, gender, plural, verbs')}${sw('fa', S.fa, 'Persian')}</div>
    <div class="gram"><h2>Languages for grammar</h2>${sw('gen', S.gen, 'English')}${sw('git', S.git, 'Italian')}${sw('gde', S.gde, 'German')}</div>
    <div class="gram"><h2>New words a day</h2>${seg('goal', S.goal, [[5,'5'],[10,'10'],[15,'15'],[20,'20'],[30,'30']])}</div>
    <div class="gram"><h2>Your progress</h2><p>Your words and progress are saved only on this phone. Make a backup before you change phones.</p><div class="listen"><button type="button" data-act="backup">Copy my backup</button><button type="button" data-act="restore">Restore a backup</button></div><div id="bk"></div></div>`;
  }
};
function rows() {
  const q = query.trim().toLowerCase();
  const l = W.filter(r => (S.filter === 'all' || S.w[r.id]?.s === S.filter) && inPick(r, S.wpick) && (!q || r.q.includes(q)));
  if (q) l.sort((a, b) => rank(a, q) - rank(b, q));
  if (!l.length) return `<p class="empty">${q ? 'No word matches your search.' : S.filter === 'imp' ? 'Swipe a card left, or tap Mark, and the word appears here.' : S.filter === 'known' ? 'Swipe a card right when you know a word, and it appears here.' : 'No words here.'}</p>`;
  return `<div class="list">${l.slice(0, shown).map(r => `<div class="item"><button type="button" class="o" data-act="open" data-v="${r.id}"><b lang="it">${esc(r.w)}</b><small>${LANGS.filter(x => S[x[0]]).map(x => `<bdi>${esc(r[x[0]])}</bdi>`).join(' / ')}</small></button>${isKnown(r.id) ? `<button type="button" class="tog" data-act="unknow" data-v="${r.id}">Bring back</button>` : `<button type="button" class="tog" data-act="mark" data-v="${r.id}" aria-pressed="${isImp(r.id)}">${isImp(r.id) ? 'Important' : 'Mark'}</button>`}</div>`).join('')}</div>${l.length > shown ? `<button type="button" class="btn alt more" data-act="more">Show more (${l.length - shown})</button>` : ''}`;
}
const rank = (r, q) => { const w = r.w.replace(/^(il|lo|la|i|gli|le) |^l'/, '').toLowerCase(); return w === q ? 0 : w.startsWith(q) ? 1 : r.w.toLowerCase().includes(q) ? 2 : 3; };
function topicView() {
  const L0 = topic.lesson, g = topic.t, on = [['en', S.gen], ['it', S.git], ['de', S.gde]].filter(l => l[1]).map(l => l[0]), ls = on.length ? on : ['en'];
  const all = L0.topics, i = all.indexOf(g), next = all[i + 1], qz = quiz[g.id] || {};
  const para = (o, big) => ls.map((l, k) => `<p lang="${l}" class="${k ? 'itx' : ''}">${endings(o[l])}</p>`).join('');
  return `<div class="head"><button type="button" class="tog" data-act="closetopic">Back</button><h1></h1>${modeBtn()}</div><div class="head col" style="padding-top:0"><h1 lang="it">${esc(g.title.it)}</h1><p>${esc([S.gen && g.title.en, S.gde && g.title.de].filter(Boolean).join(' / '))}</p></div>
  <div class="row" style="padding-top:8px"><span>${L0.lv}, lesson ${L0.lesson}</span>${[['gen','EN'],['git','IT'],['gde','DE']].map(l => `<button type="button" class="tog" data-act="flag" data-v="${l[0]}" aria-pressed="${S[l[0]]}">${l[1]}</button>`).join('')}</div>
  ${g.parts.map(p => `<div class="gram"><h2>${esc(p.h[ls[0]])}</h2>${para(p)}${p.tb?.length ? `<div class="scroll" style="overflow-x:auto"><table><tbody>${p.tb.map(r => `<tr>${r.map((c, k) => `<td>${k ? endings(c) : `<b>${endings(c)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}${p.ex.map(e => example(e, false)).join('')}</div>`).join('')}
  <div class="gram"><h2>Try it</h2>${g.quiz.map((q, k) => { const a = qz[k], t = a !== undefined;
    return `<div class="quiz"><p class="q" lang="it">${esc(q.q)}</p><div class="o">${q.o.map((o, j) => `<button type="button" lang="it" data-act="quiz" data-v="${k}-${j}" ${t ? 'disabled' : ''} class="${t && j === q.a ? 'ok' : t && j === a ? 'no' : ''}">${esc(o)}</button>`).join('')}</div>${t ? `<div class="why"><p>${a === q.a ? 'Right.' : 'Not quite.'}</p>${para(q.why)}</div>` : ''}</div>`; }).join('')}${Object.keys(qz).length ? '<button type="button" class="btn alt" data-act="requiz">Start the quiz again</button>' : ''}</div>
  ${g.words?.some(id => BY[id]) ? `<div class="gram"><h2>Words for this topic</h2><div class="listen">${g.words.filter(id => BY[id]).map(id => `<button type="button" lang="it" data-act="open" data-v="${id}">${esc(BY[id].w)}</button>`).join('')}</div></div>` : ''}
  <div class="pad listen"><button type="button" class="tog" style="min-height:48px" data-act="done" aria-pressed="${!!S.done[g.id]}">${S.done[g.id] ? 'Done' : 'Mark as done'}</button>${next ? `<button type="button" class="tog" style="min-height:48px" data-act="topic" data-v="${next.id}">Next: ${esc(next.title.it)}</button>` : ''}</div>`;
}

// ---------- listening mode ----------
const L = {on:false, list:[], i:0, step:0, d:null, run:0};
const source = () => S.src === 'imp' ? W.filter(r => isImp(r.id)) : S.src === 'due' ? due() : W.filter(r => !isKnown(r.id) && inPick(r, S.src));
function playerBody() {
  if (!L.d) return `<p class="empty">${L.list.length || source().length ? `${source().length} words ready. Press Play.` : 'Mark some words as important first, or choose a level or topic above.'}</p>`;
  const e = L.d.ex[L.step - 2];
  return `<p>${L.i + 1} of ${L.list.length}</p><div class="word" lang="it">${esc(L.d.w)}</div>${LANGS.map(l => tr(l[0], L.d[l[0]])).join('')}${e ? `<div class="now" lang="it">${marked(e.it)}</div>${allTr(e)}` : ''}`;
}
const paint = () => { if (S.tab === 'listen') { $('#player').innerHTML = playerBody(); $('#ltoggle').textContent = L.on ? 'Pause' : 'Play'; } };
async function listenStep(run) {                       // word, word, then each sentence, with a silent clip between
  if (run !== L.run || !L.on) return;
  if (!L.list.length) { L.on = false; L.d = null; return paint(); }
  const r = L.list[L.i];
  try { L.d = await entry(r); } catch { L.on = false; return paint(); }
  if (run !== L.run) return;
  paint();
  const e = L.d.ex[L.step - 2], text = e ? plain(e.it) : L.d.w, v = e?.v;
  if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title: text, artist: L.d[S.en ? 'en' : S.de ? 'de' : 'fa'], album: 'Americano Sina'});
  const after = () => {
    if (run !== L.run) return;
    if (++L.step > L.d.ex.length + 1) { L.step = 0; L.i = (L.i + 1) % L.list.length; }
    player.onended = () => listenStep(run); player.onerror = () => { player.onerror = null; listenStep(run); };
    start('audio/silence.mp3', 1).catch(() => {});
  };
  player.onended = after; player.onerror = () => { player.onerror = null; speak(text, after); };
  start(clip(text, v), S.slow ? .65 : 1).catch(x => { if (x.name === 'NotAllowedError') { L.on = false; paint(); } });
}
function stopListening(redraw = true) { if (!L.on) return; L.on = false; L.run++; player.pause(); if (redraw) paint(); }
function listen(from) { if (!L.list.length) { L.list = source(); L.i = 0; } L.step = 0; if (from) L.i = (L.i + from + L.list.length) % (L.list.length || 1); L.on = true; listenStep(++L.run); }
if (navigator.mediaSession) for (const [a, f] of [['play', () => listen(0)], ['pause', () => stopListening()], ['nexttrack', () => listen(1)], ['previoustrack', () => listen(-1)]]) try { navigator.mediaSession.setActionHandler(a, f); } catch {}

// ---------- drawing ----------
let drawing = 0;
async function draw(top) {
  const y = scrollY, sc = $('.tenses')?.scrollLeft, cs = $('.chips')?.scrollLeft, my = ++drawing;
  const th = dark() ? 'dark' : 'light'; document.documentElement.dataset.theme = th; $('meta[name=theme-color]').content = th === 'dark' ? '#19191c' : '#f7f1e8';
  document.querySelectorAll('.dock nav button').forEach(b => b.dataset.v === S.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const r = S.tab === 'learn' ? current() : null; let body = null;
  if (r) { const p = entry(r); body = await Promise.race([p, new Promise(k => setTimeout(k, 120))]); if (my !== drawing) return; if (!body) p.then(() => my === drawing && draw(top), () => { if (my === drawing && $('#slot')) $('#slot').innerHTML = '<p class="empty">This word did not load. Check your connection and try again.</p>'; }); }
  $('#view').innerHTML = VIEW[S.tab]();
  if (body) $('#slot').innerHTML = card(r, body);
  const a = $('#actions'); a.hidden = !(r && !only);
  if (!a.hidden) a.innerHTML = S.mode === 'review' ? '<button type="button" data-act="again">Again</button><button type="button" data-act="got" class="main">I remembered</button>'
    : '<button type="button" data-act="imp">Important</button><button type="button" data-act="next">Next</button><button type="button" data-act="know" class="main">I know it</button>';
  if (sc && $('.tenses')) $('.tenses').scrollLeft = sc; if (cs && $('.chips')) $('.chips').scrollLeft = cs;
  scrollTo(0, top ? 0 : y); save();
}
function toast(text) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(text)}</span><button type="button" data-act="undo">Undo</button>`; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 4000);
}
const hideToast = () => $('#toast').hidden = true;
const setImp = id => S.w[id] = {s:'imp', step:0, due: day() + STEPS[0]};
function decide(kind) {
  const r = current(); if (!r || only) return;
  past.push(JSON.stringify({w: S.w[r.id], id: r.id, seen: S.seen[r.id], log: S.log[day()], mode: S.mode})); if (past.length > 30) past.shift();
  const first = !S.seen[r.id];
  if (S.mode === 'review') {
    const w = S.w[r.id]; log('r');
    if (kind === 'got') { if (++w.step >= STEPS.length) { S.w[r.id] = {s:'known'}; toast(`${r.w}: learned, moved to Known`); } else { w.due = day() + STEPS[w.step]; toast(`${r.w}: back in ${STEPS[w.step]} days`); } }
    else { setImp(r.id); toast(`${r.w}: back tomorrow`); }
  } else {
    if (first) log('n');
    S.seen[r.id] = Math.max(0, ...Object.values(S.seen)) + 1;
    if (kind === 'know') { S.w[r.id] = {s:'known'}; toast(`${r.w}: moved to Known`); }
    if (kind === 'imp') { setImp(r.id); toast(`${r.w}: important, back tomorrow`); }
    if (kind === 'next') hideToast();
  }
  draw(true); const n = current(); if (n) { const l = S.mode === 'new' ? fresh() : due(); l[1] && chunk(l[1].b).catch(() => {}); }
}
const fly = (dir, kind) => {
  const c = $('#card'); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches) return decide(kind);
  c.style.transition = 'transform .22s ease-out,opacity .22s'; c.style.transform = `translateX(${dir * 110}%) rotate(${dir * 5}deg)`; c.style.opacity = 0;
  setTimeout(() => decide(kind), 200);
};
const right = () => fly(1, S.mode === 'review' ? 'got' : 'know'), left = () => fly(-1, S.mode === 'review' ? 'again' : 'imp');

let backTo = null;
const ACT = {
  tab: v => { S.tab = v; only = null; if (v === 'grammar') topic = null; hideToast(); shown = 60; draw(true); },
  mode: v => { S.mode = v; draw(true); },
  by: () => { S.by = S.by === 'level' ? 'topic' : 'level'; S.pick = 'all'; draw(); },
  pick: v => { S.pick = v; draw(); },
  play: (v, el) => play(v, el.dataset.voice, el),
  slow: (v, el) => { S.slow = !S.slow; el.setAttribute('aria-pressed', S.slow); save(); play($('.word').dataset.v); },
  slowonly: () => { S.slow = !S.slow; if (L.on) player.playbackRate = S.slow ? .65 : 1; draw(); },
  test: () => { S.test = !S.test; draw(); },
  tense: v => { S.tense = v; draw(); },
  imp: left, know: right, got: right, again: left, next: () => decide('next'),
  mark: v => { isImp(v) ? delete S.w[v] : setImp(v); draw(); },
  unknow: v => { delete S.w[v]; draw(); },
  open: v => { stopListening(false); backTo = {tab: S.tab, topic, y: scrollY}; hideToast(); only = v; S.tab = 'learn'; draw(true); },
  back: async () => { only = null; if (backTo) { S.tab = backTo.tab; topic = backTo.topic; const y = backTo.y; backTo = null; await draw(true); scrollTo(0, y); } else draw(true); },
  filter: v => { S.filter = v; shown = 60; draw(); },
  more: () => { shown += 120; $('#list').innerHTML = rows(); },
  book: v => { S.book = v; draw(); },
  topic: async v => {
    const l = G.find(x => x.topics.some(t => t.id === v)); if (!l) return;
    let L0; try { L0 = await (lessons[l.id] ||= get(`d/g/${l.id}.json`)); } catch { delete lessons[l.id]; return toastText('This lesson did not load. Check your connection.'); }
    if (S.tab === 'learn') backTo2 = {only, y: scrollY}; else if (S.tab !== 'grammar') backTo2 = null;
    topic = {lesson: L0, t: L0.topics.find(t => t.id === v)}; S.tab = 'grammar'; S.book = l.lv; draw(true);
  },
  closetopic: async () => { topic = null; if (backTo2) { const b = backTo2; backTo2 = null; only = b.only; S.tab = 'learn'; await draw(true); scrollTo(0, b.y); } else draw(true); },
  quiz: v => {
    const [i, j] = v.split('-').map(Number), g = topic.t, q = quiz[g.id] ||= {}; q[i] = j;
    if (g.quiz.every((x, k) => q[k] === x.a)) S.done[g.id] = day(); draw();
  },
  requiz: () => { delete quiz[topic.t.id]; draw(); },
  done: () => { const id = topic.t.id; S.done[id] ? delete S.done[id] : S.done[id] = day(); draw(); },
  flag: v => { S[v] = !S[v]; draw(); },
  dark: () => { S.dark = !dark(); draw(); },
  goal: v => { S.goal = +v; draw(); },
  undo: () => { const p = past.pop(); hideToast(); if (!p) return; const o = JSON.parse(p); const put = (t, k, x) => x === undefined ? delete t[k] : t[k] = x;
    put(S.w, o.id, o.w); put(S.seen, o.id, o.seen === undefined && o.mode === 'new' ? 0 : o.seen); if (!S.seen[o.id]) delete S.seen[o.id]; put(S.log, day(), o.log); S.mode = o.mode; S.tab = 'learn'; only = null; draw(true); },
  ltoggle: () => L.on ? stopListening() : listen(0), lnext: () => listen(1), lprev: () => listen(-1),
  backup: async () => {
    const t = JSON.stringify(S); let ok = true; try { await navigator.clipboard.writeText(t); } catch { ok = false; }
    $('#bk').innerHTML = `<textarea id="bkt" readonly aria-label="Backup text">${esc(t)}</textarea><p>${ok ? 'Copied. Paste it into Notes or a message to yourself.' : 'Select this text and copy it.'}</p>`;
  },
  restore: () => { $('#bk').innerHTML = '<textarea id="bkt" placeholder="Paste your backup here" aria-label="Paste your backup"></textarea><button type="button" class="btn" data-act="dorestore">Replace my progress with this backup</button><p id="bkm"></p>'; },
  dorestore: () => { try { const o = JSON.parse($('#bkt').value); if (!o.w || !o.seen || !o.log) throw 0; Object.assign(S, o, {tab:'settings'}); draw(true); toastText('Backup restored'); } catch { $('#bkm').textContent = 'This is not a complete backup. Copy the whole text and paste it again.'; } }
};
let backTo2 = null, dragged = false;
function toastText(t) { toast(t); $('#toast button').remove(); $('#toast').style.paddingBlock = '14px'; setTimeout(() => $('#toast').style.paddingBlock = '', 4000); }
document.addEventListener('click', e => {
  if (dragged) { dragged = false; return; }
  const hid = e.target.closest('.test .tr:not(.show)'); if (hid) { hid.classList.add('show'); return; }
  const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b.dataset.v, b);
});
document.addEventListener('input', e => { if (e.target.id === 'search') { query = e.target.value; shown = 60; $('#list').innerHTML = rows(); } });
document.addEventListener('change', e => {
  if (e.target.id === 'wpick') { S.wpick = e.target.value; shown = 60; draw(); }
  if (e.target.id === 'src') { stopListening(false); S.src = e.target.value; L.list = []; L.d = null; draw(); }
});
document.addEventListener('keydown', e => {
  if (S.tab !== 'learn' || only || e.target.matches('input,select,textarea')) return;
  if (e.key === 'ArrowRight') right(); if (e.key === 'ArrowLeft') left();
});

// Swipe the card: right = I know it, left = important. Vertical scrolling stays native.
let d = null;
document.addEventListener('pointerdown', e => {
  dragged = false;
  const c = e.target.closest('#card'); if (!c || only || e.target.closest('.tenses') || (e.pointerType === 'mouse' && e.button)) return;
  d = {c, x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, on: false};
});
document.addEventListener('pointermove', e => {
  if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { d = null; return; } if (Math.abs(dx) < 12) return; d.on = true; d.c.style.transition = 'none'; try { d.c.setPointerCapture(d.id); } catch {} }
  d.dx = dx; d.c.style.transform = `translateX(${dx}px) rotate(${dx / 50}deg)`;
  const top = Math.max(18, 80 - d.c.getBoundingClientRect().top) + 'px', o = Math.min(1, Math.abs(dx) / 90);   // keep the stamp in view on a scrolled card
  const [r, l] = d.c.querySelectorAll('.stamp'); r.style.top = l.style.top = top; r.style.opacity = dx > 0 ? o : 0; l.style.opacity = dx < 0 ? o : 0;
});
const end = e => {
  if (!d || e.pointerId !== d.id) return;
  const {c, dx, on} = d; d = null; if (!on) return;
  dragged = e.type === 'pointerup'; setTimeout(() => dragged = false, 60);
  if (e.type === 'pointerup' && Math.abs(dx) > 90) return dx > 0 ? right() : left();
  c.style.transition = 'transform .2s'; c.style.transform = ''; c.querySelectorAll('.stamp').forEach(s => s.style.opacity = 0);
};
document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
document.addEventListener('visibilitychange', () => { if (!document.hidden && W.length && !L.on && S.lastDay !== day()) { S.lastDay = day(); draw(); } });

Promise.all([get('d/words.json'), get('d/grammar.json').catch(() => [])]).then(([w, g]) => {
  W = w.map(([id, w, w2, en, de, fa, lv, topic, pos, b]) => ({id, w, w2, en, de, fa, lv, topic, pos, b, q: [w, w2, en, de, fa].join(' ').toLowerCase()}));
  W.forEach(r => BY[r.id] = r); G = g; S.lastDay = day();
  if (S.pick !== 'all' && !W.some(r => inPick(r, S.pick))) S.pick = 'all';
  draw(true);
  // fetch the rest quietly, so that the app also works offline
  const rest = [...new Set(W.map(r => r.b))].map(b => () => chunk(b)).concat(G.map(l => () => lessons[l.id] ||= get(`d/g/${l.id}.json`)));
  const step = () => { const f = rest.shift(); if (f) f().catch(() => {}).then(() => setTimeout(step, 60)); }; setTimeout(step, 1500);
}).catch(() => { $('#view').innerHTML = '<p class="empty">The words did not load. Check your connection and open the app again.</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
