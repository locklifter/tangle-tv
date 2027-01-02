// A round on this device: touching letters, words, the clock, and the powers of a wool fight.
/* ---------- A round on this device ---------- */
// round: { kind, letters, size, secs, endAt, words: [[word, second, cells]], day?, tag? }
function startRound(r) {
  round = { words: [], endAt: Date.now() + r.secs * 1000, lang, ...r }; Core.use(round.lang);
  round.sel = []; round.found = new Set(round.words.map(w => w[0]));
  Local.set('live', live());
  drawRound(!round.words.length);
}
const live = () => { const { sel, found, told, moved, tap, chain, lastAt, mal, tip, said, ...rest } = round; return rest; };
// In a game with others nobody sees points until the big reveal at the end.
// What one sees is the drawing (play.js). The page holds the real buttons, the places of the letters for fingers, and in writing what a screen reader tells.
const plain = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.textContent; };
function drawRound(fresh) {
  const mine = round; if (veiled('night', 'round', () => { if (round === mine) drawRound(fresh); })) return;
  view = 'round'; nav(); scene('night', 'play'); const act = (name, icon, text) => `<button data-act="${name}">${T(text)}</button>`;
  app.innerHTML = `<div class="play"><div class="board" role="img" aria-label="${T('Letters: {0}', round.letters.join(' '))}">${round.letters.map((l, i) => `<i class="drop" data-i="${i}"></i>`).join('')}</div><div class="buddy"><i class="cat"></i></div>
    <p id="clock" role="timer"></p><p id="score"></p><p class="say" id="say" aria-live="polite"></p><p id="fbar"></p><p id="aim"></p><ul id="words"></ul>${act('rotate', 'turn', 'Rotate board')}${round.kind === 'party' ? '' : act('finish', 'flag', 'Finish early')}<div id="choose" hidden></div></div>`;
  bindBoard(); paintRound(); paintFight(); tickRound(); draw(fresh);
}
/* ---------- The drawing ---------- */
let pen = null, pens = 0; // pen: the drawing of the round that is on the screen
const inkMark = () => JSON.stringify([innerWidth, innerHeight, document.body.dataset.scene, placeNow, Art.skinned(), lang, me.look]);
async function draw(fresh, tries = 0) {
  const box = $('.play'), mine = ++pens, r = round, as = inkMark(), still = () => mine === pens && round === r && view === 'round' && box.isConnected, old = pen;
  const ready = (async () => {
    await null; let d = null; const icons = { rotate: 'turn', finish: 'flag' }, el = s => document.querySelector('header ' + s), seen = e => e?.offsetWidth;
    const m = { letters: [...r.letters], size: r.size, gold: r.gold, cat: myCat(), look: me.look, fight: r.special === 'fight', faces: r.special === 'fight' && party?.g?.cats || [], aim: !!(r.quest || r.co), rule: r.special && r.special !== 'fight' ? T(specials[r.special].short) : '', tools: [...box.querySelectorAll(':scope>button')].map(b => ({ el: b, text: b.textContent, icon: Art.icon(icons[b.dataset.act]), flip: b.dataset.act === 'finish' })),
      corner: ['.brand', '#lang', '#sound'].map(el).filter(seen).map(e => ({ el: e, x: e.getBoundingClientRect().left, text: e.id === 'lang' ? e.textContent : '', icon: e.querySelector('svg')?.outerHTML })) };
    const open = () => Play.open(m, { still, lost: () => { if (pen === d) { dropPen(); if (still() && tries < 3) draw(false, tries + 1); } } });
    try { await drawing('play.js'); d = still() ? await open() : null; } catch (e) { console.warn('play', e); if (still() && tries < 3) { await new Promise(ok => setTimeout(ok, 400)); return draw(fresh, tries + 1); } }
    if (!d || !still()) return d?.close(); await (drapes?.shut || 0); if (!still()) return d.close();
    pen = Object.assign(d, { as, r, box }); placePage(); if (fresh && r.kind !== 'party') { r.endAt = Date.now() + r.secs * 1000; Local.set('live', live()); } // the time it took to get ready is not taken from the player
    paintAll(); d.show(); old?.close(); if (fresh) { d.deal(); for (let i = 0; i < r.letters.length; i++) setTimeout(() => { if (pen === d) Sound.play('deal', i); }, i * 38); } gauge('round', () => `open-${d.took}_late-${d.late()}`);
  })();
  if (fresh || !old) holdScreen(ready);
}
// Fetched on the page before, so that the round opens at once.
const readyRound = () => { const has = icon => ({ icon: Art.icon(icon) }); drawing('play.js').then(() => Play.ready({ cat: myCat(), look: me.look, size: 4, tools: [has('turn'), has('flag')], corner: [...document.querySelectorAll('header svg')].map(e => ({ icon: e.outerHTML })) })).catch(() => {}); };
const dropPen = () => { const d = pen; pen = null; d?.close(); };
// The page's own copies go where the drawing has them.
function placePage() {
  const a = pen.at, lay = (e, x, y, w, h) => { if (e) Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }, b = a.board, u = b.w / (round.size + .36);
  lay($('.board'), b.x, b.y, b.w, b.w); app.querySelectorAll('.play .drop').forEach((e, i) => lay(e, (i % round.size + .24) * u, (Math.floor(i / round.size) + .24) * u, u * .88, u * .88)); lay($('.play .buddy'), a.cat.x - a.cat.w / 2, a.cat.y - a.cat.w * 1.15, a.cat.w, a.cat.w * .95); lay($('.play .cat'), 0, 0, a.cat.w, a.cat.w * .95);
  app.querySelectorAll('.play>button').forEach((e, i) => { const r = a.tools[i]; lay(e, r.x, r.y, r.w, r.h); }); const w = a.words; lay($('#words'), w.x, w.y - 28 * a.k, w.w, w.h); lay($('#choose'), a.pick.x, a.pick.y, a.pick.w, a.pick.h); lay($('#clock'), a.clock.x - a.clock.d / 2, a.clock.y - a.clock.d / 2, a.clock.d, a.clock.d); lay($('#score'), a.score.x - 90 * a.k, a.score.y, 90 * a.k, 40 * a.k); lay($('#say'), a.say.mid ? a.say.x - a.say.w / 2 : a.say.x, a.say.y - 20, a.say.w, 40);
}
function paintAll() { paintRound(); if (round.co && party?.g?.goal) goalIs({ text: T('Together'), n: party.g.have, of: party.g.goal }); pen.follow(round.sel); const t = round.told; if (t?.text) say(...Object.values(t)); else pen.say.hint(T('Swipe letters, tap them, or type')); paintFight(); tickRound(); }
// It goes with its page, whatever comes next; a curtain hides it first.
new MutationObserver(() => { const d = pen; if (!d || d.box.isConnected || $('.play', app)) return; pen = null; queueMicrotask(() => (drapes?.shut || Promise.resolve()).then(() => d.close())); }).observe(app, { childList: true });
const redraw = () => { clearTimeout(draw.t); draw.t = setTimeout(() => { if (view === 'round' && round && pen && pen.as !== inkMark()) draw(); }, 150); };
addEventListener('resize', redraw); new MutationObserver(redraw).observe(document.body, { attributes: true, attributeFilter: ['data-scene', 'data-place'] });
function goalIs(g, hop) { const e = $('#aim'), t = `${g.text} ${g.n}/${g.of}`; if (e.textContent !== t) e.textContent = t; e.classList.toggle('done', g.stars ? true : g.n >= g.of); pen?.aim.set(g, hop); }
const centre = () => pen ? pen.middle : [innerWidth / 2, innerHeight / 2];
const tagOf = w => [Core.show(w).toUpperCase(), Math.min(7, w.length)];
function paintRound(news) {
  // Points stay secret until the round is over, so the screen only counts words.
  const n = round.words.length, unit = plural(n, 'word').split(' ')[1], list = [...round.words].reverse(); $('#score').textContent = `${n} ${unit}`; pen?.score(n, unit, news);
  if (round.quest) paintAim(); $('#words').innerHTML = list.map(([w]) => `<li class="${tone(w)}">${word(w)}</li>`).join(''); pen?.words.set(list.map(([w]) => tagOf(w)), news);
}
// cls: live (the letters so far), good, bad, dupe or dupe late
function say(text, cls = '') {
  const el = $('#say'); if (round) round.told = { text, cls }; if (el) { el.textContent = text || ''; el.className = 'say ' + cls; } if (!pen) return;
  if (!text) pen.say.hint(T('Swipe letters, tap them, or type')); else if (cls === 'live' || cls === 'good') pen.say.letters(text, cls === 'good'); else pen.say.tag(text, cls === 'bad' ? 'bad' : cls.includes('late') ? 'late' : 'dupe');
}
const spell = sel => sel.map(i => round.letters[i]).join('');
function select(sel) {
  const was = round.sel.length;
  round.sel = sel;
  pen?.follow(sel); const text = spell(sel).toUpperCase(); if (text || was) say(text, 'live');
  if (sel.length) hush();
  if (sel.length > was || (sel.length === 1 && was !== 1)) { Sound.play('letter', sel.length - 1); navigator.vibrate?.(8); } else if (sel.length && sel.length < was) Sound.play('back', sel.length);
}
// How big a fuss the room makes of a word, by its length. Points grow by one a letter; the fuss grows faster.
const fuss = w => [0, 0, 0, 1, 1, 2, 3, 5][w.length] ?? 11;
const praise = { 2: 'Nice', 3: 'Lovely', 5: 'Purrfect', 11: 'Unreal' };
// A word already on the list: the path blinks, a tag lands on the board and the word jumps in the list.
function repeat(word, path) {
  const shownWord = Core.show(word).toUpperCase();
  round.chain = 0; streak(0); Sound.play('again'); navigator.vibrate?.([45, 60, 45]); mood($('.buddy .cat'), 'shock', 900);
  pen?.release(path, 'dupe'); say(T('{0} already found', shownWord), 'dupe'); pen?.float.stamp(shownWord, T('Already found!')); pen?.words.again(shownWord);
}
const hush = () => pen?.float.hush();
function submit(word, path) {
  round.sel = []; pen?.follow([]);
  if (Date.now() >= round.endAt) return;
  if (path?.some(tied)) path = null;
  const W = word.toUpperCase(), cat = $('.buddy .cat');
  const no = (sound, why) => { Sound.play(sound); if (path) pen?.release(path, false); mood(cat, sound === 'wrong' ? 'shock' : 'angry', 700); round.chain = 0; if (sound === 'wrong') streak(0); say(why, 'bad'); };
  if (word.length < 3) return word.length < 2 ? say('') : no('again', T('At least 3 letters!'));
  if (!path && round.mal && Core.pathFor(round.letters, round.size, word)) return no('again', T('Some of its letters are tied up!'));
  if (!path) return no('wrong', T('{0} isn’t on the board', W));
  if (round.found.has(word)) return repeat(word, path);
  if (!Core.has(word)) return no('wrong', T('{0} isn’t in the word list', W));
  round.found.add(word);
  const golden = round.special === 'gold' && Core.boosted(round, word) || !!round.golden;
  if (round.golden) { round.golden = false; (round.au ||= []).push(word); }
  round.words.push([word, Math.min(round.secs, Math.max(0, Math.round(round.secs - (round.endAt - (round.extra || 0) - Date.now()) / 1000))), path]);
  Local.set('live', live());
  const p = fuss(word), now = Date.now();
  round.chain = now - (round.lastAt || 0) < 8000 ? (round.chain || 0) + 1 : 1; round.lastAt = now;
  say(Core.show(word).toUpperCase(), 'good'); Sound.play('word', p);
  if (round.kind !== 'party' || !party?.g?.big) Sound.play('says', round.kind === 'party' ? myCat() : me.cat, p); // with a big screen, the animal is heard there
  navigator.vibrate?.(p >= 5 ? [25, 40, 60] : 22);
  const [x, y] = pen ? pen.spot(path.at(-1)) : centre();
  pen?.burst(x, y, 6 + p * 4, undefined, p >= 5 ? ['pom', 'scrap', 'star'] : ['pom', 'scrap'], .7 + p * .06);
  if (golden) { pen?.float.praise(T('Golden!'), 5); pen?.burst(x, y, 14, ['#ffdf5e', '#fff6c4'], ['star'], .9); }
  else if (praise[p]) pen?.float.praise(T(praise[p]), p);
  else if (round.chain >= 3) pen?.float.streak(T('{0} in a row', round.chain));
  fireworks(word.length, x, y, .6, round.kind === 'party' && party?.g?.big ? 0 : .6, false, pen?.rocket); if (p >= 2) pen?.shiver(); // with a big screen, they are heard there
  if (p >= 5) { pen?.quake(6); pen?.cannon(-1, 26); pen?.cannon(1, 26); }
  mood(cat, p >= 3 ? 'love' : 'happy', 1100);
  paintRound(true); pen?.release(path, true, tagOf(word)[0]);
  if (round.special === 'fight') { if (round.tip?.word === word) round.tip = null; streak((round.run || 0) + 1, word.length); }
  if (round.kind === 'party') publishMine();
  if (round.quest && Quest.level(round.quest).type === 'cover' && questNow(round).n >= Quest.level(round.quest).goals[0]) { const r = round; setTimeout(() => { if (round === r) endRound(false); }, 700); }
}
// Turning the board: it swings a quarter turn while its letters stay upright. Another press adds a turn.
let swing = null;
const swinging = () => swing ? Math.min(1, (performance.now() - swing.t) / 420) : 1, glide = u => 1 - (1 - u) ** 3;
function turnBoard() {
  const left = swing ? -swing.from * (1 - glide(swinging())) : 0, from = -90 - left; $('.board').setAttribute('aria-label', T('Letters: {0}', round.letters.join(' '))); swing = Fx.still.matches ? null : { t: performance.now(), from };
  if (round.told?.cls === 'live') say(''); pen?.turn([...round.letters], round.gold, from); if (round.quest) paintAim(); paintFight(); Sound.play('swish');
}
// The line of words follows a finger.
function pullWords(el) {
  let last = null, speed = 0; el.onpointerdown = e => { last = e; speed = 0; try { el.setPointerCapture(e.pointerId); } catch {} pen?.words.drag.down(); };
  el.onpointermove = e => { if (!last || !pen) return; const d = pen.words.row ? e.clientX - last.clientX : e.clientY - last.clientY; speed = d / Math.max(1, e.timeStamp - last.timeStamp); last = e; pen.words.drag.by(d); };
  el.onpointerup = el.onpointercancel = () => { if (last) pen?.words.drag.up(speed); last = null; };
}
/* ---------- Wool fight: on the phone ---------- */
const tied = i => round?.mal?.kind === 'knots' && round.mal.cells.includes(i);
const loose = () => round.letters.map((l, i) => tied(i) ? '#' : l); // the letters that can be used now
const rivals = () => { const g = party?.g; if (!g || g.coop) return false; const mine = g.seats.indexOf(me.pid); return g.seats.some((p, i) => i !== mine && !(g.duel && g.sides[i] === g.sides[mine])); };
// n good words in a row. Six of them, or one of six letters, give a power; a wrong word starts the row again.
function streak(n, length = 0) {
  if (round.special !== 'fight') return;
  const wins = (n >= Fight.NEED ? 1 : 0) + (length >= Fight.NEED ? 1 : 0); round.run = n >= Fight.NEED ? 0 : n;
  if (wins && playing()) { round.owed = Math.min(3, (round.owed || 0) + wins); deal(); }
  Local.set('live', live()); paintFight();
}
// Powers are for the time that everybody plays, not for the extra seconds.
const playing = () => round.endAt - (round.extra || 0) - Date.now() > 1500;
function deal() {
  if (round.offer || !round.owed) return;
  round.owed--; round.offer = Fight.offer({ rivals: rivals(), before: round.before, time: round.times, shield: round.shield, golden: round.golden }); round.before = round.offer;
  pen?.float.praise(T('A power!'), 5); Sound.play('unlock'); navigator.vibrate?.([30, 40, 30, 40, 80]);
}
function usePower(kind) {
  if (!round?.offer?.includes(kind) || !playing()) return;
  round.offer = null; (round.pw ||= []).push(kind); const told = (text, k = kind) => tell(text, k, 'good', 2600);
  pen?.float.power(kind); Sound.play(Fight.tricks.includes(kind) ? 'swish' : 'join', myCat()); navigator.vibrate?.(30);
  if (kind === 'time') { round.extra = (round.extra || 0) + Fight.MORE * 1000; round.times = (round.times || 0) + 1; round.endAt += Fight.MORE * 1000; pen?.swell(); told(T('5 more seconds at the end!')); }
  else if (kind === 'shield') { round.shield = true; told(T('Your shield is up!')); }
  else if (kind === 'golden') { round.golden = true; told(T('Your next word counts double!')); }
  else if (kind === 'hint') hint(); else told(T('On its way!'));
  deal(); Local.set('live', live()); publishMine(); paintFight();
}
// A good word nobody has shown yet on this phone: its first letter glows, and its length is told.
function hint() {
  const left = Core.commonOn(loose(), round.size).filter(w => !round.found.has(w)), long = left.filter(w => w.length >= 5 && w.length <= 8), from = long.length ? long : left; if (!from.length) return;
  const word = from[Math.floor(Math.random() * from.length)]; round.tip = { word, cell: Core.pathFor(loose(), round.size, word)[0], until: Date.now() + 15000 };
  tell(T('A word of {0} letters starts here', word.length), 'hint', 'good', 15000);
}
// What the strip above the board says for a while, instead of the row of beads.
function tell(text, kind, cls = '', ms = 2600) { round.said = { text, kind, cls, until: Date.now() + ms }; paintFight(); }
// Somebody's trick lands here. x: [id, to, from, kind, blocked, name]
function trickOn([id, , from, kind, blocked, name]) {
  round.hitAt = id; const who = esc(clean(String(name || '')) || T('Player')), n = round.letters.length, cat = Math.round(num(party.g.cats[party.g.seats.indexOf(from)], 0, Art.cats.length - 1, 0)); if (!$('.play')) return;
  if (blocked) { round.shield = false; tell(who, 'shield', 'good', 3000); round.said.cat = cat; paintFight(); pen?.fight.guard(); Sound.play('laugh', myCat()); navigator.vibrate?.(40); return Local.set('live', live()); }
  round.said = null; round.mal = { kind, who, cat, cells: Fight.cellsFor(kind, n), taps: 0, until: Date.now() + Fight.lasts[kind] * 1000 }; typed = '';
  if (round.sel.length) select([]);
  mood($('.buddy .cat'), 'shock', 1200); if (party.g.big) Sound.play('bonk'); else { Sound.play('shout', langOf(party.g), Math.floor(Math.random() * 60), cat); setTimeout(() => Sound.play('bonk'), 700); } // the TV shouts for everyone navigator.vibrate?.([80, 40, 80]); pen?.quake(8);
  if (kind === 'spin') { const mine = round.mal, turn = () => { if (round?.mal === mine && view === 'round') acts.rotate(); }; turn(); setTimeout(turn, 1500); setTimeout(turn, 3000); }
  paintFight(true); Local.set('live', live());
}
// Five taps and the visitor laughs so much that they leave.
function tickle(e) {
  const m = round.mal; m.taps++; Sound.play('laugh', m.cat); navigator.vibrate?.(15); pen?.fight.tickle(); pen?.burst(e.clientX, e.clientY, 6, ['#ffd84d', '#ffffff'], ['star', 'pom'], .5);
  if (m.taps >= 5) endTrick(true);
}
function endTrick(won) {
  round.mal = null; if (won) Sound.play('hop'); paintFight();
}
function fightTick() {
  const now = Date.now(); if (round.mal?.until <= now) endTrick(); if (round.tip?.until <= now) { round.tip = null; paintFight(); }
  if (round.offer && !playing()) round.offer = null;
  paintFight();
}
function paintFight(news) {
  if (!round || round.special !== 'fight' || !$('#fbar')) return;
  const now = Date.now(), m = round.mal; if (round.said?.until <= now) round.said = null; const said = round.said;
  const bar = m ? { small: T(m.kind === 'cat' ? '{0} is napping' : '{0} sends you', m.who), large: m.kind === 'cat' ? T('Tickle them!') : T('{0}!', T(Fight.names[m.kind])), cat: m.cat } : said?.cat !== undefined ? { small: T('Your shield stops'), large: T('{0}!', said.text), cat: said.cat, good: true } : said ? { text: said.text, icon: said.kind, good: said.cls === 'good' } : round.offer ? { text: T('Pick your power!'), good: true } : { beads: round.run || 0, badges: [round.shield && 'shield', round.golden && 'golden'].filter(Boolean) };
  const told = bar.beads !== undefined ? T('{0} of {1} words in a row', bar.beads, Fight.NEED) : bar.text || `${bar.small} ${bar.large}`; if ($('#fbar').textContent !== told) $('#fbar').textContent = told;
  const pick = $('#choose'), list = round.offer || [], key = list.join(); pick.hidden = !key;
  if (pick.dataset.h !== key) { pick.dataset.h = key; pick.innerHTML = list.map(k => `<button data-act="power" data-power="${k}">${T(Fight.names[k])}. ${T(Fight.does[k])}</button>`).join(''); }
  if (m) $('.play').dataset.mal = m.kind; else delete $('.play').dataset.mal; if (!pen) return; const f = pen.fight; f.bar(bar, news || !!said || key); const ms = m && Fight.lasts[m.kind] * 1000; f.wane(m ? m.until : 0, ms); if (m) f.seconds(Math.max(1, Math.ceil((m.until - now) / 1000)));
  const at = f.pick(list.map(k => ({ kind: k, trick: Fight.tricks.includes(k), name: T(Fight.names[k]), does: T(Fight.does[k]), label: T(Fight.tricks.includes(k) ? 'Attack' : 'Help') }))); [...pick.children].forEach((b, i) => Object.assign(b.style, { left: at[i].x - pen.at.pick.x + 'px', top: at[i].y - pen.at.pick.y + 'px', width: at[i].w + 'px', height: at[i].h + 'px' }));
  f.mal(m && m.kind !== 'spin' ? { kind: m.kind, id: m.until, cells: m.cells, cat: m.cat } : null, news); f.tip(round.tip ? round.tip.cell : null); pen.glow(!!round.golden);
}
// Safari on iPhone ignores touch-action on a drawing (WebKit bug 200610) and scrolled the page under the finger, so the box around the board refuses too, and so do the touches themselves.
const hold = (el, ...types) => types.forEach(t => el.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }));
function bindBoard() {
  const svg = $('.board');
  hold(svg, 'touchstart', 'touchmove'); hold($('.play'), 'touchmove'); hold($('#words'), 'touchstart'); pullWords($('#words'));
  let last = null;
  const place = (x, y) => { const b = svg.getBoundingClientRect(), unit = b.width / (round.size + .36); return [(x - b.left) / unit - .18, (y - b.top) / unit - .18]; };
  // The first touch takes a letter anywhere in its square. A slide needs its circle: the gaps let a diagonal pass between two neighbours.
  const at = (x, y, whole) => {
    const [cx, cy] = place(x, y), col = Math.floor(cx), row = Math.floor(cy);
    if (col < 0 || row < 0 || col >= round.size || row >= round.size) return -1;
    return whole || Math.hypot(cx - col - .5, cy - row - .5) < .43 ? row * round.size + col : -1;
  };
  const touches = i => Core.neighbours(round.size)[round.sel.at(-1)].includes(i);
  svg.onpointerdown = e => {
    if (!pen || last || swinging() < .6) return; // the letters are still on their way
    if (round.mal?.kind === 'cat') { e.preventDefault(); return tickle(e); }
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch {}
    last = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const i = at(e.clientX, e.clientY, true);
    round.moved = false; round.tap = false;
    if (tied(i)) { Sound.play('again'); pen?.fight.tug(); return select([]); }
    if (i < 0) return select([]);
    if (round.sel.length && i === round.sel.at(-1)) round.tap = true;
    else if (round.sel.length && !round.sel.includes(i) && touches(i)) select([...round.sel, i]);
    else select([i]);
  };
  svg.onpointermove = e => {
    if (!last || last.id !== e.pointerId || !round.sel.length) return;
    // Fast swipes skip pixels, so check points along the line since the last event.
    const dx = e.clientX - last.x, dy = e.clientY - last.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
    for (let k = 1; k <= n; k++) {
      const i = at(last.x + dx * k / n, last.y + dy * k / n), s = round.sel;
      if (i < 0 || i === s.at(-1) || tied(i)) continue;
      if (s.length > 1 && i === s.at(-2)) { select(s.slice(0, -1)); round.moved = true; }
      else if (!s.includes(i) && touches(i)) { select([...s, i]); round.moved = true; }
    }
    last.x = e.clientX; last.y = e.clientY;
    // The loose end of the yarn follows the finger.
    const [tx, ty] = place(last.x, last.y), [lx, ly] = [round.sel.at(-1) % round.size + .5, Math.floor(round.sel.at(-1) / round.size) + .5], far = Math.hypot(tx - lx, ty - ly), k = Math.min(1, .8 / (far || 1));
    pen?.follow(round.sel, far > .2 && [lx + (tx - lx) * k, ly + (ty - ly) * k]);
  };
  const up = e => {
    if (!last || last.id !== e.pointerId) return;
    last = null;
    if (e.type === 'pointercancel') return select([]);
    pen?.follow(round.sel);
    if (round.sel.length && (round.moved || round.tap)) submit(spell(round.sel), round.sel);
  };
  svg.onpointerup = up; svg.onpointercancel = up;
}
let typed = '';
addEventListener('keydown', e => {
  if (view !== 'round' || !round || app.inert || e.ctrlKey || e.metaKey || e.altKey) return;
  const letter = e.key.length === 1 ? Core.plain(e.key.toLowerCase()) : '';
  if (/^[a-z]+$/.test(letter)) typed = (round.sel.length ? '' : typed) + letter;
  else if (e.key === 'Backspace') typed = typed.slice(0, -1);
  else if (e.key === 'Escape') typed = '';
  else if (e.key === 'Enter' && typed) { e.preventDefault(); const w = typed; typed = ''; return submit(w, Core.pathFor(loose(), round.size, w)); }
  else return;
  round.sel = [];
  pen?.follow(typed ? Core.pathFor(loose(), round.size, typed) || [] : []);
  Sound.play('letter', Math.max(0, typed.length - 1));
  say(typed.toUpperCase(), 'live');
});
function tickRound() {
  if (!round || view !== 'round' || !$('#clock')) return;
  const ms = Math.max(0, round.endAt - Date.now()), left = Math.ceil(ms / 1000), c = $('#clock'), last = left <= 10;
  if (c.textContent !== clockText(left)) { c.textContent = clockText(left); if (left && last) { Sound.play('tick', left); pen?.tick(); } }
  pen?.clock(c.textContent, Math.min(1, ms / 1000 / round.secs), last); document.body.classList.toggle('hurry', last && left > 0);
  Sound.heat(left <= 10 ? 2 : left <= round.secs / 2 ? 1 : 0); Sound.rush(ms / 1000);
  if (round.special === 'fight') fightTick();
  if (view === 'round') cast.alone($('.buddy .cat'), left, round.lastAt || round.endAt - round.secs * 1000);
  if (!left && (pen || round.kind === 'party')) endRound();
}
function record(r, extra = {}, shared = null, strike = false) {
  const more = w => (r.special && Core.boosted(r, w) ? 1 : 0) + (r.au?.includes(w) ? 1 : 0);
  Core.use(langOf(r));
  const cells = Array(r.size ** 2).fill(0);
  r.words.forEach(([, , p]) => p?.forEach(i => cells[i]++));
  const easy = Core.commonOn(r.letters, r.size), mine = new Set(r.words.map(w => w[0]));
  return { kind: r.kind, lang: langOf(r), t: Date.now(), size: r.size, secs: r.secs, letters: r.letters, cells,
    used: Math.max(Math.min(30, r.secs), Math.min(r.secs, Math.round(r.secs - Math.max(0, r.endAt - Date.now()) / 1000))),
    score: r.words.reduce((s, [w]) => s + Core.worth(w, shared, strike, more(w)), 0), rules: 2, ...(r.special ? { special: r.special, gold: r.gold } : {}), ...(r.au?.length ? { au: r.au } : {}),
    w: r.words.map(([w, s]) => [w, s, !shared ? 0 : !shared.has(w) ? 2 : strike ? 1 : 0]), common: [easy.filter(w => mine.has(w)).length, easy.length], ...extra };
}
// Time ran out with a word half made: the board stays a moment under a "Too late!" tag, then the next screen comes.
let lateUntil = 0;
const LATE = 1500;
function tooLate(w) {
  const svg = $('.board'), W = w.toUpperCase(); lateUntil = Date.now() + LATE;
  svg.onpointerdown = svg.onpointermove = svg.onpointerup = svg.onpointercancel = null; $('.play').inert = true;
  pen?.release(round.sel, 'late'); pen?.clock(mmss(0), 0, true); $('#clock').textContent = mmss(0);
  say(T('{0}: too late!', W), 'dupe late'); mood($('.buddy .cat'), 'shock', LATE); navigator.vibrate?.([70, 50, 140]); hush(); pen?.float.stamp(W, T('Too late!'), true);
}
// timeUp is false when the player chose to stop early.
function endRound(timeUp = true) {
  const r = round, half = typed || spell(r.sel || []), late = timeUp && view === 'round' && half.length > 1; typed = '';
  Sound.play('over'); document.body.classList.remove('hurry');
  if (late) tooLate(half);
  if (r.kind === 'party') {
    r.over = true; view = 'over'; publishMine(true);
    const mine = party;
    if (late) setTimeout(() => { if (party === mine && view === 'over') phoneView(); }, LATE);
    return phoneView();
  }
  const kept = Store.add(record(r, r.quest ? questExtra(r) : dailyExtra(r)));
  const next = () => { hush(); Local.del('live'); if (r.quest) questEnd(kept, r); else finale(kept); };
  round = null; if (kept) Local.del('live');
  if (!late) return next();
  view = 'late'; setTimeout(() => { if (view === 'late') next(); }, LATE);
}
