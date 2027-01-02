// The count of a party word by word, the final climb and the crowning.
/* ---------- The table of a party ---------- */
function saveTable(kind, rows, id) {
  if (rows.length < 2) return;
  Store.add({ id, kind, players: rows.map(r => ({ name: r.name, ...(r.pid ? { pid: r.pid } : {}), total: r.total, place: Core.place(rows.map(x => x.total), r.total) })) });
}
// Fireworks of wool, more and bigger with every letter. They start at x, y and open behind everything else.
const wools = { 4: '#4fc78f', 5: '#43b4ea', 6: '#a17cf2' };
// fly: what sends one up, the page's own way or a drawn screen's.
function fireworks(n, x, y, ease = 1, loud = ease, aside = false, fly = Fx.rocket) {
  const N = Math.round([0, 0, 0, 0, 1, 2, 4, 6][n] * ease) || (n > 7 ? Math.round(9 * ease) : 0), W = innerWidth, H = innerHeight, unit = Math.min(W * .3, H * .22) * (n > 7 ? 1 : .55 + (n - 4) * .13);
  // One on each side in turn, the first ones near whoever found the word.
  const spots = [[.14, .24], [.86, .2], [.3, .1], [.7, .1], [.93, .42], [.07, .48], [.5, .07], [.68, .4], [.36, .4]], first = aside && n < 6 ? (x < W / 2 ? [[.29, .2], [.71, .14]] : [[.71, .2], [.29, .14]]) : n < 6 ? [[Math.max(.12, Math.min(.88, x / W - .1)), .22], [Math.max(.12, Math.min(.88, x / W + .14)), .14]] : spots;
  if (loud && !Fx.still.matches) Sound.play('fire', n, loud);
  for (let i = 0; i < N; i++) { const [a, b] = (first[i] || spots[i]), c = wools[n] || Art.wools[(i * 2) % Art.wools.length]; fly(x, y, W * a, H * b, unit * (i % 3 === 2 ? .7 : 1), c, wools[n] ? (i % 2 ? '#fff6c4' : '#ffd84d') : Art.wools[(i * 2 + 3) % Art.wools.length], i * (n > 6 ? 90 : 130)); }
}

/* ---------- The big reveal ----------
   Words come up one at a time, and the steps of those who found them light up. There are three kinds:
   round: after each round its own points are counted, and its winner is given a sceptre.
   last: the end of the party. All the presents rise at one speed. They stop one after the other, from the lowest total up,
     until two are left. Then the drums roll, and who of those has won is only seen with the winner's name. A party of one
     round has its words told first, with the totals hidden.
   plain: for a player alone, everything is counted in the open.
   The show keeps its own state, so the screen can be redrawn in the middle (another language, a new name). */
const gain = (x, pid) => x[1].includes(pid) ? x[2] + (x[2] && x[4]?.includes(pid) ? Core.points(x[0]) : 0) : 0;
const times = (x, pid) => Math.round(gain(x, pid) / Core.points(x[0])); // 2 or 3 when it counts double or triple
// On the linen label of a phone's spool: a number, and a small picture that says what it counts.
const figOf = (n, what) => `<div role="img" aria-label="${plural(n, what)}"><b>${n}</b>${Art.icon(what === 'word' ? 'list' : 'star')}</div>`;
let show = null;
let toldAt = 0;
bg.addEventListener('changed', () => show?.again?.()); addEventListener('resize', () => show?.again?.());
// The count is drawn (count.js); its page stays under the drawing, unseen. When it ends, the drawing stays until the next screen is there, or until the curtain has closed on it.
function endShow() {
  document.body.classList.remove('counting'); if (!show) return; const s = show; clearTimeout(s.timer); clearInterval(s.notes); show = null;
  if (s.draw) queueMicrotask(() => { if ($('.hall', app)) { leaveStage(); front = s.draw; } else (drapes?.shut || Promise.resolve()).then(() => s.draw.close()); });
}
// Parts of the game that only some screens need, each fetched once.
const parts = {}, kept = {};
// A page fetches them all as soon as it is open, without running them: after an update of the server, it would otherwise get parts of the new
// version that don't fit those it already runs. That showed the bare page of a round on the TV (2027-01-02).
const keepParts = () => Promise.all((window.TANGLE_SERVER?.parts || []).map(async f => { for (let i = 0; i < 3 && !kept[f]; i++) try { const r = await fetch(f); if (!r.ok) throw Error(f); kept[f] = URL.createObjectURL(new Blob([await r.text(), '\n//# sourceURL=' + f], { type: 'text/javascript' })); } catch { await new Promise(ok => setTimeout(ok, 500)); } }));
if (document.readyState === 'complete') keepParts(); else addEventListener('load', keepParts);
const part = f => parts[f] ||= new Promise((ok, no) => { document.head.append(Object.assign(document.createElement('script'), { src: kept[f] || f, onload: ok, onerror() { this.remove(); delete parts[f]; no(Error(f)); } })); });
const drawing = (f = 'count.js') => part('knit.js').then(() => /count|podium/.test(f) && part('troupe.js')).then(() => part(f)); // troupe.js: the reactions
const warmUp = () => { drawing().then(() => Count.warm()).catch(() => {}); drawing('podium.js').then(() => Podium.warm()).catch(() => {}); };
// While a round is played, the big screen rehearses the count that comes after it (see count.js): the same players, and words made of this board's letters.
function rehearse(players, map, l, title, last) {
  const { letters } = map, n = letters.length, ids = players.map(p => p.pid), log = []; for (const long of [3, 4, 5, 6, 7]) for (let i = 0; i < n; i += long) log.push([Array.from({ length: long }, (_, j) => letters[(i + j) % n]).join(''), ids, long - 2, 1]);
  if (ids.length > 1) for (const id of ids) log.push([letters.slice(0, 3).join(''), [id], 1, 1]); // found by all, then by one alone, and nobody ahead
  const during = party, stage = table?.S, wanted = () => party === during && !show && !document.hidden && table?.S === stage; if (!stage) return;
  drawing().then(async () => { for (const kind of last ? ['round', 'last'] : ['round']) if (wanted()) { const took = await Count.rehearse(startShow(players.map(p => ({ ...p, total: 9 })), log, l, () => {}, { kind, apart: true, title: kind === 'last' ? () => T('The big reveal') : title, maps: { 1: map } }), wanted, stage); if (Net.tv && Store.saves) fetch(`health?fps=rehearsal-${kind}_took-${took}`).catch(() => {}); } }).catch(() => {});
}
// What a round adds to the reveal.
// Its last part names those for whom the word was golden: they get its plain points once more.
function logOf(t, ids, n, golden = () => false) {
  const by = new Map();
  t.players.forEach((p, i) => p.words.forEach(w => by.set(w, [...(by.get(w) || []), ids[i]])));
  return [...by].map(([w, who]) => { const au = who.filter(id => golden(id, w)); return [w, who, t.value[w], n, ...(au.length ? [au] : [])]; });
}
// players: [{ pid, name, cat, total, got }], got being the sceptres they have. done runs when the winner is to be shown.
function startShow(players, log, l, done, { kind = 'plain', title, maps, extra = [], apart = false } = {}) { // extra: the bonuses of the round, told after its words (Core.extras)
  const more = pid => extra.reduce((s, b) => s + (b.who.includes(pid) ? b.n : 0), 0); // apart: only gives back what a rehearsal needs (count.js)
  if (kind === 'round') players = players.map(p => ({ ...p, total: log.reduce((s, x) => s + gain(x, p.pid), more(p.pid)) })); // a round is counted from zero
  const list = Core.revealOrder(log), pace = Core.revealPace(list), secret = kind === 'last', sums = {}, counts = {}, top = Math.max(1, ...players.map(p => p.total)), some = list.length || 1, shared = list.filter(x => x[1].length > 1).length, both = shared && shared < list.length;
  players.forEach(p => { counts[p.pid] = 0; sums[p.pid] = p.total - log.reduce((s, x) => s + gain(x, p.pid), more(p.pid)); });
  const names = who => who.map(id => players.find(p => p.pid === id)?.name).filter(Boolean), stopped = {}; let lift = .3; // for the last round: who has stopped, and how high the others are
  const wide = () => innerWidth > 760 || innerWidth > innerHeight; // a wide screen has room for the thread on the floor, under the presents
  const height = pid => secret ? stopped[pid]?.h ?? lift : Math.max(0, sums[pid]) / top, tower = pid => app.querySelector(`.tower[data-pid="${pid}"]`), pts = x => Math.max(0, ...x[1].map(pid => gain(x, pid))); // what the word gave. In a secret round only the totals are hidden
  /* What is known from the start: the winners of the round, and who stops where in the climb. */
  const totals = players.map(p => p.total), most = Math.max(...totals), winners = kind === 'round' && most > 0 ? players.filter(p => p.total === most).map(p => p.pid) : [], order = [...players].sort((a, b) => a.total - b.total), goal = order.at(-2)?.total || order.at(-1).total || 1, up = v => .3 + .7 * v / goal;
  const levels = secret ? [...new Set(order.filter(p => p.total < goal).map(p => p.total))].map(v => { const out = players.filter(p => p.total === v), left = players.filter(p => p.total > v).length; return { v, out, place: Core.place(totals, v), say: () => T(out.length > 1 ? '{0} stop here. {1} still climbing!' : '{0} stops here. {1} still climbing!', out.map(p => p.name).join(T(' and ')), left) }; }) : [];

  /* ---------- A word, for the page and for the drawing ---------- */
  // The board the word comes from, with the thread on its way through the letters. Words of several rounds each have theirs.
  const rounds = [...new Set(list.map(x => x[3]))].filter(n => maps?.[n]), pathOf = x => { const m = maps?.[x[3]]; return m && (m.gold >= 0 && Core.pathFor(m.letters, m.size, x[0], m.gold) || Core.pathFor(m.letters, m.size, x[0])); };
  // Which letters of a word as it is written lie on the golden tile. A Qu tile gives two, and œ stands for two.
  const gilt = x => { const m = maps?.[x[3]], path = m?.gold >= 0 && x[2] ? pathOf(x) : null, k = path ? path.indexOf(m.gold) : -1; if (k < 0) return []; const from = path.slice(0, k).reduce((n, i) => n + m.letters[i].length, 0), to = from + m.letters[m.gold].length; let at = 0; return [...Core.show(x[0], l)].flatMap((c, i) => { const a = at; at += /[œæ]/i.test(c) ? 2 : 1; return a < to && at > from ? [i] : []; }); };
  // Under the word, only why it is worth more: who found it and for how much is told on the spools.
  const timed = x => Math.round(pts(x) / Core.points(x[0]));
  const why = x => { const n = timed(x), au = gilt(x).length, one = players.length > 1 && x[1].length === 1; if (n < 2) return null; const text = n === 2 && au ? T('Golden letter') : n === 3 && au && one ? T('Golden and unique word') : n === 2 && one ? T('Unique word') : ''; return { key: n + text, text, n, gold: n > 2 }; };
  const told = x => { const say = Core.show(x[0], l), letters = [...say.toUpperCase()]; return { x, count: x[0].length, letters, say, gilt: gilt(x), cls: x[2] ? tone(letters.length) : 'lost', tone: x[2] ? tone(x[0]) : 'dead', got: why(x), pts: pts(x), path: pathOf(x), round: x[3], who: x[1] }; };
  let words = list.map(told);
  const bub = (w, pid) => { const by = times(w.x, pid), only = players.length > 1 && w.who.length === 1, worth = w.x[2]; return { text: '+' + gain(w.x, pid), none: !worth, by: by > 1 && by !== timed(w.x) ? { n: by, au: by > (only ? 2 : 1) } : null, love: only && worth >= 6 }; };

  /* ---------- The page: what a screen reader tells, and the real button. All one sees is the drawing ---------- */
  // at: tell (the words one by one), award (a sceptre), climb, hush (the breath before the name)
  const begun = performance.now(), s = { i: 0, b: 0, timer: 0, at: 'tell', draw: null, failed: 0, winners }; if (!apart) { Fx.clear(); show = s; document.body.classList.add('counting'); } // the room holds still, so that the count runs smoothly
  const charted = at => at === 'tell' && rounds.length, tally = () => plural(s.i, 'word'); // the words told so far, never how many are still to come
  const kick = at => at === 'hush' ? T('And the winner is…') : at === 'climb' ? T('The final climb') : title?.() || T('The big reveal');
  const sum = pid => secret ? stopped[pid]?.total ?? '?' : sums[pid], under = pid => secret ? stopped[pid] ? T('Place {0}', stopped[pid].place) : '' : plural(counts[pid], 'word');
  // Who won the round, in big, and the ribbon under it.
  const spoils = first => { const win = players.filter(p => first.includes(p.pid)), more = win.length === 1 && win[0].got; return win.length ? { title: win.length > 1 ? win.length > 3 ? T('{0} winners this round', win.length) : T('{0} share the round', win.map(p => p.name).join(T(' and '))) : T('{0} wins the round', win[0].name), ribbon: win.length > 1 ? T('A sceptre each!') : more ? T('Sceptre number {0} for {1}!', more + 1, win[0].name) : T('A sceptre for {0}!', win[0].name) } : { title: T('Nobody scored') }; };
  const label = at => kind === 'round' && at === 'award' ? T('Go on') : T('Skip');
  const page = at => { const w = at === 'award' ? spoils(winners) : null;
    return `<div class="reveal ${at === 'hush' ? 'hush' : ''} ${at === 'award' ? 'awarded' : ''}"><h1 class="kick">${esc(w ? w.title : kick(at))}</h1><p class="said" aria-live="polite">${w?.ribbon ? esc(w.ribbon) : ''}</p>${charted(at) ? `<p class="told-n">${tally()}</p>` : ''}<ul class="towers">${players.map(p => `<li class="tower" data-pid="${p.pid}"><b>${esc(p.name)}</b> <span class="sum">${sum(p.pid)}</span> <span class="count-w">${under(p.pid)}</span></li>`).join('')}</ul>
    <button data-act="skip" aria-label="${kind === 'round' ? at === 'award' ? T('Go on') : T('Skip to the sceptre') : T('Skip to the winner')}">${label(at)}</button></div>`; };
  const fill = pid => { const t = tower(pid); if (!t) return; $('.sum', t).textContent = sum(pid); $('.count-w', t).textContent = under(pid); }, speak = text => { const e = $('.reveal .said'); if (e) e.textContent = text; };

  /* ---------- The drawing ---------- */
  const later = (ms, f) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (show === s) f(); }, ms); }, soon = (ms, f) => { const i = s.i, at = s.at; setTimeout(() => { if (show === s && s.i === i && s.at === at) f(); }, ms); };
  const gifts = extra.map(b => { const by = (b.by || []).map(p => party?.h?.names?.[p]).filter(Boolean).join(T(' and ')); return { ...b, title: T(b.kind === 'long' ? 'Longest word' : 'Most words'), text: [b.kind === 'most' ? plural(b.size, 'word') : b.words?.length === 1 ? Core.show(b.words[0], l).toUpperCase() : T('{0} letters', b.size), by, T('+{0} points', b.n)].filter(Boolean).join(' · ') }; });
  const model = () => ({ players, words, gifts, rounds: rounds.map(n => ({ n, ...maps[n] })), stops: kind === 'round' ? ['tell', 'award'] : secret ? ['tell', 'climb', 'hush'] : ['tell', 'hush'], winners, secret, both, cut: shared / some, wide: wide(), bub, label, spoils, title: kick, now: () => s.at, says: levels.map(v => v.say()), ranks: [...new Set(levels.map(v => T('Place {0}', v.place).replace('Place ', '')))], small: plural(1, 'word') + plural(2, 'word') + levels.map(v => T('Place {0}', v.place)).join(''), colour: p => p.color || Art.at(p.cat).scarf, skin: p => p.look?.[3] || 0 });
  if (apart) { const n = players.length, places = Array.from({ length: n }, (_, i) => T('Place {0}', i + 1)); return { ...model(), says: kind === 'last' && n < 6 ? players.flatMap(p => Array.from({ length: Math.max(0, n - 2) }, (_, i) => T('{0} stops here. {1} still climbing!', p.name, i + 2))) : [], ranks: places.slice(2).map(t => t.replace('Place ', '')), small: plural(1, 'word') + plural(2, 'word') + places.join('') }; }
  const mark = () => JSON.stringify([lang, innerWidth, innerHeight, document.body.dataset.scene, placeNow, Art.skinned(), players.map(p => p.name)]); let drawnAs = '', turn = 0;
  // Puts the drawing where the story is: at its start, or when it had to be made again (another light or language, a turned phone).
  const sync = d => { d.turn(s.at, 0); for (const p of players) { d.sum(p.pid, sum(p.pid)); d.under(p.pid, under(p.pid)); d.high(p.pid, height(p.pid), 0); } if (s.at === 'tell') { d.list(words.slice(0, Math.max(0, s.i - 1)).reverse()); d.told(s.i); d.goto(s.i / some, s.i > shared); } else if (s.at === 'award') d.award(); else for (const p of players) if (stopped[p.pid]) d.stop(p.pid, stopped[p.pid].total, under(p.pid), T('Place {0}', stopped[p.pid].place).replace('Place ', ''), stopped[p.pid].h); };
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  async function redraw() {
    const mine = ++turn, as = drawnAs = mark(), still = () => show === s && mine === turn; if (s.draw) words = list.map(told); let d = null;
    try { await drawing(); d = still() ? await Count.open(model(), { still, from: takeStage, lost: () => { if (still() && mine < 6) redraw(); } }) : null; } catch (e) { console.warn('count', e); if (still() && ++s.failed < 4) { await wait(400); return still() ? redraw() : undefined; } }
    if (!still()) return d?.close(); await (drapes?.shut || 0); if (!still()) return d?.close(); const old = s.draw; s.draw = d; if (d) { sync(d); d.show(); } old?.close(); leaveStage();
  }
  s.again = () => { clearTimeout(s.look); s.look = setTimeout(() => { if (show === s && s.draw && mark() !== drawnAs) app.querySelector('.reveal') && redraw(); }, 200); };
  s.html = () => { queueMicrotask(() => { if (show !== s) return; if (!turn) { redraw().then(() => { if (show === s) { s.up(); const was = s.draw?.S.painted(), took = Math.round(performance.now() - begun); gauge('count', () => `open-${took}_${s.draw ? `${s.draw.clock}_${Knit.chosen()}_` : ''}late-${s.draw ? s.draw.S.painted() - was : 'failed'}`); if (!s.draw) return done(); /* it can't be drawn here: straight to what comes after */ if (s.at === 'tell') later(1500, step); /* unless it was skipped while it got ready */ } }); } else { s.draw?.button(); s.again(); } }); return page(s.at); };
  s.ready = new Promise(ok => { s.up = ok; }); // the screen before stays until then
  const change = at => { s.at = at; const el = $('.reveal'); if (el) el.outerHTML = page(at); s.draw?.turn(at, at === 'award' ? 300 : 600); };

  /* ---------- The story ---------- */
  function step() {
    const w = words[s.i], last = list.length - s.i; if (!w) return later(900, give);
    const x = w.x, [text, who, worth] = x, only = players.length > 1 && who.length === 1, sec = pace[s.i], d = s.draw;
    d?.list(words.slice(0, s.i).reverse(), sec > .2); s.i++;
    who.forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); const n = $('.told-n'); if (n) n.textContent = tally();
    d?.word(w, sec, s.i, s.i / some, s.i > shared); speak(`${w.say} ${names(who).join(', ')}`);
    if (both && s.i === shared + 1) { d?.knob(); Sound.play('sparkle'); }
    if (w.gilt.length) soon(260, () => { s.draw?.struck(w); Sound.play('sparkle'); }); // the golden letter shines in the word and on the board
    Sound.heat(s.i / list.length > .75 ? 2 : s.i / list.length > .35 ? 1 : 0);
    if (!worth) Sound.play('snip'); else if (last <= 6 || sec > .6) Sound.play('word', fuss(text)); else Sound.play('score', Math.floor(s.i / list.length * 12));
    app.querySelectorAll('.tower.on').forEach(t => t.classList.remove('on')); d?.light(who, w, sec);
    who.forEach(pid => {
      fill(pid); tower(pid)?.classList.add('on');
      d?.sum(pid, sum(pid), !secret); d?.under(pid, under(pid)); d?.high(pid, height(pid)); if (sec > .45 && worth && who.length < 5) d?.spin(pid, times(x, pid) > 1);
    });
    if (worth && (sec > .35 || text.length > 6)) d?.works(text.length, who[0]); // a quick list keeps its fireworks for the long words
    if (worth && text.length > 6) d?.shake(text.length > 7 ? 1.9 : 1);
    later(sec * 1000, last === 1 ? give : step);
  }
  // Once every word is told, the bonuses, one after the other: they may still turn the round over.
  function give() {
    const b = gifts[s.b]; if (!b) return s.b ? later(300, after) : after(); s.b++; b.who.forEach(pid => { sums[pid] += b.n; fill(pid); }); speak(`${b.title}: ${names(b.who).join(', ')}. ${b.text}`);
    app.querySelectorAll('.tower').forEach(t => t.classList.toggle('on', b.who.includes(t.dataset.pid))); Sound.play('sparkle'); s.draw?.gift(b); Sound.play('word', 3);
    for (const pid of b.who) { s.draw?.sum(pid, sum(pid), !secret); s.draw?.high(pid, height(pid)); } later(2600, give);
  }
  const addUp = () => { while (s.i < list.length) { const x = list[s.i++]; x[1].forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); } while (s.b < extra.length) { const b = extra[s.b++]; b.who.forEach(pid => { sums[pid] += b.n; }); } for (const p of players) { s.draw?.sum(p.pid, sum(p.pid)); s.draw?.under(p.pid, under(p.pid)); s.draw?.high(p.pid, height(p.pid)); } };
  const after = () => kind === 'round' ? award() : secret ? climb() : hush();
  // The round's winner is given a sceptre, which comes down turning into their paw.
  function award() {
    addUp(); Sound.heat(0); change('award'); const at = party; if (s.draw && at?.h?.phase === 'tally' && view === 'host') readyRecap(s.draw.S, () => show === s && party === at && at.h.phase === 'tally'); if (!winners.length) { Sound.play('sad', players[0].cat); return later(2600, done); }
    s.draw?.award(); Sound.play('fanfare'); setTimeout(() => { if (show === s) Sound.play('applause'); }, 1300);
    winners.forEach(pid => setTimeout(() => { if (show === s) Sound.play('love', players.find(p => p.pid === pid).cat); }, Fx.still.matches ? 0 : 950)); later(6500, done);
  }
  // Everybody rises together. Those with the lowest totals stop first, and the last two never stop here.
  // On a big screen the crown to be won hangs under the title, the same one whoever wins, and each player has a lamp.
  function climb() {
    addUp(); if (!most) return done(); let at = 0, k = 0, note = 0; clearInterval(s.notes); change('climb'); Sound.heat(2); const spot = text => { speak(text); s.draw?.say(text); };
    const rise = (v, ms, then) => { lift = up(v); at = v; const going = players.filter(p => !stopped[p.pid]).map(p => p.pid); going.forEach(pid => tower(pid)?.classList.add('on')); $('.towers')?.classList.add('rising'); s.draw?.rise(going, lift, ms);
      clearInterval(s.notes); s.notes = setInterval(() => { if (show !== s) return clearInterval(s.notes); Sound.play('score', Math.min(13, note++ % 14)); }, 330); later(ms, () => { clearInterval(s.notes); then(); }); };
    const next = () => {
      const stop = levels[k++]; if (!stop) return rise(goal, Math.max(1500, 3600 * (goal - at) / goal), hush);
      rise(stop.v, Math.max(700, 3600 * (stop.v - at) / goal), () => {
        for (const p of stop.out) { stopped[p.pid] = { h: lift, total: stop.v, place: stop.place }; tower(p.pid)?.classList.remove('on'); fill(p.pid); s.draw?.stop(p.pid, stop.v, under(p.pid), T('Place {0}', stop.place).replace('Place ', ''), lift); }
        Sound.play('hop'); Sound.play('sad', stop.out[0].cat); spot(stop.say()); later(1500, next);
      });
    };
    later(700, next);
  }
  function hush() {
    clearInterval(s.notes); addUp(); if (!most) return done();
    change('hush'); Sound.music('none'); Sound.heat(0); Sound.hold(16); Sound.hush(1); lights('low'); toldAt = Date.now(); // a breath, then a roll of drums that swells, and the orchestra, whose great chord comes with the name
    const drum = players.length > 1, wait = drum ? 5000 : 2900; s.draw?.shock(wait + 300); if (s.draw && secret) readyEnding(s.draw.S);
    if (drum) setTimeout(() => { if (show !== s) return; Sound.play('drums'); s.draw?.drum(); }, 400);
    setTimeout(() => { if (show === s) Sound.play('tutti'); }, wait - 2000); later(wait, done);
  }
  s.skip = () => { if (s.at === 'hush') return; clearTimeout(s.timer); clearInterval(s.notes); if (kind !== 'round') hush(); else if (s.at === 'award') done(); else award(); };
}
/* ---------- The crowning ----------
   The room goes dark and a lamp lights up above the winner. The crown leaves the head that wore it and flies there, where it turns into the one the
   winner has earned; the winner's own air is played and the others clap their paws. Drawn by podium.js; the page under it keeps the buttons. */
function lights(mode) { if (mode) document.body.dataset.lights = mode; else delete document.body.dataset.lights; }
const series = l => l.length > 1 ? l.slice(0, -1).join(', ') + T(' and ') + l.at(-1) : l.join('');
const crownText = n => T(Art.crownNames[Art.crownLevel(n)]) + (n > 1 ? `, ${T('{0} wins in a row', n)}` : '');
const winsOf = r => Core.winsInARow(tables(), r.name, r.pid);
// What podium.js has to know. ahead: before this party is in the table of wins, so that the podium can be painted in time.
function ending(ahead) {
  const { h } = party, all = rows(), two = duel(h), wins = r => Math.max(1, ahead ? (r.wore || 0) + (all.length > 1 ? 1 : 0) : winsOf(r)), names = l => l.map(r => r.name).join(T(' and ')), base = { duo: two, small: '', buttons: ['Play again', 'Statistics', 'End party'].map(t => ({ text: T(t) })), ribbons: [], rest: [], flights: [], winners: [] };
  const step = (r, place, cats) => ({ name: r.name, total: r.total, got: r.got, words: plural(r.n, 'word'), points: plural(r.total, 'point'), place, skin: r.look?.[3] || 0, cats }), small = ['word', 'point'].map(w => plural(1, w) + plural(2, w)).join('');
  if (two) {
    const t = teamRows(), top = Math.max(t[0].total, t[1].total), first = x => top > 0 && x.total === top, won = t.filter(first);
    return { ...base, small, title: !top ? T('Nobody scored') : won.length > 1 ? T('The two teams tie') : T('{0} wins', won[0].name), winners: won.flatMap(x => x.who.map(r => r.pid)), steps: t.map(x => step(x, first(x) ? 1 : 2, x.who.map(r => ({ pid: r.pid, name: r.name, i: r.cat, look: r.look, wins: first(x) ? wins(r) : 0, wore: 0, mood: first(x) ? 'love' : 'idle' })))) };
  }
  const s = [...all].sort((a, b) => b.total - a.total), totals = s.map(x => x.total), top = totals[0] || 0, win = top ? all.filter(r => r.total === top) : [], lost = win.length ? all.filter(r => r.wore && r.total !== top) : [], kept = win.filter(r => r.wore), best = Math.max(1, ...win.map(wins));
  const of = r => { const place = Core.place(totals, r.total), first = place === 1 && top; return step(r, place, [{ pid: r.pid, name: r.name, i: r.cat, look: r.look, wins: first ? wins(r) : 0, wore: win.length ? r.wore || 0 : 0, mood: place === 1 ? 'happy' : 'idle' }]); };
  const flights = win.map((r, i) => ({ to: r, from: r.wore ? r : lost[i] })); lost.slice(win.length).forEach((r, i) => flights.push({ to: win[i % win.length], from: r })); // no from: there is no old crown for this winner, a new one comes down
  return { ...base, small, title: !top ? T('Nobody scored') : win.length > 1 ? T('{0} tie', series(win.map(r => r.name))) : T('{0} wins', win[0].name), winners: win.map(r => r.pid), steps: [s[1], s[0], s[2]].filter(Boolean).map(of), rest: s.slice(3).map(of),
    ribbons: top ? [{ text: lost.length ? T('The crown passes from {0} to {1}', names(lost), names(win)) : kept.length ? T('{0} keeps the crown', names(kept)) : T('A crown for {0}', names(win)) }, { text: crownText(best), wins: best }] : [], flights: flights.map(f => ({ to: f.to.pid, from: f.from?.pid, wins: f.from ? f.from.wore : wins(f.to) })) };
}
// During the breath before the name, on the stage of the count: the podium is painted little by little, and is there with the great chord.
const readyEnding = S => { const at = party, s = show; if (party.h.coop) return; drawing('podium.js').then(() => party === at && show === s && Podium.prepare(S, ending(true), () => party === at && show === s)).catch(e => console.warn('podium', e)); };
// fresh: it has just been decided. Otherwise it stands there as it ended, as after a look at the statistics.
function startEnding(fresh) {
  const at = party, s = show = { timer: 0, at: 'final', draw: null, held: false }, until = (ms, f) => setTimeout(() => { if (show === s && s.draw) f(s.draw); }, ms), mark = () => JSON.stringify([lang, innerWidth, innerHeight, document.body.dataset.scene, placeNow, ending(false)]); let turn = 0, as = '', m = null, settled = !fresh;
  if (fresh && Date.now() - toldAt > 6000) { Sound.hold(9); Sound.play('crash'); } // without the reveal there was no great chord
  const salute = () => { Sound.play('air', m.steps.find(t => t.place === 1).cats[0].i); Sound.play('applause'); s.draw.clap(3800); };
  const story = () => {
    settled = true; if (!m.winners.length) { s.draw.after(); return s.draw.cheer(); } if (Fx.still.matches) { s.draw.after(); return until(3000, () => Sound.play('air', m.steps.find(t => t.place === 1).cats[0].i)); }
    s.draw.before(); s.draw.cheer(); until(12500, d => d.dawn());
    if (m.duo) return until(500, d => d.rain(() => { Sound.play('crash'); until(700, salute); }));
    until(2300, d => { Sound.play('crown'); d.fly(n => { Sound.play('crash'); if (!n) { const e = $('.stand .crownline'); if (e) e.textContent = m.ribbons[1].text; until(420, salute); } }); });
  };
  async function redraw() {
    const mine = ++turn, still = () => show === s && mine === turn, t0 = performance.now(); as = mark(); m = ending(false); let d = null; try { await drawing('podium.js'); d = still() ? await Podium.open(m, { still, lost: () => { if (still() && mine < 6) redraw(); } }) : null; } catch (e) { console.warn('podium', e); }
    if (!still()) return d?.close(); await (drapes?.shut || 0); if (!still()) return d?.close(); const old = s.draw; s.draw = d; if (!d) { $('.stand')?.classList.add('bare'); lights(''); return s.up(); } old?.close(); d.page($('.stand')); if (settled) { d.after(); } else { story(); gauge('podium', () => `open-${s.took}_late-${d.late}`); } s.took = Math.round(performance.now() - t0); d.show(); lights(''); s.up();
  }
  s.again = () => { clearTimeout(s.look); s.look = setTimeout(() => { if (show === s && s.draw && mark() !== as) redraw(); }, 200); };
  s.ready = new Promise(ok => { s.up = ok; }); const mill = () => { if (show !== s) return; if (party === at && !document.hidden && !Fx.still.matches) s.draw?.play(); setTimeout(mill, 3500 + Math.random() * 3000); }; setTimeout(mill, fresh ? 9000 : 4000);
  s.html = () => { queueMicrotask(() => { if (show !== s) return; if (!turn) redraw(); else { s.draw?.page($('.stand')); s.again(); } }); const e = ending(false), one = t => `<li>${t.place}. ${esc(t.name)}: <span class="sum">${t.total}</span> ${esc(t.words)}${t.got ? `, ${plural(t.got, 'sceptre')}` : ''}</li>`;
    return `<div class="stand"><h1>${esc(e.title)}</h1>${e.ribbons.length ? `<p class="crownline" aria-live="polite">${esc(e.ribbons[settled ? 1 : 0].text)}</p>` : ''}<ol>${[...e.steps, ...e.rest].sort((a, b) => a.place - b.place).map(one).join('')}</ol>${[...e.steps, ...e.rest].flatMap(t => t.cats).map(c => `<div class="perch" data-pid="${c.pid}" aria-hidden="true"><i class="cat"></i></div>`).join('')}<button class="btn" data-act="next">${e.buttons[0].text}</button><button class="btn" data-go="stats">${e.buttons[1].text}</button><button class="btn" data-act="leave">${e.buttons[2].text}</button></div>`; };
}
