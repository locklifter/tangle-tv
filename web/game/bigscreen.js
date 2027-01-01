// What the big screen of a party shows.
/* ---------- Wool fight: on the big screen ---------- */
// The pennant on the right: who, does what, to whom. A help says what they get.
const fightSays = { knots: ['ties up'], fog: ['fogs up'], cat: ['naps on'], spin: ['spins'], time: ['wins', '5 seconds'], golden: ['has a', 'golden word'], shield: ['takes a', 'shield'], blocks: ['blocks'] };
function fightSay(kind, who, whom) {
  const el = $('.fightsay'), [verb, what] = fightSays[kind], end = T('{0}!', whom || T(what)), line = t => `<b style="--n:${Math.max(6, [...t].length)}">${esc(t)}</b>`; if (!el) return;
  el.innerHTML = `<div class="pennant ${Fight.tricks.includes(kind) ? '' : 'good'}"><div>${line(who)} <span>${T(verb)}</span> ${line(end)}</div></div>`; Fx.anim(el.firstChild, [{ transform: 'translateY(-60%) rotate(-9deg)', opacity: 0 }, { transform: 'translateY(4%) rotate(4deg)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
}
// One scene at a time: the next one waits until the last has been seen for a moment, and then takes its place.
const scenes = { list: [], busy: 0 };
function stageScene(play, least) {
  scenes.list.push({ play, least, at: Date.now() }); if (Date.now() >= scenes.busy) nextScene();
}
function nextScene() {
  clearTimeout(scenes.next); clearTimeout(scenes.end); clearScene();
  let s; do s = scenes.list.shift(); while (s && Date.now() - s.at > 6000);
  if (!s || !$('.fightsay')) { scenes.list = []; scenes.busy = 0; return; }
  s.play(); scenes.busy = Date.now() + s.least; scenes.next = setTimeout(() => { if (scenes.list.length) nextScene(); }, s.least); scenes.end = setTimeout(clearScene, 3600);
}
function clearScene() {
  app.querySelectorAll('.fightsay>*,.woolway').forEach(e => e.remove());
  app.querySelectorAll('.seat.from,.seat.to,.seat.aside').forEach(e => e.classList.remove('from', 'to', 'aside'));
}
// A player used a power for themselves. True when the other devices should know.
function helped(pid, kind) {
  const { h, ref } = party; if (kind === 'time') h.more = { ...ref.more };
  const el = !party.playing && app.querySelector(`.seat[data-pid="${pid}"] .cat`);
  if (el && fightSays[kind]) { const [x, y] = Fx.mid(el); const trick = Fight.tricks.includes(kind), show = () => { if (!trick) fightSay(kind, h.names[pid] || T('Player')); Fx.float(x, y - 40, Art.power(kind), 'face'); Fx.burst(x, y - 20, 12, ['#ffdf5e', '#fffaf0'], ['star'], .7); if (!trick) mood(el, 'love', 1300); Sound.play('join', h.cats[pid]); }; if (trick) show(); else stageScene(show, 1300); }
  return kind === 'time';
}
// The tricks that are waiting land on someone. True when there were any.
function tricksLand(here) {
  const { h, ref } = party; if (Date.now() >= h.until - 1500) return false;
  const news = Fight.land(ref, Date.now(), from => h.coop ? [] : h.seats.filter(p => p !== from && here.has(p) && !(duel(h) && sideOf(h, p) === sideOf(h, from))));
  if (!news.length) return false;
  h.hits = [...(h.hits || []), ...news.map(x => [x.id, x.to, x.from, x.kind, x.blocked ? 1 : 0, h.names[x.from]])].slice(-12);
  if (!party.playing) news.forEach(throwWool);
  return true;
}
// The way of the wool, in points: through the gap between two rows of letters to the other side of the board, or over the heads to somebody on the same side.
function woolWay(p0, p1, size, over) {
  const b = $('.board').getBoundingClientRect(), n = party.h.size, unit = b.width / (n + .36), mix = (a, b, u) => a + (b - a) * u, out = [], d = Math.sign(p1[0] - p0[0]) || 1;
  const curve = (a, b, c, e, k = 14) => { for (let i = out.length ? 1 : 0; i <= k; i++) { const u = i / k, v = 1 - u; out.push([0, 1].map(j => v ** 3 * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u ** 3 * e[j])); } };
  if (over) {
    const high = Math.min(p0[1], p1[1]) - size * .5, row = Math.max(1, Math.min(n - 1, Math.round((high - b.top) / unit - .18))), y = b.top + (row + .18) * unit, x0 = d > 0 ? b.left : b.right, x1 = d > 0 ? b.right : b.left;
    curve(p0, [mix(p0[0], x0, .5), p0[1]], [mix(p0[0], x0, .6), y], [x0, y]); curve([x0, y], [x0, y], [x1, y], [x1, y]); curve([x1, y], [mix(x1, p1[0], .4), y], [mix(x1, p1[0], .5), p1[1]], p1);
  } else if (Math.abs(p1[0] - p0[0]) > size * .7) { const y = Math.min(p0[1], p1[1]) - size * 1.1; curve(p0, [mix(p0[0], p1[0], .15), y], [mix(p0[0], p1[0], .8), y], p1, 28); }
  else { const x = p0[0] + size * 1.5; curve(p0, [x, mix(p0[1], p1[1], .2)], [x, mix(p0[1], p1[1], .8)], p1, 28); } // one above the other
  // equal steps, so that the ball keeps its speed
  const far = [0]; out.slice(1).forEach((p, i) => far.push(far[i] + Math.hypot(p[0] - out[i][0], p[1] - out[i][1])));
  return Array.from({ length: 25 }, (_, i) => { const t = far.at(-1) * i / 24, k = Math.max(1, far.findIndex(f => f >= t - 1e-6)), u = (t - far[k - 1]) / (far[k] - far[k - 1] || 1); return [0, 1].map(j => mix(out[k - 1][j], out[k][j], u)); });
}
// A trick lands: its badge comes when the ball does, even if the scene has to wait for another one.
function throwWool(hit) {
  const { to, kind, blocked } = hit, until = Date.now() + 800 + Fight.lasts[kind] * 1000;
  if (!blocked) setTimeout(() => { if (party?.h) { (party.under ||= {})[to] = { kind, until }; paintBadges(); } }, Fx.still.matches ? 0 : 800);
  stageScene(() => playThrow(hit), 1900);
}
// A ball of wool runs from one companion to the other, and lands on their head or bounces off their shield.
function playThrow({ to, from, kind, blocked }) {
  const { h } = party, cat = p => app.querySelector(`.seat[data-pid="${p}"] .cat`), a = cat(from), b = cat(to); if (!a || !b) return;
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), size = Math.min(rb.width * .62, innerHeight * .15), over = a.closest('.wing') !== b.closest('.wing'), d = Math.sign(rb.left - ra.left) || 1, ms = Fx.still.matches ? 0 : 800;
  const way = woolWay([ra.left + ra.width * (over ? .5 + d * .42 : .5), ra.top + ra.height * (over ? .62 : .2)], [rb.left + rb.width / 2, rb.top - size * .08], size, over), [x, y] = way.at(-1), names = [h.names[from], h.names[to]].map(n => n || T('Player'));
  app.querySelectorAll('.wings .seat').forEach(e => { const p = e.dataset.pid; e.classList.add(p === from ? 'from' : p === to ? 'to' : 'aside'); e.style.setProperty('--d', d); });
  mood(a, 'laugh', 3000); Sound.play('shout', langOf(h), Math.floor(Math.random() * 60), h.cats[from]); if (blocked) fightSay('blocks', names[1], names[0]); else fightSay(kind, ...names);
  // The thread is drawn once; a window slides over it with the ball, so nothing is painted again.
  const box = document.createElement('div'), line = `d="M${way.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}"`, burst = [-52, -20, 14].map(r => `<path d="M0-58v-17" transform="rotate(${r - d * 14})"/>`).join('');
  box.className = 'woolway'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = `<div class="pane"><svg><path ${line}/><path ${line}/><path ${line}/></svg></div><div class="ball" style="width:${size}px;height:${size}px"><svg viewBox="-50 -50 100 100">${burst}</svg><i></i></div>`; $('.tv').append(box);
  const pane = $('.pane', box), svg = $('svg', pane), ball = $('.ball', box), flat = Math.abs(x - way[0][0]) > size * .7, k = flat ? 0 : 1, full = flat ? innerWidth : innerHeight, fore = way.at(-1)[k] > way[0][k], move = v => `translate${flat ? 'X' : 'Y'}(${v.toFixed(1)}px)`, spots = way.map(p => `translate(${(p[0] - size / 2).toFixed(1)}px,${(p[1] - size / 2).toFixed(1)}px)`), go = (el, list, o) => ms && el.animate(list.map(transform => ({ transform })), { duration: ms, easing: 'linear', fill: 'backwards', ...o });
  ball.style.transform = spots.at(-1); go(ball, spots); go($('i', ball), ['none', `rotate(${d * 540}deg)`]);
  go(pane, way.map(p => move(fore ? p[k] - full : p[k]))); go(svg, way.map(p => move(fore ? full - p[k] : -p[k])));
  setTimeout(() => {
    if (!box.isConnected) return; const c = cat(to);
    if (blocked) { go(ball, [[0, 0], [.6, -.9], [1.3, -.9], [2, 0], [2.6, 2], [3, 5], [3.4, 9]].map(([i, j]) => `translate(${x - size / 2 - (over ? d : Math.sign(x - innerWidth / 2)) * i * size}px,${y - size / 2 + j * size}px)`), { duration: 900, fill: 'forwards' }); if (!ms) ball.remove(); setTimeout(() => Sound.play('shout', langOf(h), Math.floor(Math.random() * 60), h.cats[to], true), 250); Sound.play('pounce', h.cats[to], 2); if (c) mood(c, 'laugh', 1800); return Fx.burst(x, y - 20, 22, ['#6f83ee', '#ffd24a', '#ffffff'], ['star'], 1); }
    box.classList.add('landed'); if (c) { mood(c, 'shock', 2300); Fx.shake(c); } Sound.play('bonk'); setTimeout(() => Sound.play('shock', h.cats[to]), 180); Fx.burst(x, y - 20, 14, ['#e8745e', '#ffc9b8', '#fffaf0'], ['pom', 'scrap'], .8);
  }, ms);
}
// Beside each companion: the trick they are under, and their shield.
function paintBadges() {
  const { h, ref } = party, on = h.special === 'fight' && h.phase === 'play';
  app.querySelectorAll('.seat[data-pid]').forEach(el => {
    const p = el.dataset.pid, u = party.under?.[p], k = !on ? '' : [ref?.shield[p] && 'shield', u?.until > Date.now() && u.kind].filter(Boolean).join();
    if ((el.dataset.badge || '') === k) return; el.dataset.badge = k; $('.badges', el)?.remove(); if (k) el.insertAdjacentHTML('beforeend', `<span class="badges">${k.split(',').map(Art.power).join('')}</span>`);
  });
}
function pounced(pid, word) {
  const again = party.h.coop && Object.entries(party.words).some(([p, l]) => p !== pid && l.includes(word));
  const seat = app.querySelector(`[data-pid="${pid}"]`); if (!seat || party.playing) return;
  const p = fuss(word), [x, y] = Fx.mid($('.cat', seat) || seat), cat = party.h.cats[pid];
  mood($('.cat', seat), p >= 3 ? 'love' : 'happy', 900); Sound.play('pounce', cat, p);
  Fx.burst(x, y - 30, 5 + p * 3, [Art.at(cat).scarf, '#fffaf0'], ['pom', 'scrap'], .7);
  cast.found({ pid, name: esc(party.h.names[pid]), length: word.length, words: Object.values(party.words).reduce((n, l) => n + l.length, 0), color: Art.at(cat).scarf });
  if (word.length > 4 && !Fx.still.matches) Sound.play('fire', word.length, .55);
  if (word.length > 4) for (let i = 0; i < word.length - 4 && i < 4; i++) Fx.rocket(x, y - 30, x + (i % 2 ? 1 : -1) * innerWidth * (.05 + i * .035), y - innerHeight * (.2 + i % 3 * .06), innerHeight * (.07 + word.length * .005), Art.at(cat).scarf, '#fffaf0', i * 120);
  if (party.h.coop) return Fx.float(x, y - 40, again ? T('Found already!') : '+' + Coop.count([[word]], party.h, {}, goldNow()), 'streak');
  if (word.length >= 5 && !$('.cheer')) Fx.float(x, y - 40, T('{0} letters!', word.length), 'streak');
}
function bragged(pid, bg) {
  if (!Array.isArray(bg)) return;
  const { h } = party, seen = (party.bg ||= {})[pid]; party.bg[pid] = bg[0]; const feat = Brag.check(bg);
  if (seen === bg[0] || !feat || party.playing || !['lobby', 'results', 'final'].includes(h.phase)) return;
  Brag.add({ feat, pid, name: esc(h.names[pid]), cat: h.cats[pid], look: h.looks?.[pid], crown: crownsOf(pid), others: h.seats.length > 1, mood, seat: p => app.querySelector(`[data-pid="${p}"] .cat`) });
}
function reacted(pid, rx) {
  if (!Array.isArray(rx) || !Emote.known(rx[0])) return;
  const seen = (party.rx ||= {})[pid]; party.rx[pid] = rx[1];
  if (seen === rx[1] || (seen === undefined && rx[1] > 1)) return;
  const seat = app.querySelector(`[data-pid="${pid}"]`); if (!seat) return;
  const cat = party.h.cats[pid], el = $('.cat', seat), [x, y] = Fx.mid(el || seat);
  const r = Emote.all[rx[0]]; mood(el, r.mood, 2200); if (el && r.paws) { el.dataset.paws = r.paws; clearTimeout(el.pawsOff); el.pawsOff = setTimeout(() => { delete el.dataset.paws; }, 2200); }
  Sound.play(r.sound || rx[0], cat); Emote.fly(rx[0], x, y - 30, cat, party.h.looks?.[pid], party.playing);
}
// Someone who won the last party they played wears a crown. It gets finer with each win in a row.
const tables = () => Store.all().filter(r => r.kind === 'table');
const crownsOf = pid => Core.winsInARow(tables(), party.h.names[pid] || '', pid);
const seat = (pid, extra = '') => { const { h } = party; return `<div class="seat ${h.teams ? 'side' + sideOf(h, pid) : ''}" data-pid="${pid}" style="--c:${h.teams ? teams[sideOf(h, pid)].color : Art.at(h.cats[pid]).scarf}"><div class="cushion"></div>${Art.cat(h.cats[pid], 'idle', crownsOf(pid), h.looks?.[pid])}<b ${[...h.names[pid]].length > (h.seats.length > 6 ? 8 : 10) ? 'class="longname"' : ''}>${esc(h.names[pid])}</b><span class="n">${extra}</span></div>`; };
function podium(r) {
  const s = [...r].sort((a, b) => b.total - a.total), totals = s.map(x => x.total), top = s.slice(0, 3), rest = s.slice(3);
  const step = x => { const n = Core.place(totals, x.total); return `<div class="step s${n} ${spoolOf(x.look)}" data-pid="${x.pid}">${Art.cat(x.cat, n === 1 ? 'happy' : 'idle', n === 1 && x.total ? Math.max(1, winsOf(x)) : 0, x.look)}<div class="block"><span class="medal">${n}</span><i class="turn"><i></i></i><div class="plate"><span class="sum" aria-label="${plural(x.total, 'point')}">${x.total}</span><b style="--l:${Math.max(4, [...x.name].length)}">${esc(x.name)}</b><span class="wordn">${plural(x.n, 'word')}</span>${sceptres(x.got)}</div></div></div>`; };
  return `<div class="podium ${rest.length ? 'small' : ''}">${[top[1], top[0], top[2]].filter(Boolean).map(step).join('')}</div>${rest.length ? `<div class="crowd rest">${rest.map(x => `<div data-pid="${x.pid}">${Art.cat(x.cat, 'idle', 0, x.look)}<div><b>${esc(x.name)}</b><br><span class="nw">${plural(x.total, 'point')}</span><br><small class="nw">${plural(x.n, 'word')}</small>${sceptres(x.got)}</div></div>`).join('')}</div>` : ''}`;
}
// What to play: three cards, then one line of choices that turn like a wheel, so that a TV remote has few stops.
const lengths = { 60: '1 min', 90: '1 min 30', 120: '2 min', 180: '3 min' };
function options(h) {
  const way = h.coop ? 'coop' : h.teams ? 'true' : 'false', here = h.seats.map(p => h.cats[p]), all = [...here, ...Art.order.filter(i => !here.includes(i))], some = (...l) => l.map(i => Art.cat(all[i], 'happy', 0, h.looks?.[h.seats[i]])).join('');
  const turn = (title, key, value, list) => { const at = Math.max(0, list.findIndex(([v]) => String(v) === String(value))), go = d => { const [v, l] = list[(at + d + list.length) % list.length]; return `<button data-v="${v}" data-turn="${d}" aria-label="${title}: ${l}">${d < 0 ? '◀' : '▶'}</button>`; }; return `<div class="wheel"><small>${title}</small><div data-seg="${key}">${go(-1)}<b>${list[at][1]}</b>${go(1)}</div></div>`; };
  const yes = [[false, T('No')], [true, T('Yes')]], card = (v, k, cats, name, says) => `<button data-v="${v}" style="--k:${k}" aria-pressed="${way === v}"><span class="troupe">${cats}</span><b>${name}</b><small>${says}</small></button>`;
  return `<h1>${T('What shall we play?')}</h1><div class="gamecards" data-seg="teams" role="group" aria-label="${T('Way to play')}">${card('false', '#d9604c', some(0, 1), T('Everyone alone'), T('Most points wins'))}${card('true', '#6f64c4', `${some(0, 2)}<em>VS</em>${some(1, 3)}`, T('Two teams'), T('Teammates add up their points'))}${card('coop', '#2f8a70', some(2, 0, 1), T('Together'), T('All against the clock'))}</div>
    <div class="panel wheels">${h.coop ? '' : turn(T('Rounds'), 'rounds', h.rounds, [1, 3, 5, 7].map(n => [n, n]))}${turn(T('Time'), 'secs', h.secs, Object.entries(lengths))}${turn(T('Board'), 'size', h.size, [[4, '4 × 4'], [5, '5 × 5']])}${h.coop ? '' : turn(T('Combat mode'), 'fight', !!h.fight, yes)}${party.more ? `${turn(T('Language'), 'lang', lang, [['en', 'English'], ['fr', 'Français']])}${h.coop ? '' : turn(T('Shared words'), 'strike', !!h.strike, [[false, T('They count')], [true, T('No points')]])}${h.fight && !h.coop ? '' : turn(T('Special rounds'), 'extra', !!h.extra, yes)}${Net.tv ? '' : turn(T('This screen'), 'playing', !!party.playing, [[false, T('Only shows')], [true, T('Plays too')]])}${party.playing ? `<label class="wheel"><small>${T('Your name')}</small><input type="text" id="hostname" maxlength="14" value="${esc(me.name)}"></label>` : ''}` : ''}</div>
    <div class="bar"><button class="btn line" data-act="tune">${T('Back')}</button><button class="btn hot huge" data-act="next" ${h.seats.length ? '' : 'disabled'}>${h.seats.length ? T('Let’s go!') : T('Waiting for players')}</button><button class="btn line" data-act="more">${party.more ? T('Fewer options') : T('More options')}</button></div>`;
}
const plan = h => [...(h.coop ? [] : [plural(h.rounds, 'round')]), { 60: '1 min', 90: '1½ min', 120: '2 min', 180: '3 min' }[h.secs] || mmss(h.secs), `${h.size} × ${h.size}`, h.lang === 'fr' ? 'Français' : 'English', ...(h.coop ? [T('Everyone together')] : h.teams ? [T('Two teams')] : []), ...(h.fight && !h.coop ? [T('Combat mode')] : h.extra && (h.coop || h.rounds > 1) ? [T('Special rounds')] : []), ...(h.strike && !h.coop ? [T('Shared words: no points')] : [])];
// Between rounds the finest words that nobody found are traced on the board, one after the other.
function missedShow(box, list, letters, size) {
  if (!box || !list.length) return;
  const svg = $('.board', box), say = $('.missedword', box), l = Core.lang(); let i = 0;
  const one = () => {
    if (!box.isConnected) return;
    const w = list[i++ % list.length], path = Core.pathFor(letters, size, w); let n = 0;
    say.style.setProperty('--wide', Math.max(6, w.length)); say.innerHTML = `<h3>${T('Longest words')}</h3><div class="slot"></div><p class="means"></p>`;
    const step = () => { if (!box.isConnected) return; if (n < path.length && !Fx.still.matches) { trace(svg, path.slice(0, ++n), size); if (i <= list.length) Sound.play('letter', n - 1); return setTimeout(step, 210); } trace(svg, path, size); $('.slot', say).innerHTML = pop(Core.show(w).toUpperCase(), 'good'); let stay = 2600; const at = say.lastElementChild; meaningOf(w, l).then(([m]) => { if (m && at.isConnected) { at.textContent = m[2]; stay = 6000; } }).catch(() => {}).finally(() => setTimeout(() => { if (!box.isConnected) return; trace(svg, [], size); setTimeout(one, 350); }, stay)); };
    step();
  };
  setTimeout(one, 1200);
}
function hostPaint() {
  const { h } = party, over = h.phase === 'play' && Date.now() >= h.until, ms = Math.max(0, (h.until || 0) + (over ? overtime(h) : 0) - Date.now()), left = Math.ceil(ms / 1000);
  if (party.playing && ['count', 'play', 'collect'].includes(h.phase)) { party.painted = ''; return; } // this screen shows the player's view
  const url = Net.pageUrl(), here = players();
  const frame = JSON.stringify([h.phase, h.round, h.seats, h.names, h.cats, h.rounds, h.secs, h.size, h.strike, party.playing, h.lang, party.tune, party.more, h.extra, h.fight, h.teams, h.sides, h.phase === 'count' && h.intro && left > 3, h.coop, h.lives]);
  const moment = { lobby: ['day', 'lobby'], count: ['night', 'none'], play: ['night', 'play'], collect: ['night', 'none'], results: ['party', 'lobby'], tally: ['night', 'play'], reveal: ['night', 'play'], final: ['party', 'results'] }[h.phase], at = party;
  if (party.painted !== frame || view !== 'host') {
    if (veiled(moment[0], 'host', () => { if (party === at) hostPaint(); })) return;
    Core.use(h.lang);
    const news = party.shown !== `${h.phase}:${h.round}`; party.shown = `${h.phase}:${h.round}`;
    party.painted = frame; view = 'host'; if (news && h.phase === 'lobby') Brag.reset();
    scene(...moment);
    // During a round the players sit on both sides of the board; a team keeps its side.
    const all = lineUp(h), cut = h.teams && bothSides(h) ? all.filter(p => !sideOf(h, p)).length : Math.ceil(all.length / 2), wing = l => `<div class="wing w${l.length}">${l.map(p => seat(p)).join('')}</div>`;
    const couch = h.phase === 'play' ? `<div class="couch wings">${wing(all.slice(0, cut))}${wing(all.slice(cut))}</div>` : `<div class="couch">${lineUp(h).map((p, i, all) => (h.teams && i && sideOf(h, p) !== sideOf(h, all[i - 1]) ? '<div class="gap"></div>' : '') + seat(p)).join('')}${h.phase === 'lobby' && !h.seats.length ? Array.from({ length: 5 }, () => '<div class="seat empty"><div class="cushion"></div></div>').join('') : ''}</div>`;
    const words = () => [...new Set((party.valid || []).flat())].sort(byValue);
    if (h.phase === 'tally' && !show) startShow((duel(h) ? teamRows() : rows()).map(p => ({ ...p, got: p.got - (h.best.includes(p.pid) ? 1 : 0) })), (h.log || []).filter(x => x[3] === h.round), h.lang, hostNext, { maps: h.maps, kind: 'round', title: () => roundLine(h) });
    if (h.phase === 'reveal' && !show) { const all = duel(h) ? teamRows() : rows(), open = all.length < 2, told = h.told || []; startShow(all, (h.log || []).filter(x => !told.includes(x[3])), h.lang, hostNext, open ? { maps: h.maps } : { maps: h.maps, kind: 'last', title: () => told.length ? T('The big reveal') : T('The scores stay secret') }); }
    if (show && !show.held) { show.held = true; holdScreen(show.ready); }
    if (news && h.phase === 'count') warmUp();
    app.innerHTML = `<div class="tv at-${h.phase} ${party.tune ? party.more ? 'tuning full' : 'tuning' : ''}">${{
      lobby: () => party.tune ? options(h) : `<div class="lobbytop invite"><div class="ticket">${url ? `<div class="qr">${qr(url + '#join-' + party.code)}</div>` : ''}<div><h1>${T('Join the party')}</h1><p>${url ? T('Scan with your phone, or open Tangle and enter') : T('Open Tangle on your phone and enter')}</p><div class="big roomcode" style="--len:${codeWide(party.code)}">${[...party.code.toUpperCase()].map(c => `<span>${c}</span>`).join('')}</div><p class="soft">${Net.needsAccount ? T('Each phone needs a Claude sign-in and an invitation to this page.') : esc(url)}</p><div class="row aid"><button class="btn line" data-act="full">${T('Full screen')}</button>${Net.site && window.Remote?.direct ? `<button class="btn line" data-act="direct">${T('A phone can’t connect?')}</button>` : ''}</div></div></div>
        <div class="panel plan"><h3>${T('This party')}</h3><ul>${plan(h).map(x => `<li>${x}</li>`).join('')}</ul><div class="row duo"><button class="btn line" data-act="tune">${T('Change')}</button><button class="btn line" data-act="leave">${T('End party')}</button></div><button class="btn hot huge" data-act="next" ${h.seats.length ? '' : 'disabled'}>${!h.seats.length ? T('Waiting for players') : T('Start with {0}', plural(h.seats.length, 'player'))}</button></div></div>${couch}`,
      count: () => h.coop && h.intro && left > 3 ? `<div class="stack center announce"><h2>${roundLine(h)}</h2><h1 class="slam huge1 ${h.special ? 'sp-' + h.special : 'sp-coop'}">${T('{0} together', plural(h.goal, 'point'))}</h1><p>${h.special ? T(specials[h.special].long) : T('Each word counts once, whoever finds it.')}</p>${Coop.balls(h.lives)}</div>${couch}` : h.special && h.intro && left > 3 ? `<div class="stack center announce"><h2>${roundLine(h)}</h2><h1 class="slam huge1 sp-${h.special}">${T(specials[h.special].name)}</h1><p>${T(specials[h.special].long)}</p>${h.special === 'fight' ? `<div class="powers" aria-hidden="true">${['spin', 'fog', 'shield', 'golden', 'time'].map((k, i) => `<i class="${i < 2 ? 'bad' : ''}">${Art.power(k)}</i>`).join('')}</div>` : ''}</div>${couch}` : `<div class="stack center"><div class="panel banner"><b>${roundLine(h)}</b><small>${T('{0}, words of 3 letters and more', lengths[h.secs] || mmss(h.secs))}</small></div><div class="countball"><svg viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg><div class="big count" id="tick"></div></div></div>${couch}`,
      play: () => `<div class="stage">${board(h.letters, h.size, [], news ? 'deal' : '', h.gold)}<div class="stagetime"><p>${h.special ? T(specials[h.special].name) : roundLine(h)}${h.coop || h.rounds < 2 ? '' : `<span class="pips" aria-hidden="true">${Array.from({ length: h.rounds }, (_, i) => `<i class="${i < h.round ? 'on' : ''}"></i>`).join('')}</span>`}</p><div class="timer giant" id="timer">${woolRing()}<div class="big clock" id="tick"></div></div>${h.special === 'fight' && !h.coop ? '<div class="fightsay" aria-live="polite"></div>' : ''}${h.coop ? `<div class="colevel hang ${h.seats.length > 4 ? 'slim' : ''}" id="colevel">${Coop.balls(h.lives)}<div class="cowrap" data-have="${h.have}">${Coop.tally(h.have, h.goal)}${coopScarf(h, 'down')}</div></div>` : ''}</div></div>${couch}`,
      collect: () => `<div class="stack center"><h1 class="slam huge1">${h.coop && h.have >= h.goal ? T('Goal reached!') : T('Time’s up!')}</h1><p>${T('Untangling everyone’s words')}</p></div>${couch}`,
      results: () => `<div class="wrapup ${h.coop ? 'coopend' : 'page'} ${(h.awards || []).length ? '' : 'bare'}"><div class="missedbox">${board(h.letters, h.size, [], '', h.gold)}<div class="missedword"></div></div><div class="stack">${h.coop ? '' : `<p>${roundLine(h)}</p>`}${h.coop ? coopResults(h) : `<h1 class="slam">${h.round >= h.rounds ? T('That was the last round') : T('{0} found around the table', plural(words().length, 'word'))}</h1>`}${(h.awards || []).length ? `<ul class="awards">${h.awards.map((a, i) => `<li style="--i:${i};--c:${Art.at(h.cats[a.pid]).scarf}">${Art.head(h.cats[a.pid], 'happy', h.looks?.[a.pid])}<span><b>${T(a.title)}</b>${esc(h.names[a.pid])}, ${T(a.text, a.n)}</span></li>`).join('')}</ul>` : ''}${h.coop ? '' : `<p class="soft hint">${T(h.seats.length < 2 ? 'Scores stay secret until the big reveal.' : h.round >= h.rounds ? h.rounds > 1 ? 'Who wins the party? Drum roll, please!' : 'This round’s points stay secret until the end.' : 'Who is ahead? That stays secret until the end.')}</p>`}<div class="row"><button class="btn hot huge" data-act="next">${h.coop ? goWord(h) : h.round >= h.rounds ? T(h.rounds > 1 && h.seats.length > 1 ? 'The big reveal' : 'Reveal the scores') : T('Next round')}</button>${h.coop && h.lives ? `<button class="btn line" data-act="co-stop">${T('Stop here')}</button>` : ''}<button class="btn line" data-act="leave">${T('End party')}</button></div></div></div>${couch}`,
      tally: () => show ? show.html() : '', reveal: () => show ? show.html() : '',
      final: () => { const r = rows(); return `<div class="stack center ${h.coop ? '' : 'finale'}">${h.coop ? coopFinal(h) : duel(h) ? teamFinal() : winner(r) + podium(r)}<div class="row"><button class="btn hot huge" data-act="next">${T('Play again')}</button><button class="btn line" data-go="stats">${T('Statistics')}</button><button class="btn line" data-act="leave">${T('End party')}</button></div></div>`; },
    }[h.phase]()}</div>`;
    sides(h.phase === 'count');
    if (news && h.phase === 'play') h.letters.forEach((_, i) => setTimeout(() => Sound.play('deal', i), i * 38));
    if (news && h.phase === 'play' && !h.coop) { // the count gets ready while everybody searches
      const last = h.round >= h.rounds, at = party, r = h.round, key = [document.body.dataset.scene, document.body.dataset.place, lineUp(h).join(), last, innerWidth, innerHeight, window.Knit?.age || 0].join('|');
      if (at.rehearsed !== key) setTimeout(() => { if (party === at && h.phase === 'play' && h.round === r) { at.rehearsed = key; rehearse(duel(h) ? teamRows() : rows(), h.maps[h.round], h.lang, () => roundLine(h), last && (duel(h) ? 2 : h.seats.length) > 1); } }, Math.min(14500, h.secs * 250)); // after the TV has told how smooth the round is
    }
    if (news && h.phase === 'collect') app.querySelectorAll('.cat').forEach(c => mood(c, 'shock', 1800));
    if (news && h.phase === 'final') { cheer(); if (h.coop) {} else if (duel(h)) duelCheer(); else passCrown(rows()); }
    if (h.phase === 'results') { const got = new Set(words()); missedShow($('.missedbox'), Core.suggest(h.letters, h.size).filter(w => !got.has(w)).sort(byValue).slice(0, 5), h.letters, h.size); if (news && h.coop) h.seats.forEach((p, i) => setTimeout(() => { if (app.querySelector('.coparts')) { Sound.play('join', h.cats[p]); mood($(`.seat[data-pid="${p}"] .cat`), 'love', 1400); } }, 900 + i * 450)); if (news) h.awards?.forEach((a, i) => setTimeout(() => { if (app.querySelector('.awards')) { Sound.play('join', h.cats[a.pid]); mood($(`.seat[data-pid="${a.pid}"] .cat`), 'love', 1600); } }, 900 + i * 900)); }
    if (news && h.phase === 'count' && h.special) { Sound.play('fanfare'); Fx.confetti(50); app.querySelectorAll('.seat .cat').forEach(c => mood(c, 'love', 2500)); }
  }
  const tick = $('#tick');
  if (tick) {
    const count = h.phase === 'count', t = count ? left > 3 ? '' : String(left || T('Go')) : clockText(left);
    if (tick.textContent !== t) {
      tick.textContent = t;
      if (count) { Sound.play('count'); Fx.anim($('.countball'), [{ transform: 'scale(.5) rotate(-25deg)' }, { transform: 'none' }], { duration: 480 }); }
      else if (left && left <= 10) { Sound.play('tick', left); Fx.anim($('#timer'), [{ transform: 'scale(1.12)' }, { transform: 'none' }]); }
    }
    if (!count && $('#timer')) { $('#timer').style.setProperty('--left', Math.min(1, ms / 1000 / h.secs).toFixed(3)); $('#timer').classList.toggle('late', left <= 10); document.body.classList.toggle('hurry', left <= 10 && left > 0); Sound.heat(left <= 10 ? 2 : left <= h.secs / 2 ? 1 : 0); if (h.phase === 'play' && !over) Sound.rush(ms / 1000); cast.tick(`${party.code}:${h.t0}:${h.round}`, left); if (over && !$('.stagetime.over')) { $('.stagetime').classList.add('over'); $('.stagetime>p').innerHTML = T('Extra time: {0}', h.seats.filter(p => h.more?.[p]).map(p => esc(h.names[p])).join(', ')); Sound.play('go'); } }
  }
  if (h.coop && h.phase === 'play' && $('.cowrap') && $('.cowrap').dataset.have !== String(h.have)) { const was = +$('.cowrap').dataset.have || 0; $('.cowrap').dataset.have = h.have; $('.cowrap').innerHTML = Coop.tally(h.have, h.goal) + coopScarf(h, 'down'); Fx.anim($('.cowrap .cotally'), [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 260 }); Fx.anim($('.cowrap .knit'), [{ transform: `scaleY(${Math.min(1, Math.min(was, h.goal) / Math.max(1, Math.min(h.have, h.goal))).toFixed(3)})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' }); }
  if (h.special === 'fight') paintBadges();
  if (!tick && !show) cast.mill(h.phase);
  const counted = h.coop || (h.told || []).includes(h.round); // how many words each player has is a secret until the round has been counted
  app.querySelectorAll('.seat[data-pid]').forEach(el => {
    const on = here.has(el.dataset.pid), n = (party.words[el.dataset.pid] || []).length, t = !on && h.phase !== 'results' ? T('Away') : h.phase === 'play' ? counted ? plural(n, 'word') : '' : on && VERSION && ['lobby', 'results'].includes(h.phase) && el.dataset.pid !== me.pid && here.get(el.dataset.pid).v !== VERSION ? T('Reopen Tangle!') : h.phase === 'lobby' ? T('Ready') : h.phase === 'results' && counted && !h.coop ? plural(h.res[el.dataset.pid]?.n || 0, 'word') : '';
    el.classList.toggle('away', !on); el.classList.toggle('ready', on && t === T('Ready'));
    if (h.coop && h.phase === 'play' && on) { const [pts, w] = shareOf(h)[h.seats.indexOf(el.dataset.pid)] || [0, 0], c = `${pts} ${ptsOf(pts)}<small>${plural(w, 'word')}</small>`; if (el.dataset.n !== c) { el.dataset.n = c; $('.n', el).innerHTML = c; } return; }
    delete el.dataset.n; if ($('.n', el).textContent !== t) $('.n', el).textContent = t;
  });
}
