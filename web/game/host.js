// The big screen leads the party: its phases, scores and messages.
/* ---------- Party: host screen ---------- */
async function host(saved, placed) {
  leaveParty();
  view = 'host'; goTo(place); scene('day', 'lobby'); wait(T('Opening a party…'));
  const h = saved?.h || { phase: 'lobby', round: 0, rounds: 3, secs: 90, size: 4, strike: false, extra: true, teams: false, coop: false, sides: {}, lang, letters: [], res: {}, seats: [], names: {}, cats: {}, totals: {}, t0: Date.now(), ...Local.get('partyOpts', {}) };
  if (saved && h.phase !== 'lobby' && h.phase !== 'final') { if (!['results', 'reveal', 'tally'].includes(h.phase)) h.round--; h.phase = h.round ? 'results' : 'lobby'; }
  h.lang = h.phase === 'lobby' ? lang : langOf(h); h.boast = null;
  try { await need(h.lang); } catch { return noWords(); }
  if (!placed) await window.Remote?.place(saved ? 'resume' : 'host');
  if (view !== 'host') return;
  await Net.refresh();
  if (Net.offline()) { view = 'lost'; app.innerHTML = `<div class="stack center"><h1>${T('The TV isn’t on a network')}</h1><p>${T('Connect the TV to your Wi-Fi in its settings, then try again.')}</p><button class="btn hot" data-act="host">${T('Try again')}</button></div>`; return; }
  if (!await connect({ code: saved?.code || newCode(), h, playing: !!saved?.playing, words: {}, peers: [], ref: saved?.ref || Fight.fresh() })) return;
  touched = Date.now(); stayAwake();
  if (party.playing) publishMine();
  sendHost(); hostRoom();
}
// beat: only the clock moved since the last time, so the copy for a restart need not be written again.
function sendHost(beat) {
  const { h } = party;
  if (h.phase === 'count' || h.phase === 'play') h.rem = Math.max(h.phase === 'play' ? -60000 : 0, h.until - Date.now()); // below zero, only those who won extra time are still playing
  const { until, names, totals, log, cats = {}, base, past, awards, looks = {}, told, got, best, maps, facts, ...rest } = h; // log stays here: it is long, and it is a secret
  h.crowns = rest.crowns = h.seats.map(crownsOf);
  rest.at = Net.off !== null && (h.phase === 'count' || h.phase === 'play') ? Math.round(until + Net.off) : 0; // the same end by the home server's clock
  party.room?.set({ h: { ...rest, v: VERSION, big: !party.playing, letters: h.letters.join(','), cats: h.seats.map(p => cats[p] ?? 0), sides: h.seats.map(p => sideOf(h, p)), more: h.seats.map(p => h.more?.[p] || 0), best: h.seats.map(p => (h.best || []).includes(idOf(h, p)) ? 1 : 0), res: h.seats.map(p => [p, h.res[p]?.score || 0, totalOf(h, p), wordsOf(h, p), h.wore?.[p] || 0]), dup: `${(h.dup || []).join(',')},`.slice(0, party.playing ? 1100 : 2300).replace(/,[^,]*$/, '') } });
  if (!beat) Local.set('host', { saved: Date.now(), code: party.code, playing: party.playing, h, ref: party.ref });
}
// The version of the game this page runs. Only pages from the home server know it.
const VERSION = window.TANGLE_SERVER?.v || '';
const players = () => {
  const out = new Map();
  for (const x of party.peers || []) { const p = x.data?.p; if (p && typeof p.pid === 'string' && /^[a-z0-9]{1,12}$/.test(p.pid)) out.set(p.pid, p); }
  return out;
};
function hostRoom() {
  const { h } = party, here = players();
  let changed = false;
  h.cats ||= {};
  for (const [pid, p] of here) {
    if (!h.seats.includes(pid) && h.seats.length < 8) { h.seats.push(pid); h.totals[pid] = 0; { const n = h.seats.filter(x => x !== pid).reduce((s, x) => s + sideOf(h, x), 0); (h.sides ||= {})[pid] = n * 2 < h.seats.length - 1 ? 1 : 0; } changed = true; setTimeout(() => { if (!party?.h) return; Sound.play('join', party.h.cats[pid]); const seat = app.querySelector(`[data-pid="${pid}"]`); if (seat) { Fx.at(seat, 24); const all = [...app.querySelectorAll('.seat[data-pid]')]; all.forEach((s, i) => setTimeout(() => mood($('.cat', s), s === seat ? 'love' : 'happy', 1400), Math.abs(i - all.indexOf(seat)) * 90)); if (!party.playing) { const [x, y] = Fx.mid($('.cat', seat)); Fx.float(x, y - 50, T('Hi, {0}!', esc(party.h.names[pid])), 'streak'); } } }, 60); }
    if (h.seats.includes(pid)) { h.names[pid] = clean(p.name) || T('Player'); { const want = Math.round(num(p.cat, 0, Art.cats.length - 1, 0)), taken = h.seats.filter(x => x !== pid).map(x => h.cats[x]); const c = Art.free(want, taken); if (h.cats[pid] === undefined || (h.phase === 'lobby' && h.cats[pid] !== c)) { h.cats[pid] = c; changed = true; } } { const look = lookOf(p.look); if (JSON.stringify(h.looks?.[pid]) !== JSON.stringify(look)) { (h.looks ||= {})[pid] = look; party.painted = h.phase === 'lobby' ? '' : party.painted; if (look.some(Boolean)) setTimeout(() => cast.admire(pid), 700); } } if (h.phase === 'lobby' && (p.tm === 0 || p.tm === 1) && p.tm !== sideOf(h, pid)) { h.sides[pid] = p.tm; changed = true; } reacted(pid, p.rx); bragged(pid, p.bg); }
    if (p.r === h.round && typeof p.words === 'string') {
      (party.au ||= {})[pid] = String(p.au || '').slice(0, 600).split(',').filter(Boolean);
      if (h.special === 'fight' && h.phase === 'play' && Date.now() < h.until && Array.isArray(p.pw)) for (const k of Fight.take(party.ref, pid, p.pw.slice(0, 40))) changed = helped(pid, k) || changed;
      const before = (party.words[pid] || []).length, list = party.words[pid] = p.words.slice(0, 2000).split(',').filter(Boolean);
      if (h.phase === 'play' && before && list.length > before || h.phase === 'play' && !before && list.length === 1) pounced(pid, list.at(-1));
    }
  }
  if (h.phase === 'lobby') { const n = h.seats.length; h.seats = h.seats.filter(p => here.has(p)); changed ||= n !== h.seats.length; }
  if (h.coop && h.phase === 'play') together();
  if (h.special === 'fight' && h.phase === 'play') changed = tricksLand(here) || changed;
  if (changed) sendHost();
  const ask = `${h.phase}:${h.round}:${h.t0}`;
  if (['lobby', 'results', 'final'].includes(h.phase) && h.seats.some(p => here.get(p)?.go === ask)) return hostNext();
  if (h.phase === 'collect' && h.seats.every(p => !here.has(p) || (here.get(p).r === h.round && here.get(p).done))) return hostScore();
  hostPaint();
}
function hostNext() {
  document.querySelectorAll('.flying').forEach(f => f.remove()); cast.stop();
  const { h } = party;
  if (h.phase === 'lobby' && !h.seats.length) return;
  party.tune = false;
  Brag.clear();
  if (h.coop && h.phase === 'results' && !h.lives) {
    h.phase = 'final'; const done = h.level - 1; h.reached = { level: done, record: done > (Coop.best()?.level || 0) };
    Store.add({ id: `coop-${party.code}-${h.t0}`, kind: 'coop', level: done, lang: h.lang, words: new Set((h.log || []).map(x => x[3] + x[0])).size, players: h.seats.map(p => h.names[p]) });
  } else if (h.phase === 'tally') {
    h.phase = 'results'; endShow();
  } else if (h.phase === 'results' && !h.coop && h.round >= h.rounds) {
    h.phase = 'reveal'; endShow();
  } else if (h.phase === 'reveal') {
    h.phase = 'final'; endShow();
    h.wore = Object.fromEntries(h.seats.map(p => [p, crownsOf(p)]));
    saveTable('table', rows(), `party-${party.code}-${h.t0}`);
  } else if (h.phase === 'final') {
    if (h.base) Object.assign(h, h.base);
    Object.assign(h, { phase: 'lobby', round: 0, t0: Date.now(), res: {}, log: [], wore: null, lang, base: null, past: [], special: '', gold: -1, awards: [], duel: false, totals: {}, got: {}, told: [], best: [] });
  } else {
    Core.use(h.lang); if (h.phase === 'lobby') { h.duel = !h.coop && bothSides(h); if (h.coop) Object.assign(h, { level: 1, lives: Coop.LIVES, passed: null, reached: null }); } else if (h.coop && h.passed) h.level++;
    newRound(h);
    party.words = {}; party.au = {}; party.ref = Fight.fresh(); party.under = {};
  }
  sendHost(); party.painted = ''; hostPaint();
}
function hostScore() {
  Core.use(party.h.lang);
  if (party.h.coop) return coopScore();
  const { h } = party, ids = duel(h) ? ['t0', 't1'] : h.seats, list = p => party.words[p] || [];
  const t = Core.tally(duel(h) ? [0, 1].map(k => h.seats.filter(p => sideOf(h, p) === k).flatMap(list)) : h.seats.map(list), h.letters, h.size, h.strike, w => Core.boosted(h, w));
  const mine = p => [...new Set(list(p))].filter(w => t.value[w] !== undefined);
  const au = golden(id => duel(h) ? h.seats.filter(p => 't' + sideOf(h, p) === id) : [id]); t.players.forEach((x, i) => { x.score += x.words.reduce((s, w) => s + (au(ids[i], w) && t.value[w] ? Core.points(w) : 0), 0); });
  h.seats.forEach((p, i) => { h.res[p] = { score: t.players[duel(h) ? sideOf(h, p) : i].score, n: mine(p).length }; });
  ids.forEach((id, i) => { h.totals[id] = (h.totals[id] || 0) + t.players[i].score; });
  h.awards = cast.awards(h.seats.map(p => ({ pid: p, words: mine(p) })), h.secs, h.rounds < 2);
  h.dup = t.shared;
  (h.log ||= []).push(...logOf(t, ids, h.round, au));
  party.valid = t.players.map(p => p.words);
  h.phase = 'results'; h.best = [];
  if (h.rounds > 1 && ids.length > 1) { // each round is counted at once, and its winner gets a sceptre. In a party of one round that would give the winner away
    const most = Math.max(...t.players.map(p => p.score)); h.phase = 'tally'; endShow(); (h.told ||= []).push(h.round); h.best = most ? ids.filter((_, i) => t.players[i].score === most) : [];
    h.best.forEach(id => { (h.got ||= {})[id] = (h.got[id] || 0) + 1; });
  }
  sendHost(); hostPaint();
}
// Everyone together: the words of the whole table, each counted once, against the goal of the level.
function together() {
  const { h } = party; if (party.memoOf !== h.round) { party.memoOf = h.round; party.memo = {}; party.first = new Map(); }
  const gold = goldNow(); Core.use(h.lang); h.have = Coop.count(Object.values(party.words), h, party.memo, gold); h.share = Coop.split(h.seats, party.words, party.first, w => Coop.worth(w, h, party.memo, gold));
  if (h.have < h.goal) return;
  // The goal is reached: the level ends here, and a quick table wins a ball of wool back.
  h.spare = Math.max(0, h.until - Date.now()) / 1000 / h.secs; h.phase = 'collect'; h.until = Date.now() + 2500;
  sendHost(); document.body.classList.remove('hurry'); cast.stop(); if (!party.playing) Sound.play('over');
}
function coopScore() {
  const { h } = party, list = p => party.words[p] || []; Core.use(h.lang);
  const t = Core.tally([h.seats.flatMap(list)], h.letters, h.size, false, w => Core.boosted(h, w)), mine = p => [...new Set(list(p))].filter(w => t.value[w] !== undefined);
  goldNow().forEach(w => { if (t.value[w]) t.value[w] += Core.points(w); }); h.have = t.players[0].words.reduce((s, w) => s + t.value[w], 0); h.passed = h.have >= h.goal;
  h.back = h.passed && h.spare > .4 && h.lives < Coop.LIVES; h.lives += h.back ? 1 : h.passed ? 0 : -1;
  h.seats.forEach(p => { const m = mine(p), score = m.reduce((s, w) => s + t.value[w], 0); h.res[p] = { score, n: m.length }; h.totals[p] = (h.totals[p] || 0) + score; });
  if (party.memoOf !== h.round || !party.first) party.first = new Map();
  const value = w => t.value[w] || 0, gold = goldNow(); h.share = Coop.split(h.seats, party.words, party.first, value); h.facts = Coop.facts(h.seats, party.first, value, h.goal, w => gold.includes(w) || h.special === 'gold' && Core.boosted(h, w));
  (h.log ||= []).push(...logOf({ value: t.value, players: h.seats.map(p => ({ words: mine(p) })) }, h.seats, h.round));
  party.valid = [t.players[0].words]; h.phase = 'results'; sendHost(); hostPaint();
}
const coopResults = h => `<h1 class="slam">${h.passed ? T('Level {0} done!', h.level) : h.passed === null ? T('Let’s carry on') : `${roundLine(h)}${lang === 'fr' ? ' ' : ''}: ${h.lives ? T('so close!') : T('no wool left')}`}</h1><div class="colevel">${Coop.balls(h.lives)}${Coop.tally(h.have || 0, h.goal || 1)}</div>${coopScarf(h, 'wide')}${coopParts(h)}${h.passed && !h.back || h.passed === null ? '' : `<p>${h.back ? T('So quick! You win a ball of wool back.') : h.lives ? T('One ball of wool less. Try this level again.') : T('That was a good run!')}</p>`}`;
// What each player brought, always in the order of the seats.
const shareOf = h => (Array.isArray(h.share) ? h.share : []).slice(0, 8).map(x => [num(x?.[0], 0, 1e5, 0), num(x?.[1], 0, 2000, 0)]);
const ptsOf = n => n > 1 || n < 1 && lang !== 'fr' ? 'pts' : 'pt';
const coopScarf = (h, way) => { const s = shareOf(h); return Coop.scarf(h.seats.map((p, i) => ({ c: Art.at(h.cats[p]).scarf, p: s[i]?.[0] || 0, head: Art.head(h.cats[p], 'happy', h.looks?.[p]) })), h.goal || 1, way); };
const coopFacts = { goal: 'The word that makes {0}', long: 'Longest word', first: 'First word', gold: 'Golden word', last: 'Last word', most: 'Most words', find: 'Lovely find', sewn: 'Nicely sewn', eye: 'Sharp eye', paw: 'A helping paw' };
const coopParts = h => { const s = shareOf(h), n = h.seats.length; return `<ul class="coparts ${n > 4 ? 'many' : ''}" style="--n:${n > 4 ? Math.ceil(n / 2) : n}">${h.seats.map((p, i) => { const [pts, w] = s[i] || [0, 0], [k, word] = h.facts?.[i] || []; return `<li style="--c:${Art.at(h.cats[p]).scarf};--i:${i}"><b>${esc(h.names[p])}</b><div><span><strong>${pts}</strong> ${ptsOf(pts)}</span><span>${plural(w, 'word')}</span></div>${n < 5 && Object.hasOwn(coopFacts, k) ? `<p>${T(coopFacts[k], h.goal)}${word ? `<em>${esc(Core.show(word).toUpperCase())}</em>` : ''}</p>` : ''}</li>`; }).join('')}</ul>`; };
const coopFinal = h => `<h1 class="slam">${h.reached?.level ? T('{0} done together!', plural(h.reached.level, 'level')) : T('Next time you’ll make it!')}</h1>${h.reached?.record ? `<p class="crownline"><b>${T('A new record for the house!')}</b></p>` : Coop.best() ? `<p>${T('The house record is {0}.', plural(Coop.best().level, 'level'))}</p>` : ''}<div class="crowd allin">${h.seats.map(p => `<div data-pid="${p}">${Art.cat(h.cats[p], 'love', crownsOf(p), h.looks?.[p])}<b>${esc(h.names[p])}</b><br>${plural(wordsOf(h, p), 'word')}</div>`).join('')}</div>`;
function hostTick() {
  const { h } = party, now = Date.now();
  if (h.phase === 'count' && now >= h.until) { h.phase = 'play'; h.until = (now - h.until < 1000 ? h.until : now) + h.secs * 1000; /* the phones started at that very instant, by themselves */ sendHost(); if (Net.tv) setTimeout(() => gauge('play'), 3000); if (!party.playing) Sound.play('go'); }
  else if (h.phase === 'play' && now >= h.until + overtime(h)) { h.phase = 'collect'; h.until = now + 4000; sendHost(); if (!party.playing) Sound.play('over'); document.body.classList.remove('hurry'); cast.stop(); return hostRoom(); }
  else if (h.phase === 'collect' && now >= h.until) return hostScore();
  else if ((h.phase === 'play' || h.phase === 'count') && now - (party.sent || 0) > 1000) { party.sent = now; sendHost(true); }
  hostPaint();
}
const countWords = (log, pid) => (log || []).reduce((n, x) => n + x[1].includes(pid), 0);
const rows = () => { const { h } = party; return h.seats.map(p => ({ pid: p, name: h.names[p] || T('Player'), total: totalOf(h, p), score: h.res[p]?.score || 0, got: h.got?.[p] || 0, n: wordsOf(h, p), cat: h.cats?.[p] ?? 0, look: h.looks?.[p], wore: h.wore?.[p] ?? crownsOf(p) })); };
// In a team game the reveal and the end show two teams in place of the players.
const teamRows = () => { const { h } = party; return teams.map((t, k) => { const who = rows().filter(r => sideOf(h, r.pid) === k); return { pid: 't' + k, name: T(t.name), color: t.color, cat: who[0]?.cat ?? 0, cats: who.map(r => [r.cat, r.wore, r.look]), who, total: h.totals['t' + k] || 0, got: h.got?.['t' + k] || 0, n: countWords(h.log, 't' + k) }; }); };
function teamFinal() {
  const [a, b] = teamRows(), top = Math.max(a.total, b.total), tie = a.total === b.total;
  return `${banner1(!top ? T('Nobody scored') : tie ? T('The two teams tie') : T('{0} wins', a.total === top ? a.name : b.name))}<div class="podium duo">${[a, b].map(t => { const first = t.total === top && top; return `<div class="step s${first ? 1 : 2} sidebox ${first ? 'won' : ''}" style="--c:${t.color}"><div class="pack">${t.who.map(r => `<div data-pid="${r.pid}">${Art.cat(r.cat, first ? 'love' : 'idle', first ? Math.max(1, winsOf(r)) : 0, r.look)}<b>${esc(r.name)}</b></div>`).join('')}</div><div class="block"><span class="medal">${first ? 1 : 2}</span><i class="turn"><i></i></i><div class="plate"><span class="sum" aria-label="${plural(t.total, 'point')}">${t.total}</span><b style="--l:${t.name.length}">${t.name}</b><span class="wordn">${plural(t.n, 'word')}</span>${sceptres(t.got)}</div></div></div>`; }).join('')}</div>`;
}
const goWord = h => !h.lives ? T('See how far you got') : h.passed ? T('Next level') : T('Try again');
function qr(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
// A player found a word: their cat jumps on the big screen. The word itself stays secret.
// Golden words. A player can't have more of them than they used golden powers.
const goldOf = p => (party.au?.[p] || []).slice(0, party.ref?.golden[p] || 0).filter(w => (party.words[p] || []).includes(w));
const golden = who => (id, w) => who(id).some(p => goldOf(p).includes(w));
const goldNow = () => [...new Set(party.h.seats.flatMap(goldOf))];
// Extra time that somebody won: the round ends for everyone else, and they play on for a few seconds.
const overtime = h => Math.max(0, ...Object.values(h.more || {})) * 1000;
