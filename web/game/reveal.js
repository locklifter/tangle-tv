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
const sceptres = n => n ? `<span class="scs" role="img" aria-label="${plural(n, 'sceptre')}">${Array.from({ length: Math.min(n, 4) }, () => Art.sceptre(true)).join('')}</span>` : '';
let show = null;
let toldAt = 0;
bg.addEventListener('changed', () => show?.again?.()); addEventListener('resize', () => show?.again?.());
// The count is drawn (count.js); its page stays under the drawing, unseen. When it ends, the drawing stays until the next screen is there, or until the curtain has closed on it.
function endShow() {
  document.body.classList.remove('counting'); if (!show) return; const s = show; clearTimeout(s.timer); clearInterval(s.notes); show = null;
  if (s.draw) queueMicrotask(() => (drapes?.shut || Promise.resolve()).then(() => s.draw.close()));
}
// Parts of the game that only some screens need, each fetched once.
const parts = {};
const part = f => parts[f] ||= new Promise((ok, no) => { document.head.append(Object.assign(document.createElement('script'), { src: f, onload: ok, onerror() { this.remove(); delete parts[f]; no(Error(f)); } })); });
const drawing = (f = 'count.js') => part('knit.js').then(() => part(f));
const warmUp = () => { drawing().then(() => Count.warm()).catch(() => {}); };
// While a round is played, the big screen rehearses the count that comes after it (see count.js): the same players, and words made of this board's letters.
function rehearse(players, map, l, title, last) {
  const { letters } = map, n = letters.length, ids = players.map(p => p.pid), log = []; for (const long of [3, 4, 5, 6, 7]) for (let i = 0; i < n; i += long) log.push([Array.from({ length: long }, (_, j) => letters[(i + j) % n]).join(''), ids, long - 2, 1]);
  if (ids.length > 1) for (const id of ids) log.push([letters.slice(0, 3).join(''), [id], 1, 1]); // found by all, then by one alone, and nobody ahead
  const during = party, wanted = () => party === during && !show && !document.hidden;
  drawing().then(async () => { for (const kind of last ? ['round', 'last'] : ['round']) if (wanted()) { const took = await Count.rehearse(startShow(players.map(p => ({ ...p, total: 9 })), log, l, () => {}, { kind, apart: true, title: kind === 'last' ? () => T('The big reveal') : title, maps: { 1: map } }), wanted); if (Net.tv && Store.saves) fetch(`health?fps=rehearsal-${kind}_took-${took}`).catch(() => {}); } }).catch(() => {});
}
// What a round adds to the reveal.
// Its last part names those for whom the word was golden: they get its plain points once more.
function logOf(t, ids, n, golden = () => false) {
  const by = new Map();
  t.players.forEach((p, i) => p.words.forEach(w => by.set(w, [...(by.get(w) || []), ids[i]])));
  return [...by].map(([w, who]) => { const au = who.filter(id => golden(id, w)); return [w, who, t.value[w], n, ...(au.length ? [au] : [])]; });
}
// players: [{ pid, name, cat, total, got }], got being the sceptres they have. done runs when the winner is to be shown.
function startShow(players, log, l, done, { kind = 'plain', title, maps, apart = false } = {}) { // apart: only gives back what a rehearsal needs (count.js)
  if (kind === 'round') players = players.map(p => ({ ...p, total: log.reduce((s, x) => s + gain(x, p.pid), 0) })); // a round is counted from zero
  const list = Core.revealOrder(log), pace = Core.revealPace(list), secret = kind === 'last', sums = {}, counts = {}, top = Math.max(1, ...players.map(p => p.total)), some = list.length || 1, shared = list.filter(x => x[1].length > 1).length, both = shared && shared < list.length;
  players.forEach(p => { counts[p.pid] = 0; sums[p.pid] = p.total - log.reduce((s, x) => s + gain(x, p.pid), 0); });
  const names = who => who.map(id => players.find(p => p.pid === id)?.name).filter(Boolean), stopped = {}; let lift = .3; // for the last round: who has stopped, and how high the others are
  const wide = () => innerWidth > 760 && innerHeight > 500; // a wide screen has room for the thread on the floor, under the presents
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
  const why = x => { const m = timed(x), au = gilt(x).length, one = players.length > 1 && x[1].length === 1; return m > 1 ? `<span class="${m > 2 ? 'three' : ''}">${m === 2 && au ? T('Golden letter') : m === 3 && au && one ? T('Golden and unique word') : m === 2 && one ? T('Unique word') : ''} <b>×${m}</b></span>` : ''; };
  const told = x => { const say = Core.show(x[0], l), letters = [...say.toUpperCase()]; return { x, count: x[0].length, letters, say, gilt: gilt(x), cls: x[2] ? tone(letters.length) : 'lost', tone: x[2] ? tone(x[0]) : 'dead', got: why(x), pts: pts(x), path: pathOf(x), round: x[3], who: x[1] }; };
  let words = list.map(told);
  const chip = w => `<li class="${w.tone} ${w.gilt.length ? 'gilt' : ''}"><span>${esc(w.say)}</span><b class="pt">${w.pts}</b></li>`, tiles = w => `${pop(w.letters.join(''), w.cls === 'lost' ? 'lost' : 'good', w.gilt)}<p class="got">${w.got}</p>`;
  const bub = (w, pid) => { const by = times(w.x, pid), only = players.length > 1 && w.who.length === 1, worth = w.x[2]; return { text: '+' + gain(w.x, pid), none: !worth, by: by > 1 && by !== timed(w.x) ? { n: by, au: by > (only ? 2 : 1) } : null, love: only && worth >= 6 }; };

  /* ---------- The page: words for a screen reader, places for the drawing ---------- */
  // at: tell (the words one by one), award (a sceptre), climb, hush (the breath before the name)
  const begun = performance.now(), s = { i: 0, timer: 0, at: 'tell', draw: null, plain: false }; if (!apart) { Fx.clear(); show = s; document.body.classList.add('counting'); } // the room holds still, so that the count runs smoothly
  const chart = at => at === 'tell' && rounds.length, tally = () => { const [n, ...rest] = plural(s.i, 'word').split(' '); return `<b>${n}</b> ${rest.join(' ')}`; }; // the words told so far, never how many are still to come
  const kick = at => at === 'hush' ? T('And the winner is…') : at === 'climb' ? T('The final climb') : title?.() || T('The big reveal');
  const sum = pid => secret ? stopped[pid]?.total ?? '?' : sums[pid], under = pid => secret ? stopped[pid] ? T('Place {0}', stopped[pid].place) : '' : plural(counts[pid], 'word');
  const spoils = first => { const win = players.filter(p => first.includes(p.pid)), more = win.length === 1 && win[0].got; return win.length ? `${banner1(win.length > 1 ? win.length > 3 ? T('{0} winners this round', win.length) : T('{0} share the round', win.map(p => p.name).join(T(' and '))) : T('{0} wins the round', win[0].name))}<p class="crownline">${Art.sceptre()}<b>${win.length > 1 ? T('A sceptre each!') : more ? T('Sceptre number {0} for {1}!', more + 1, esc(win[0].name)) : T('A sceptre for {0}!', esc(win[0].name))}</b></p>` : `<h1 class="slam">${T('Nobody scored')}</h1>`; };
  const says1 = text => `<p class="crownline"><b>${esc(text)}</b></p>`, dots = '<span class="dots big"><i>●</i><i>●</i><i>●</i></span>', figure = '<svg class="cat" viewBox="0 0 120 140" aria-hidden="true"></svg>';
  const page = (at, won = at === 'award' ? winners : []) => { const map = chart(at), floor = wide(), reel = `<div class="reel ${floor ? 'floor' : ''}" aria-hidden="true"><div class="yline"></div></div>`, staged = floor && players.length > 1 && (at === 'climb' || at === 'hush');
    return `<div class="reveal ${s.plain ? '' : 'underlay'} ${at === 'hush' ? 'hush' : ''} ${secret ? 'secret' : ''} ${at === 'award' ? 'awarded' : ''} ${map ? 'charted' : ''} ${staged ? 'staged' : ''}"><div class="spot ${map ? 'mapped' : ''} ${players.length > 4 ? 'crowded' : ''}">${map ? '<div class="chart" aria-hidden="true"><div></div></div>' : ''}<div class="told">${map && !floor ? reel : ''}${at === 'award' ? spoils(won) : `<p class="kick">${kick(at)}</p><div class="bigword"></div>`}</div><ul class="words trail"></ul>${map ? `<p class="told-n">${tally()}</p>` : ''}</div>
    <div class="towers ${players.length > 4 ? 'many' : ''}" style="--k:${players.length}">${players.map(p => `<div class="tower ${p.cats ? 'team' : ''} ${won.includes(p.pid) ? 'on' : ''}" data-pid="${p.pid}"><div class="well"><div class="lift">${p.cats ? `<div class="pack">${figure.repeat(p.cats.length)}</div>` : figure}${won.includes(p.pid) ? '<span class="held"><svg viewBox="0 0 110 244" class="sceptre" aria-hidden="true"></svg></span>' : ''}<div class="block"><i class="tag"></i><span class="big sum">${sum(p.pid)}</span><b class="sewn" style="--n:${Math.max(4, [...p.name].length)}">${esc(p.name)}</b><span class="count-w">${under(p.pid)}</span>${(p.got || 0) + won.includes(p.pid) ? `<span class="scs" role="img" aria-label="${plural((p.got || 0) + won.includes(p.pid), 'sceptre')}"><svg class="sceptre" viewBox="10 4 90 96"></svg></span>` : ''}</div></div></div></div>`).join('')}</div>${floor && maps ? map ? reel : '<div class="reel floor gone"></div>' : ''}
    <div class="row"><button class="btn line" data-act="skip" aria-label="${kind === 'round' ? at === 'award' ? T('Go on') : T('Skip to the sceptre') : T('Skip to the winner')}">${kind === 'round' && at === 'award' ? T('Go on') : T('Skip')}</button></div></div>`; };
  const fill = pid => { const t = tower(pid); if (!t) return; $('.sum', t).textContent = sum(pid); $('.count-w', t).textContent = under(pid); };

  /* ---------- The drawing ---------- */
  const later = (ms, f) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (show === s) f(); }, ms); }, soon = (ms, f) => { const i = s.i, at = s.at; setTimeout(() => { if (show === s && s.i === i && s.at === at) f(); }, ms); };
  const model = () => ({ players, words, rounds: rounds.map(n => ({ n, ...maps[n] })), stops: kind === 'round' ? ['tell', 'award'] : secret ? ['tell', 'climb', 'hush'] : ['tell', 'hush'], winners, secret, both, cut: shared / some, wide: wide(), page, tiles, chip, bub, dots, says1, title: kick, now: () => s.at, says: levels.map(v => v.say()), ranks: [...new Set(levels.map(v => T('Place {0}', v.place).replace('Place ', '')))], small: plural(1, 'word') + plural(2, 'word') + levels.map(v => T('Place {0}', v.place)).join(''), colour: p => p.color || Art.at(p.cat).scarf, skin: p => +(spoolOf(p.look).match(/sp(\d)/)?.[1] || 0) });
  if (apart) { const n = players.length, places = Array.from({ length: n }, (_, i) => T('Place {0}', i + 1)); return { ...model(), says: kind === 'last' && n < 6 ? players.flatMap(p => Array.from({ length: Math.max(0, n - 2) }, (_, i) => T('{0} stops here. {1} still climbing!', p.name, i + 2))) : [], ranks: places.slice(2).map(t => t.replace('Place ', '')), small: plural(1, 'word') + plural(2, 'word') + places.join(''), frame: `<div class="tv at-${kind === 'last' ? 'reveal' : 'tally'}">${page(kind === 'last' ? 'climb' : 'tell')}</div>` }; }
  const mark = () => JSON.stringify([lang, innerWidth, innerHeight, document.body.dataset.scene, placeNow, Art.skinned(), players.map(p => p.name)]); let drawnAs = '', turn = 0;
  // Puts the drawing where the story is: at its start, or when it had to be made again (another light or language, a turned phone).
  const sync = d => { d.turn(s.at, 0); for (const p of players) { d.sum(p.pid, sum(p.pid)); d.under(p.pid, under(p.pid)); d.high(p.pid, height(p.pid), 0); } if (s.at === 'tell') { d.list(words.slice(0, Math.max(0, s.i - 1)).reverse()); d.told(s.i); d.goto(s.i / some, s.i > shared); } else if (s.at === 'award') d.award(); else for (const p of players) if (stopped[p.pid]) d.stop(p.pid, stopped[p.pid].total, under(p.pid), T('Place {0}', stopped[p.pid].place).replace('Place ', ''), stopped[p.pid].h); };
  async function redraw() {
    const mine = ++turn, as = drawnAs = mark(), still = () => show === s && mine === turn; if (s.draw) words = list.map(told); let d = null;
    try { await drawing(); d = still() ? await Count.open(model(), { still, lost: () => { if (still() && mine < 6) redraw(); } }) : null; } catch (e) { console.warn('count', e); if (still()) { s.plain = true; $('.reveal')?.classList.remove('underlay'); } }
    if (!still()) return d?.close(); await (drapes?.shut || 0); if (!still()) return d?.close(); const old = s.draw; s.draw = d; if (d) { sync(d); d.show(); } old?.close();
  }
  s.again = () => { clearTimeout(s.look); s.look = setTimeout(() => { if (show === s && s.draw && mark() !== drawnAs) app.querySelector('.reveal') && redraw(); }, 200); };
  s.html = () => { queueMicrotask(() => { if (show !== s) return; if (!turn) { redraw().then(() => { if (show === s) { s.up(); const was = s.draw?.S.painted(), took = Math.round(performance.now() - begun); gauge('count', () => `open-${took}_${s.draw ? `${s.draw.clock}_${Knit.chosen()}_` : ''}late-${s.draw ? s.draw.S.painted() - was : 'plain'}`); if (s.at === 'tell') later(1500, step); /* unless it was skipped while it got ready */ } }); } else { s.draw?.button(); s.again(); } }); return page(s.at); };
  s.ready = new Promise(ok => { s.up = ok; }); // the screen before stays until then
  const change = at => { s.at = at; const el = $('.reveal'); if (el) el.outerHTML = page(at); s.draw?.turn(at, at === 'award' ? 300 : 600); };

  /* ---------- The story ---------- */
  function step() {
    const w = words[s.i], last = list.length - s.i; if (!w) return later(900, after);
    const x = w.x, [text, who, worth] = x, only = players.length > 1 && who.length === 1, sec = pace[s.i], big = $('.bigword'), d = s.draw;
    d?.list(words.slice(0, s.i).reverse(), sec > .2); s.i++;
    who.forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); const n = $('.told-n'); if (n) n.innerHTML = tally();
    d?.word(w, sec, s.i, s.i / some, s.i > shared); if (big) big.innerHTML = `${tiles(w)}<p class="sr">${names(who).map(esc).join(', ')}</p>`;
    if (both && s.i === shared + 1) { d?.knob(); Sound.play('sparkle'); }
    if (w.gilt.length) soon(260, () => { s.draw?.struck(w); Sound.play('sparkle'); }); // the golden letter shines in the word and on the board
    Sound.heat(s.i / list.length > .75 ? 2 : s.i / list.length > .35 ? 1 : 0);
    if (!worth) Sound.play('snip'); else if (last <= 6 || sec > .6) Sound.play('word', fuss(text)); else Sound.play('score', Math.floor(s.i / list.length * 12));
    app.querySelectorAll('.tower.on').forEach(t => { t.classList.remove('on'); $('.bub', t)?.remove(); }); d?.light(who, w, sec);
    who.forEach(pid => {
      fill(pid); const t = tower(pid); t?.classList.add('on'); $('.lift', t || app)?.insertAdjacentHTML('beforeend', `<span class="bub">${bub(w, pid).text}</span>`);
      d?.sum(pid, sum(pid), !secret); d?.under(pid, under(pid)); d?.high(pid, height(pid)); if (sec > .45 && worth && who.length < 5) d?.spin(pid, times(x, pid) > 1);
    });
    if (worth && (sec > .35 || text.length > 6)) d?.works(text.length, who[0]); // a quick list keeps its fireworks for the long words
    if (worth && text.length > 6) d?.shake(text.length > 7 ? 1.9 : 1);
    later(sec * 1000, last === 1 ? after : step);
  }
  const addUp = () => { while (s.i < list.length) { const x = list[s.i++]; x[1].forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); } for (const p of players) { s.draw?.sum(p.pid, sum(p.pid)); s.draw?.under(p.pid, under(p.pid)); s.draw?.high(p.pid, height(p.pid)); } };
  const after = () => kind === 'round' ? award() : secret ? climb() : hush();
  // The round's winner is given a sceptre, which comes down turning into their paw.
  function award() {
    addUp(); Sound.heat(0); change('award'); if (!winners.length) { Sound.play('sad', players[0].cat); return later(2600, done); }
    s.draw?.award(); Sound.play('fanfare'); setTimeout(() => { if (show === s) Sound.play('applause'); }, 1300);
    winners.forEach(pid => setTimeout(() => { if (show === s) Sound.play('love', players.find(p => p.pid === pid).cat); }, Fx.still.matches ? 0 : 950)); later(6500, done);
  }
  // Everybody rises together. Those with the lowest totals stop first, and the last two never stop here.
  // On a big screen the crown to be won hangs under the title, the same one whoever wins, and each player has a lamp.
  function climb() {
    addUp(); if (!most) return done(); let at = 0, k = 0, note = 0; clearInterval(s.notes); change('climb'); Sound.heat(2); const spot = text => { const b = $('.bigword'); if (b) b.innerHTML = text ? says1(text) : ''; s.draw?.say(text); };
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
    change('hush'); $('.bigword').innerHTML = dots; Sound.music('none'); Sound.heat(0); Sound.hold(16); Sound.hush(1); lights('low'); toldAt = Date.now(); // a breath, then a roll of drums that swells, and the orchestra, whose great chord comes with the name
    const drum = players.length > 1, wait = drum ? 5000 : 2900; s.draw?.shock(wait + 300);
    if (drum) setTimeout(() => { if (show !== s) return; Sound.play('drums'); s.draw?.drum(); }, 400);
    setTimeout(() => { if (show === s) Sound.play('tutti'); }, wait - 2000); later(wait, done);
  }
  s.skip = () => { if (s.at === 'hush') return; clearTimeout(s.timer); clearInterval(s.notes); if (kind !== 'round') hush(); else if (s.at === 'award') done(); else award(); };
}
/* ---------- The crowning ----------
   The room goes dark. A lamp lights up above the winner, the crown flies there, the winner's own air is played and the
   others clap their paws. */
function lights(mode) { if ((document.body.dataset.lights || '') === mode) return; if (mode) document.body.dataset.lights = mode; else { delete document.body.dataset.lights; clearTimeout(lights.t); } if (mode !== 'show') $('#beams')?.remove(); }
function spotlights(cats) {
  if (Fx.still.matches || !cats.length) return;
  lights('show'); $('#beams')?.remove();
  // One lamp above each winner; companions of one podium share theirs.
  const xs = cats.map(c => Fx.mid(c)[0]).sort((a, b) => a - b).reduce((l, x) => { const g = l.at(-1); if (g && x - g.at(-1) < innerWidth * .11) g.push(x); else l.push([x]); return l; }, []).map(g => g.reduce((a, b) => a + b) / g.length);
  const box = document.createElement('div'); box.id = 'beams'; box.setAttribute('aria-hidden', 'true'); box.className = xs.length > 1 ? 'many' : ''; box.innerHTML = xs.map(x => `<b class="glow" style="left:${x}px"></b><i class="lamp" style="left:${x}px"></i>`).join(''); bg.after(box);
  clearTimeout(lights.t); lights.t = setTimeout(() => lights(''), 12500);
}
// The winner's air, and paws clapping all around.
function salute(cat, others) {
  Sound.play('air', cat); Sound.play('applause');
  others.forEach((c, i) => setTimeout(() => { if (c.isConnected) { mood(c, 'happy', 3800, false); cast.pose(c, 'clap', 3800); } }, 250 + i * 120));
}
const onStage = () => [...app.querySelectorAll('.podium .cat, .crowd .cat, .tower .cat')];
function cheer() {
  if (Date.now() - toldAt > 6000) { Sound.hold(9); Sound.play('crash'); } // without the reveal there was no great chord
  Fx.confetti(170); setTimeout(() => { Fx.cannon(-1, 60); Fx.cannon(1, 60); }, 1000);
}
const series = l => l.length > 1 ? l.slice(0, -1).join(', ') + T(' and ') + l.at(-1) : l.join('');
const crownText = n => T(Art.crownNames[Art.crownLevel(n)]) + (n > 1 ? `, ${T('{0} wins in a row', n)}` : '');
// The name of the winner in big wool colours, a letter at a time. It shrinks for long names and only breaks between words.
const banner1 = text => { let i = 0; const words = text.split(' '), long = Math.max(...words.map(w => [...w].length), Math.min(16, [...text].length)); return `<div class="big crown wools" role="heading" aria-level="1" aria-label="${esc(text)}" style="--n:${long};--all:${[...text].length}">${words.map(w => `<span aria-hidden="true">${[...w].map(l => `<i style="--i:${i}" class="w${i++ % 5}">${esc(l)}</i>`).join('')}</span>`).join(' ')}</div>`; };
function winner(rows) {
  const top = Math.max(...rows.map(r => r.total)), win = rows.filter(r => r.total === top), best = Math.max(1, ...win.map(winsOf));
  return `${banner1(top === 0 ? T('Nobody scored') : win.length > 1 ? T('{0} tie', series(win.map(w => w.name))) : T('{0} wins', win[0].name))}${top ? `<p class="crownline">${Art.crownIcon(best)}<b>${crownText(best).split(/(?<=,) /).map(x => `<span>${x}</span>`).join(' ')}</b></p>` : ''}`;
}
const winsOf = r => Core.winsInARow(tables(), r.name, r.pid);
// The crown leaves the cat that wore it and flies to the winner, where it turns into the crown the winner has earned.
// A winner who had it already sees it rise and come back finer. With no crown in the room, a new one comes down.
function passCrown(rows) {
  const top = Math.max(...rows.map(r => r.total)); if (!top) return lights('');
  if (Fx.still.matches) { lights(''); setTimeout(() => { if ($('.podium')) Sound.play('air', rows.find(r => r.total === top).cat); }, 3000); return; }
  const win = rows.filter(r => r.total === top), lost = rows.filter(r => r.wore && r.total !== top), names = list => list.map(r => esc(r.name)).join(T(' and '));
  const cat = r => app.querySelector(`.podium [data-pid="${r.pid}"] .cat, .crowd [data-pid="${r.pid}"] .cat`), hat = r => $('.crownart', cat(r)), line = $('.crownline'), text = line.innerHTML;
  // The podium shows how it ends. Go back to how it started: the old crown on the old head.
  win.forEach(r => { hat(r).style.visibility = 'hidden'; });
  const old = new Map(lost.map(r => { const g = $('.bob', cat(r)); g.insertAdjacentHTML('beforeend', Art.hat(r.wore)); return [r, g.lastElementChild]; }));
  const kept = win.filter(r => r.wore), worn = new Map(kept.map(r => { const g = $('.bob', cat(r)); g.insertAdjacentHTML('beforeend', Art.hat(r.wore)); return [r, g.lastElementChild]; }));
  line.innerHTML = `<b>${lost.length ? T('The crown passes from {0} to {1}', names(lost), names(win)) : kept.length ? T('{0} keeps the crown', names(kept)) : T('A crown for {0}', names(win))}</b>`;
  spotlights(win.map(cat)); lost.concat(rows.filter(r => !r.wore && r.total !== top)).forEach(r => cast.pose(cat(r), 'hope', 2200));
  // Where a crown sits on a cat, and how large it is there.
  const spot = (r, wins) => { const b = cat(r).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 27 / 140, k: b.width / 120 * Art.hatSize(wins) }; };
  const flights = win.map((r, i) => ({ to: r, from: worn.has(r) ? r : lost[i] })); // from is empty when there is no old crown for this winner
  lost.slice(win.length).forEach((r, i) => flights.push({ to: win[i % win.length], from: r }));
  setTimeout(() => {
    if (!line.isConnected) return; // the screen has moved on
    Sound.play('crown');
    flights.forEach(({ to, from }, n) => {
      const wins = from ? from.wore : winsOf(to) || 1, b = spot(to, winsOf(to) || 1), a = from ? spot(from, wins) : { x: b.x, y: -40, k: b.k * 1.6 }, same = from === to;
      (old.get(from) || worn.get(from))?.remove();
      if (from && !same) mood(cat(from), 'sad', 6000);
      const f = document.createElement('div'); f.className = 'flying'; f.innerHTML = Art.crownIcon(wins, true); document.body.append(f);
      const up = same ? Math.min(innerHeight * .24, a.y - 60) : from ? Math.max(90, innerHeight * .2) : 0, far = Math.abs(b.x - a.x);
      const at = t => { const e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * up, k: (a.k + (b.k - a.k) * e) * (1 + Math.sin(Math.PI * e) * .7), turn: same || !from ? e * 360 : (b.x < a.x ? -1 : 1) * e * 360 }; };
      const ms = 1900 + Math.min(500, far * .6), frames = Array.from({ length: 31 }, (_, i) => { const p = at(i / 30); return { transform: `translate(${p.x}px,${p.y}px) rotate(${p.turn}deg) scale(${p.k})` }; });
      // A thread of wool runs out behind the crown and is wound in when it lands.
      const thread = document.createElement('div'); thread.className = 'thread'; thread.innerHTML = `<svg><path pathLength="1" d="M${Array.from({ length: 31 }, (_, i) => { const p = at(i / 30); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('L')}"/></svg>`; thread.style.setProperty('--ms', ms + 'ms'); f.before(thread); setTimeout(() => thread.remove(), ms + 700);
      f.animate(frames, { duration: ms, easing: 'linear', fill: 'forwards' });
      for (let i = 1; i < 14; i++) setTimeout(() => { if (f.isConnected) { const p = at(i / 14); Fx.burst(p.x, p.y, 3, ['#ffdf5e', '#fff6c4', '#ffffff'], ['star'], .35); } }, ms * i / 14);
      setTimeout(() => {
        f.remove(); if (!line.isConnected) return;
        const g = hat(to); g.style.visibility = ''; Fx.anim(g, [{ transform: 'scale(2.1)' }, { transform: 'scale(.85)' }, { transform: 'none' }], { duration: 520 });
        line.innerHTML = text; Fx.anim(line, [{ transform: 'scale(1.25)' }, { transform: 'none' }]);
        const [x, y] = [b.x, b.y - 10]; Fx.burst(x, y, 34, ['#ffdf5e', '#fff6c4', '#ff8fc0', '#7ff0e2'], ['star', 'pom'], 1.1); Sound.play('crash'); mood(cat(to), 'love', 5000); if (!n) setTimeout(() => { if (line.isConnected) { const kings = new Set(win.map(cat)); salute(to.cat, onStage().filter(c => !kings.has(c))); } }, 420);
      }, ms);
    });
  }, 2300);
}
