// A round on this device: touching letters, words, the clock, and the powers of a wool fight.
/* ---------- A round on this device ---------- */
// round: { kind, letters, size, secs, endAt, words: [[word, second, cells]], day?, tag? }
function startRound(r) {
  round = { words: [], endAt: Date.now() + r.secs * 1000, lang, ...r }; Core.use(round.lang);
  round.sel = []; round.found = new Set(round.words.map(w => w[0]));
  Local.set('live', live());
  drawRound(!round.words.length);
}
const live = () => { const { sel, found, moved, tap, chain, lastAt, mal, tip, said, ...rest } = round; return rest; };
// In a game with others nobody sees points until the big reveal at the end.
function drawRound(fresh) {
  view = 'round'; scene('night', 'play');
  app.innerHTML = `<div class="play"><div class="field-of-play"><div class="hud"><div class="timer" id="timer">${woolRing()}<div class="big clock" id="clock" role="timer"></div></div><div class="buddy">${Art.cat(myCat(), 'idle', 0, me.look)}</div><div class="big score" id="score"></div></div>
    <div class="say" id="say" aria-live="polite" data-hint="${T('Swipe letters, tap them, or type')}"></div>${round.special === 'fight' ? '<div class="fbar" id="fbar"></div><div class="wane" id="wane" aria-hidden="true"></div>' : ''}${board(round.letters, round.size, [], fresh ? 'deal' : '', round.gold)}${round.quest || round.co ? '<div class="aim" id="aim"></div>' : ''}${round.special && round.special !== 'fight' ? `<p class="rule">${T(specials[round.special].short)}</p>` : ''}</div>
    <div class="stack found"><div class="choose" id="choose" hidden></div><div class="row tools"><button class="btn line" data-act="rotate">${Art.icon('turn')}<span>${T('Rotate board')}</span></button>${round.kind === 'party' ? '' : `<button class="btn line" data-act="finish">${Art.icon('flag')}<span>${T('Finish early')}</span></button>`}</div><ul class="words" id="words"></ul></div></div>`;
  if (fresh) for (let i = 0; i < round.letters.length; i++) setTimeout(() => Sound.play('deal', i), i * 38);
  bindBoard(); paintRound(); paintFight(); tickRound(); fitRound();
}
function paintRound() {
  // Points stay secret until the round is over, so the screen only counts words.
  const n = round.words.length;
  $('#score').innerHTML = `<span>${n}</span> <small>${plural(n, 'word').split(' ')[1]}</small>`;
  if (round.quest) paintAim();
  $('#words').innerHTML = [...round.words].reverse().map(([w], i) => `<li class="${tone(w)} ${i ? '' : 'new'}">${word(w)}</li>`).join('');
}
function say(text, cls = '') { const el = $('#say'); if (el) el.style.setProperty('--long', Math.max(6, text?.length || 0)); if (el) el.innerHTML = !text ? '' : cls === 'bad' ? `<span class="bad ${text.length > 24 ? 'long' : ''}">${Art.head(round.kind === 'party' ? myCat() : me.cat, 'shock')}<span>${esc(text).replace(/^\p{Lu}{2,}/u, '<b>$&</b>')}</span></span>` : cls.startsWith('dupe') ? `<span class="${cls}">${esc(text)}</span>` : pop(text, cls); }
const spell = sel => sel.map(i => round.letters[i]).join('');
function select(sel) {
  const was = round.sel.length;
  round.sel = sel;
  trace($('.board'), sel, round.size);
  const el = $('#say'), text = spell(sel).toUpperCase(), chip = $('.chip.live', el); el.style.setProperty('--long', Math.max(6, text.length));
  if (!text) el.innerHTML = '';
  else if (chip && sel.length > was) chip.insertAdjacentHTML('beforeend', `<b>${esc(round.letters[sel.at(-1)].toUpperCase())}</b>`);
  else el.innerHTML = pop(text, 'live');
  if (sel.length) hush();
  if (sel.length > was || (sel.length === 1 && was !== 1)) { Sound.play('letter', sel.length - 1); navigator.vibrate?.(8); } else if (sel.length && sel.length < was) Sound.play('back', sel.length);
}
// How big a fuss the room makes of a word, by its length. Points grow by one a letter; the fuss grows faster.
const fuss = w => [0, 0, 0, 1, 1, 2, 3, 5][w.length] ?? 11;
const praise = { 2: 'Nice', 3: 'Lovely', 5: 'Purrfect', 11: 'Unreal' };
// A word already on the list: the path blinks, a tag lands on the board and the word jumps in the list.
function repeat(word, path) {
  const svg = $('.board'), shownWord = Core.show(word).toUpperCase(), [x, y] = Fx.mid(svg);
  round.chain = 0; streak(0); Sound.play('again'); navigator.vibrate?.([45, 60, 45]); mood($('.buddy .cat'), 'shock', 900);
  release(svg, path, 'dupe');
  say(T('{0} already found', shownWord), 'dupe');
  hush(); Fx.float(x, y, `<b>${esc(shownWord)}</b>${T('Already found!')}`, 'dupe');
  const li = $('#words').children[round.words.length - 1 - round.words.findIndex(([w]) => w === word)], ul = $('#words');
  if (!li) return;
  ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: Fx.still.matches ? 'auto' : 'smooth' });
  li.classList.remove('dupe'); void li.offsetWidth; li.classList.add('dupe'); setTimeout(() => li.classList.remove('dupe'), 1600);
}
const hush = () => document.querySelectorAll('.float.dupe').forEach(f => f.remove());
function submit(word, path) {
  round.sel = []; trace($('.board'), [], round.size);
  if (Date.now() >= round.endAt) return;
  if (path?.some(tied)) path = null;
  const W = word.toUpperCase(), svg = $('.board'), cat = $('.buddy .cat');
  const no = (sound, why) => { Sound.play(sound); if (path) release(svg, path, false); mood(cat, sound === 'wrong' ? 'shock' : 'angry', 700); round.chain = 0; if (sound === 'wrong') streak(0); say(why, 'bad'); Fx.shake($('#say')); };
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
  release(svg, path, true);
  const [x, y] = Fx.mid(svg.querySelector(`[data-i="${path.at(-1)}"]`));
  Fx.burst(x, y, 6 + p * 4, undefined, p >= 5 ? ['pom', 'scrap', 'star'] : ['pom', 'scrap'], .7 + p * .06);
  if (golden) { const [bx, by] = Fx.mid(svg); Fx.float(bx, by, T('Golden!'), 'praise p5'); Fx.burst(x, y, 14, ['#ffdf5e', '#fff6c4'], ['star'], .9); }
  else if (praise[p]) { const [bx, by] = Fx.mid(svg); Fx.float(bx, by, T(praise[p]), 'praise p' + p); }
  else if (round.chain >= 3) { const [bx, by] = Fx.mid(svg); Fx.float(bx, by, T('{0} in a row', round.chain), 'streak'); }
  fireworks(word.length, x, y, .6, round.kind === 'party' && party?.g?.big ? 0 : .6); // with a big screen, they are heard there
  if (p >= 5) { Fx.shake(app, 6); Fx.cannon(-1, 26); Fx.cannon(1, 26); }
  mood(cat, p >= 3 ? 'love' : 'happy', 1100);
  paintRound(); Fx.anim($('#score span'), [{ transform: 'scale(1.6) rotate(-6deg)' }, { transform: 'none' }], { duration: 380 });
  if (round.special === 'fight') { if (round.tip?.word === word) round.tip = null; streak((round.run || 0) + 1, word.length); }
  if (round.kind === 'party') publishMine();
  if (round.quest && Quest.level(round.quest).type === 'cover' && questNow(round).n >= Quest.level(round.quest).goals[0]) { const r = round; setTimeout(() => { if (round === r) endRound(false); }, 700); }
}
// Turning the board: it lifts a little and swings a quarter turn while its letters stay upright. Another press adds a turn.
let swing = null;
const swinging = () => swing ? Math.min(1, (performance.now() - swing.t) / 420) : 1, glide = u => 1 - (1 - u) ** 3;
const turning = () => swing ? -swing.from * (1 - glide(swinging())) : 0;
function spin(from) {
  swing = null; const svg = $('.board'); if (!svg || Fx.still.matches) return;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), c = round.size / 2, steps = Array.from({ length: 13 }, (_, i) => i / 12), o = { duration: 420 };
  g.append(...svg.childNodes); svg.append(g); g.style.transformOrigin = `${c}px ${c}px`; swing = { t: performance.now(), from };
  g.animate(steps.map(u => { const a = from * (1 - glide(u)), r = Math.abs(a % 90) * Math.PI / 180; return { transform: `rotate(${a}deg) scale(${1 / (Math.cos(r) + Math.sin(r))})` }; }), o);
  svg.querySelectorAll('[data-t]').forEach(l => l.animate(steps.map(u => ({ transform: `rotate(${-from * (1 - glide(u))}deg)` })), o));
  Sound.play('swish');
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
  const [x, y] = Fx.mid($('.board')); Fx.float(x, y, T('A power!'), 'praise p5'); Sound.play('unlock'); navigator.vibrate?.([30, 40, 30, 40, 80]);
}
function usePower(kind) {
  if (!round?.offer?.includes(kind) || !playing()) return;
  round.offer = null; (round.pw ||= []).push(kind); const [x, y] = Fx.mid($('.board')), told = (text, k = kind) => tell(text, k, 'good', 2600);
  Fx.float(x, y, Art.power(kind), 'face'); Sound.play(Fight.tricks.includes(kind) ? 'swish' : 'join', myCat()); navigator.vibrate?.(30);
  if (kind === 'time') { round.extra = (round.extra || 0) + Fight.MORE * 1000; round.times = (round.times || 0) + 1; round.endAt += Fight.MORE * 1000; Fx.anim($('#timer'), [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 500 }); told(T('5 more seconds at the end!')); }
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
  round.hitAt = id; const who = esc(clean(String(name || '')) || T('Player')), n = round.letters.length, cat = Math.round(num(party.g.cats[party.g.seats.indexOf(from)], 0, Art.cats.length - 1, 0)), svg = $('.board'); if (!svg) return;
  if (blocked) { round.shield = false; tell(who, 'shield', 'good', 3000); round.said.cat = cat; paintFight(); svg.insertAdjacentHTML('afterend', `<div class="guard">${Art.power('shield')}</div>`); const g = $('.guard'); setTimeout(() => g.remove(), 1300); Sound.play('laugh', myCat()); navigator.vibrate?.(40); return Local.set('live', live()); }
  round.said = null; round.mal = { kind, who, cat, cells: Fight.cellsFor(kind, n), taps: 0, until: Date.now() + Fight.lasts[kind] * 1000 }; typed = '';
  if (round.sel.length) select([]);
  mood($('.buddy .cat'), 'shock', 1200); if (party.g.big) Sound.play('bonk'); else { Sound.play('shout', langOf(party.g), Math.floor(Math.random() * 60), cat); setTimeout(() => Sound.play('bonk'), 700); } // the TV shouts for everyone navigator.vibrate?.([80, 40, 80]); Fx.shake($('.field-of-play'));
  if (kind === 'spin') { const mine = round.mal, turn = () => { if (round?.mal === mine && view === 'round') acts.rotate(); }; turn(); setTimeout(turn, 1500); setTimeout(turn, 3000); }
  paintFight(true); Local.set('live', live());
}
// Five taps and the visitor laughs so much that they leave.
function tickle(e) {
  const m = round.mal, cat = $('.mal .cat'); m.taps++; Sound.play('laugh', m.cat); navigator.vibrate?.(15); mood(cat, 'laugh', 1500); Fx.shake($('.mal')); Fx.burst(e.clientX, e.clientY, 6, ['#ffd84d', '#ffffff'], ['star', 'pom'], .5);
  if (m.taps >= 5) endTrick(true);
}
function endTrick(won) {
  const g = $('.mal'); round.mal = null; if (won) Sound.play('hop');
  if (g) { g.classList.add('gone'); setTimeout(() => g.remove(), 450); } paintFight();
}
function fightTick() {
  const now = Date.now(); if (round.mal?.until <= now) endTrick(); if (round.tip?.until <= now) { round.tip = null; paintFight(); }
  if (round.offer && !playing()) round.offer = null;
  paintFight();
}
// Whose trick it is, with their face. The one who sits on the board can be tickled away.
const sent = (cls, cat, k, small, large) => `<span class="sent ${cls}" style="--c:${Art.at(cat).scarf}"><i>${Art.head(cat, cls ? 'sad' : 'laugh')}</i><span><em>${small}</em><b>${large}</b></span>${Art.power(k)}</span>`;
// The patches reach down to the end of the screen, whatever the list of words leaves.
const roomFor = pick => pick.style.setProperty('--low', Math.round(pick.parentNode.getBoundingClientRect().bottom - innerHeight + 14) + 'px');
// The time that a trick has left: wool on the top cord of the board, which one animation pulls away.
function paintWane(m) {
  const el = $('#wane'), id = String(m?.until || ''), ms = m && Fight.lasts[m.kind] * 1000; if (!el) return;
  if ((el.dataset.id || '') !== id) { el.dataset.id = id; el.innerHTML = m ? `<div><span style="animation:wane ${ms}ms ${Math.min(0, m.until - ms - Date.now())}ms linear both"><b></b></span></div>` : ''; }
  const s = m && String(Math.max(1, Math.ceil((m.until - Date.now()) / 1000))), b = $('b', el); if (b && b.textContent !== s) b.textContent = s;
}
function paintFight(news) {
  const bar = $('#fbar'); if (!bar || !round || round.special !== 'fight') return;
  const now = Date.now(), m = round.mal; if (round.said?.until <= now) round.said = null;
  const set = (el, html) => { if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; return true; } };
  const hit = (cls, k, text) => `<span class="hit ${cls}">${Art.power(k)}<b>${text}</b></span>`, run = round.run || 0;
  const badges = `${round.shield ? Art.power('shield') : ''}${round.golden ? Art.power('golden') : ''}`;
  set(bar, m ? m.kind === 'cat' ? sent('', m.cat, m.kind, T('{0} is napping', m.who), T('Tickle them!')) : sent('', m.cat, m.kind, T('{0} sends you', m.who), T('{0}!', T(Fight.names[m.kind]))) : round.said?.cat !== undefined ? sent('good', round.said.cat, 'shield', T('Your shield stops'), T('{0}!', round.said.text)) : round.said ? hit(round.said.cls, round.said.kind, round.said.text) : round.offer ? `<span class="hit good"><b>${T('Pick your power!')}</b></span>` : `<span class="beads" role="img" aria-label="${T('{0} of {1} words in a row', run, Fight.NEED)}">${Array.from({ length: Fight.NEED }, (_, i) => `<i class="${i < run ? 'f' : ''}"></i>`).join('')}</span>${badges}`);
  paintWane(m); if (news) Fx.anim($('.sent', bar), [{ transform: 'scale(.6)' }, { transform: 'scale(1.06)', offset: .7 }, { transform: 'none' }], { duration: 360 });
  const pick = $('#choose'); pick.hidden = !round.offer; pick.parentNode.classList.toggle('picking', !!round.offer);
  if (set(pick, round.offer ? round.offer.map(k => `<button class="${Fight.tricks.includes(k) ? 'trick' : 'help'}" data-act="power" data-power="${k}">${Art.power(k)}<b>${T(Fight.names[k])}</b><span>${T(Fight.does[k])}</span><i>${T(Fight.tricks.includes(k) ? 'Attack' : 'Help')}</i></button>`).join('') : '') && round.offer) { roomFor(pick); Fx.anim(pick, [{ transform: 'scale(.7)' }, { transform: 'scale(1.04)', offset: .7 }, { transform: 'none' }], { duration: 320 }); }
  const svg = $('.board'), old = $('.mal:not(.gone)', svg), at = i => [i % round.size, Math.floor(i / round.size)], NS = 'http://www.w3.org/2000/svg';
  if (m && !old && m.kind !== 'spin') {
    const g = document.createElementNS(NS, 'g'), s = round.size; g.setAttribute('class', `mal m-${m.kind} ${news ? 'new' : ''}`);
    g.innerHTML = m.kind === 'cat' ? Art.cat(m.cat, 'happy').replace('<svg class="cat"', `<svg class="cat" x="${s * .19}" y="${s * .22}" width="${s * .62}" height="${s * .724}"`) : m.cells.map((c, i) => { const [x, y] = at(c); return `<g class="one" style="--i:${i};transform-origin:${x + .5}px ${y + .5}px">${m.kind === 'knots' ? `<rect x="${x + .06}" y="${y + .05}" width=".88" height=".88" rx=".24" fill="#4a2c35" opacity=".28"/>${Art.onCell('bow', x, y, .0104)}` : Art.onCell('fog', x, y, .0138)}</g>`; }).join('');
    svg.append(g);
  }
  const tip = round.tip && String(round.tip.cell), ring = $('.tipring', svg);
  if ((ring?.dataset.c || null) !== (tip || null)) { ring?.remove(); if (tip) { const [x, y] = at(+tip), r = document.createElementNS(NS, 'rect'); Object.entries({ class: 'ring tipring', x: x + .07, y: y + .06, width: .86, height: .86, rx: .24, 'data-c': tip }).forEach(([k, v]) => r.setAttribute(k, v)); svg.append(r); } }
  svg.classList.toggle('goldnext', !!round.golden);
}
// Safari on iPhone ignores touch-action on a drawing (WebKit bug 200610) and scrolled the page under the finger, so the box around the board refuses too, and so do the touches themselves.
const hold = (el, ...types) => types.forEach(t => el.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }));
// On a phone held upright the round fits the screen exactly: the board gives up what is missing.
function fitRound() {
  const f = $('.play .field-of-play'), pick = $('#choose'); if (view !== 'round' || !f) return; f.style.maxWidth = '';
  if (innerWidth > 760 || innerWidth > innerHeight || document.body.classList.contains('tvbox')) return;
  for (let k = 0; k < 2; k++) { const over = document.documentElement.scrollHeight - innerHeight; if (over > 0) f.style.maxWidth = Math.max(230, f.offsetWidth - over) + 'px'; }
  if (pick && !pick.hidden) roomFor(pick);
}
addEventListener('resize', fitRound);
function bindBoard() {
  const svg = $('.board');
  hold(svg, 'touchstart', 'touchmove'); hold($('.play .field-of-play'), 'touchmove');
  let last = null;
  const place = (x, y) => { const b = svg.getBoundingClientRect(), unit = b.width / (round.size + .36); return [(x - b.left) / unit - .18, (y - b.top) / unit - .18]; };
  const at = (x, y) => {
    const [cx, cy] = place(x, y), col = Math.floor(cx), row = Math.floor(cy);
    if (col < 0 || row < 0 || col >= round.size || row >= round.size) return -1;
    return Math.hypot(cx - col - .5, cy - row - .47) < .43 ? row * round.size + col : -1;
  };
  const touches = i => Core.neighbours(round.size)[round.sel.at(-1)].includes(i);
  svg.onpointerdown = e => {
    if (last || swinging() < .6) return; // the letters are still on their way
    if (round.mal?.kind === 'cat') { e.preventDefault(); return tickle(e); }
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch {}
    last = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const i = at(e.clientX, e.clientY);
    round.moved = false; round.tap = false;
    if (tied(i)) { Sound.play('again'); Fx.shake($('.mal')); return select([]); }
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
    trace(svg, round.sel, round.size, far > .2 && [lx + (tx - lx) * k, ly + (ty - ly) * k]);
  };
  const up = e => {
    if (!last || last.id !== e.pointerId) return;
    last = null;
    if (e.type === 'pointercancel') return select([]);
    trace(svg, round.sel, round.size);
    if (round.sel.length && (round.moved || round.tap)) submit(spell(round.sel), round.sel);
  };
  svg.onpointerup = up; svg.onpointercancel = up;
}
let typed = '';
addEventListener('keydown', e => {
  if (view !== 'round' || e.ctrlKey || e.metaKey || e.altKey) return;
  const letter = e.key.length === 1 ? Core.plain(e.key.toLowerCase()) : '';
  if (/^[a-z]+$/.test(letter)) typed = (round.sel.length ? '' : typed) + letter;
  else if (e.key === 'Backspace') typed = typed.slice(0, -1);
  else if (e.key === 'Escape') typed = '';
  else if (e.key === 'Enter' && typed) { e.preventDefault(); const w = typed; typed = ''; return submit(w, Core.pathFor(loose(), round.size, w)); }
  else return;
  round.sel = [];
  trace($('.board'), typed ? Core.pathFor(loose(), round.size, typed) || [] : [], round.size);
  Sound.play('letter', Math.max(0, typed.length - 1));
  say(typed.toUpperCase(), 'live');
});
function tickRound() {
  if (!round || view !== 'round' || !$('#timer')) return;
  const ms = Math.max(0, round.endAt - Date.now()), left = Math.ceil(ms / 1000), c = $('#clock');
  if (c.textContent !== clockText(left)) { c.textContent = clockText(left); $('#timer').style.setProperty('--left', Math.min(1, ms / 1000 / round.secs).toFixed(3)); // the ball turns a notch each second
    if (left && left <= 10) { Sound.play('tick', left); Fx.anim($('#timer'), [{ transform: 'scale(1.14)' }, { transform: 'none' }]); } }
  $('#timer').classList.toggle('late', left <= 10); document.body.classList.toggle('hurry', left <= 10 && left > 0);
  Sound.heat(left <= 10 ? 2 : left <= round.secs / 2 ? 1 : 0); Sound.rush(ms / 1000);
  if (round.special === 'fight') fightTick();
  if (view === 'round') cast.alone($('.buddy .cat'), left, round.lastAt || round.endAt - round.secs * 1000);
  if (!left) endRound();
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
  const svg = $('.board'), W = w.toUpperCase(), [x, y] = Fx.mid(svg);
  lateUntil = Date.now() + LATE;
  svg.onpointerdown = svg.onpointermove = svg.onpointerup = svg.onpointercancel = null; $('.play').inert = true;
  svg.classList.add('late'); $('#timer').classList.add('late'); $('#clock').textContent = mmss(0);
  say(T('{0}: too late!', W), 'dupe late'); mood($('.buddy .cat'), 'shock', LATE); navigator.vibrate?.([70, 50, 140]);
  hush(); Fx.float(x, y, `<b>${esc(W)}</b>${T('Too late!')}`, 'dupe late'); Fx.shake(svg);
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
