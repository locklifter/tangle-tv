// What the big screen of a party shows.
/* ---------- Wool fight: on the big screen ---------- */
// The pennant on the right: who, does what, to whom. A help says what they get.
const fightSays = { knots: ['ties up'], fog: ['fogs up'], cat: ['naps on'], spin: ['spins'], time: ['wins', '5 seconds'], golden: ['has a', 'golden word'], shield: ['takes a', 'shield'], blocks: ['blocks'] };
function fightSay(kind, who, whom) {
  const el = $('.fightsay'), [verb, what] = fightSays[kind], lines = [who, T(verb), T('{0}!', whom || T(what))]; if (!el) return;
  el.textContent = lines.join(' '); table?.fight?.say(lines, !Fight.tricks.includes(kind));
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
const clearScene = () => { const el = $('.fightsay'); if (el) el.textContent = ''; table?.fight?.clear(); };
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
// A trick lands: its badge comes when the ball does, even if the scene has to wait for another one.
function throwWool(hit) {
  const { to, kind, blocked } = hit, until = Date.now() + 800 + Fight.lasts[kind] * 1000;
  if (!blocked) setTimeout(() => { if (party?.h) { (party.under ||= {})[to] = { kind, until }; paintBadges(); } }, Fx.still.matches ? 0 : 800);
  stageScene(() => playThrow(hit), 1900);
}
// A ball of wool runs from one companion to the other, and lands on their head or bounces off their shield.
function playThrow({ to, from, kind, blocked }) {
  const { h } = party, cat = p => app.querySelector(`.seat[data-pid="${p}"] .cat`); if (!cat(from) || !cat(to) || !table?.fight) return; const names = [h.names[from], h.names[to]].map(n => n || T('Player'));
  mood(cat(from), 'laugh', 3000); Sound.play('shout', langOf(h), Math.floor(Math.random() * 60), h.cats[from]); if (blocked) fightSay('blocks', names[1], names[0]); else fightSay(kind, ...names);
  table.fight.wool(from, to, blocked, (x, y) => {
    const c = cat(to); if (!c) return;
    if (blocked) { setTimeout(() => Sound.play('shout', langOf(h), Math.floor(Math.random() * 60), h.cats[to], true), 250); Sound.play('pounce', h.cats[to], 2); mood(c, 'laugh', 1800); return Fx.burst(x, y - 20, 22, ['#6f83ee', '#ffd24a', '#ffffff'], ['star'], 1); }
    mood(c, 'shock', 2300); Fx.shake(c); Sound.play('bonk'); setTimeout(() => Sound.play('shock', h.cats[to]), 180); Fx.burst(x, y - 20, 14, ['#e8745e', '#ffc9b8', '#fffaf0'], ['pom', 'scrap'], .8);
  });
}
// Beside each companion: the trick they are under, and their shield.
function paintBadges() {
  const { h, ref } = party, on = h.special === 'fight' && h.phase === 'play'; if (!table) return;
  for (const p of h.seats) { const u = party.under?.[p]; table.troupe.badges(p, !on ? [] : [ref?.shield[p] && 'shield', u?.until > Date.now() && u.kind].filter(Boolean)); }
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
  const cat = party.h.cats[pid], r = Emote.all[rx[0]], el = app.querySelector(`[data-pid="${pid}"] .cat`), ink = Fx.ink || show?.draw; if (!el && !show) return;
  if (el) { mood(el, r.mood, 2200); if (r.paws) cast.pose(el, r.paws, 2200); } Sound.play(r.sound || rx[0], cat);
  // A drawn screen knows where its companions are: the page under it does not. While the count or the podium is still opening, there is nowhere to take off from.
  if (ink) return ink.emote(rx[0], pid); if (show || !el) return; const [x, y] = Fx.mid(el); Emote.fly(rx[0], x, y - 30, cat, party.h.looks?.[pid], party.playing);
}
// Someone who won the last party they played wears a crown. It gets finer with each win in a row.
const tables = () => Store.all().filter(r => r.kind === 'table');
const crownsOf = pid => Core.winsInARow(tables(), party.h.names[pid] || '', pid);
const seat = (pid, extra = '') => { const { h } = party; return `<div class="seat ${h.teams ? 'side' + sideOf(h, pid) : ''}" data-pid="${pid}" style="--c:${h.teams ? teams[sideOf(h, pid)].color : Art.at(h.cats[pid]).scarf}"><div class="cushion"></div>${Art.cat(h.cats[pid], 'idle', crownsOf(pid), h.looks?.[pid])}<b ${[...h.names[pid]].length > (h.seats.length > 6 ? 8 : 10) ? 'class="longname"' : ''}>${esc(h.names[pid])}</b><span class="n">${extra}</span></div>`; };
// What to play: three cards, then one line of choices that turn like a wheel, so that a TV remote has few stops.
const lengths = { 60: '1 min', 90: '1 min 30', 120: '2 min', 180: '3 min' };
function optionsOf(h) {
  const way = h.coop ? 2 : h.teams ? 1 : 0, here = h.seats.map(p => h.cats[p]), all = [...here, ...Art.order.filter(i => !here.includes(i))], some = (...l) => l.map(i => [all[i], h.looks?.[h.seats[i]] || null]), yes = [[false, T('No')], [true, T('Yes')]], versus = !h.coop;
  // on: whether this wheel is there. Its list goes round.
  const wheels = [[versus, 'rounds', T('Rounds'), h.rounds, [1, 3, 5, 7].map(n => [n, String(n)])], [true, 'secs', T('Time'), h.secs, Object.entries(lengths)], [true, 'size', T('Board'), h.size, [[4, '4 × 4'], [5, '5 × 5']]], [versus, 'fight', T('Combat mode'), !!h.fight, yes],
    ...(party.more ? [[true, 'lang', T('Language'), lang, [['en', 'English'], ['fr', 'Français']]], [versus, 'strike', T('Shared words'), !!h.strike, [[false, T('They count')], [true, T('No points')]]], [versus, 'gifts', T('Bonuses'), h.gifts !== false, yes], [!h.fight || h.coop, 'extra', T('Special rounds'), !!h.extra, yes], [!Net.tv, 'playing', T('This screen'), !!party.playing, [[false, T('Only shows')], [true, T('Plays too')]]]] : [])]
    .filter(([on]) => on).map(([, key, title, value, list]) => { const at = Math.max(0, list.findIndex(([v]) => String(v) === String(value))), by = d => list[(at + d + list.length) % list.length]; return { key, title, text: list[at][1], sides: [[-1, ...by(-1)], [1, ...by(1)]] }; });
  return { kind: 'options', seats: [], full: !!party.more, title: T('What shall we play?'), ways: [[T('Everyone alone'), T('Most points wins'), some(0, 1)], [T('Two teams'), T('Teammates add up their points'), some(0, 2, 1, 3), true], [T('Together'), T('All against the clock'), some(2, 0, 1)]].map(([name, say, cats, vs], i) => ({ name, say, cats, vs: !!vs, on: i === way })),
    wheels, name: party.more && party.playing ? T('Your name') : '', back: T('Back'), go: h.seats.length ? T('Let’s go!') : T('Waiting for players'), off: !h.seats.length, more: party.more ? T('Fewer options') : T('More options') };
}
// The page under it (options.js draws it): the real buttons, and the field for a name.
function optionsPage(h) {
  const m = optionsOf(h); return `<div class="hall options"><h1>${m.title}</h1><div class="gamecards" data-seg="teams" role="group" aria-label="${T('Way to play')}">${m.ways.map((w, i) => `<button data-v="${['false', 'true', 'coop'][i]}" data-at="way${i}" aria-pressed="${w.on}"><b>${w.name}</b> <small>${w.say}</small></button>`).join('')}</div>
    <div class="wheels">${m.wheels.map(w => `<div class="wheel" data-seg="${w.key}"><p>${w.title}: <b>${w.text}</b></p>${w.sides.map(([d, v, l]) => `<button data-v="${v}" data-turn="${d}" data-at="${w.key}${d}" aria-label="${w.title}: ${l}"></button>`).join('')}</div>`).join('')}${m.name ? `<input type="text" id="hostname" data-at="name" aria-label="${m.name}" maxlength="14" value="${esc(me.name)}">` : ''}</div>
    <div class="bar"><button class="btn line" data-act="tune" data-at="back">${m.back}</button><button class="btn hot huge" data-act="next" data-at="next" ${m.off ? 'disabled' : ''}>${m.go}</button><button class="btn line" data-act="more" data-at="more">${m.more}</button></div></div>`;
}
const plan = h => [...(h.coop ? [] : [plural(h.rounds, 'round')]), { 60: '1 min', 90: '1½ min', 120: '2 min', 180: '3 min' }[h.secs] || mmss(h.secs), `${h.size} × ${h.size}`, h.lang === 'fr' ? 'Français' : 'English', ...(h.coop ? [T('Everyone together')] : h.teams ? [T('Two teams')] : []), ...(h.fight && !h.coop ? [T('Combat mode')] : h.extra && (h.coop || h.rounds > 1) ? [T('Special rounds')] : []), ...(h.strike && !h.coop ? [T('Shared words: no points')] : []), ...(h.gifts === false && !h.coop ? [T('No bonuses')] : [])];
/* ---------- What is drawn ---------- */
// front: the lobby (hall.js), the round (table.js) or the count that is on view. Its page may be gone already: it stays until the next drawing goes on with its
// stage, so that the room is never empty in between.
let front = null, hall = null, hallTurn = 0;
const dropped = d => { if (d && Fx.ink === d.ink) Fx.ink = null; if (d && d === table) table = null; if (d && d === hall) hall = null; };
const takeStage = async () => { await (drapes?.shut || 0); const d = front; front = null; dropped(d); return d?.give(); };
const leaveStage = () => { const d = front; if (!d || d.box?.isConnected) return; front = null; dropped(d); d.close(); };
new MutationObserver(() => {
  const d = front; if (!d || d.box?.isConnected || $('.round,.hall', app)) return; dropped(d); if (show && !show.draw) return; // the count is getting ready: it takes the stage
  front = null; queueMicrotask(() => drapes?.shut ? drapes.shut.then(() => d.close()) : d.rest ? d.rest() : d.close());
}).observe(app, { childList: true });
// A companion on the page: where it is, for what flies up to it, and its name for a screen reader.
const ghost = (h, p) => `<div class="seat ${h.teams ? 'side' + sideOf(h, p) : ''}" data-pid="${p}" style="--c:${ofTeam(h, p)}"><i class="cat" data-mood="idle"><i class="head"></i>${crownsOf(p) ? '<i class="crownart"></i>' : ''}${h.looks?.[p]?.some(Boolean) ? '<i class="worn"></i>' : ''}</i><b>${esc(h.names[p])}</b> <span class="n"></span></div>`;
/* ---------- The front page, the lobby and the count-down: the drawing (hall.js) ---------- */
const lobbySay = url => url ? T('Scan with your phone, or open Tangle and enter') : T('Open Tangle on your phone and enter'), aids = () => [...(Net.tv ? [] : [['full', T('Full screen')]]), ...(Net.site && window.Remote?.direct ? [['direct', T('A phone can’t connect?')]] : [])], startText = h => h.seats.length ? T('Start with {0}', plural(h.seats.length, 'player')) : T('Waiting for players');
// What a count-down shows before its last three seconds, when there is something to say about the round.
const announced = h => !h.intro || !(h.coop || h.special) ? null : { over: roundLine(h), text: h.coop ? T('{0} together', plural(h.goal, 'point')) : T(specials[h.special].name), say: h.special ? T(specials[h.special].long) : T('Each word counts once, whoever finds it.'), tone: h.special || 'coop', powers: h.special === 'fight' && !h.coop ? ['spin', 'fog', 'shield', 'golden', 'time'] : null, ...(h.coop ? { lives: h.lives } : {}) };
const countSay = h => T('{0}, words of 3 letters and more', lengths[h.secs] || mmss(h.secs));
function hallOf(h, intro) {
  const seats = lineUp(h).map(p => ({ pid: p, name: h.names[p] || T('Player'), cat: h.cats[p], look: h.looks?.[p], wins: crownsOf(p), c: ofTeam(h, p), side: h.teams ? sideOf(h, p) : 0, ink: h.teams ? ['#a86400', '#3f49b8'][sideOf(h, p)] : undefined })), url = Net.pageUrl();
  if (h.phase === 'lobby' && party.tune) return optionsOf(h);
  if (h.phase === 'lobby') return { kind: 'lobby', seats, title: T('Join the party'), say: lobbySay(url), code: party.code, url: url || '', site: Net.needsAccount ? T('Each phone needs a Claude sign-in and an invitation to this page.') : url || '', aid: aids().map(a => a[1]), plan: plan(h), tune: T('Change'), leave: T('End party'), go: startText(h) };
  if (h.phase === 'final') return togetherOf(h, seats); if (h.phase === 'results') return h.coop ? levelOf(h, seats) : recapOf(h, seats);
  return intro && announced(h) ? { kind: 'announce', seats, ...announced(h) } : { kind: 'count', seats, title: roundLine(h), say: countSay(h), go: T('Go') };
}
// Between two rounds (recap.js). The words: the finest that nobody found or, when nothing was missed, the finest that were.
const foundNow = () => [...new Set((party.valid || []).flat())].sort(byValue);
const recapSays = h => ({ title: h.round >= h.rounds ? T('That was the last round') : T('{0} found around the table', plural(foundNow().length, 'word')), go: h.round >= h.rounds ? T(h.rounds > 1 && h.seats.length > 1 ? 'The big reveal' : 'Reveal the scores') : T('Next round'), leave: T('End party') });
const toldWords = h => { const found = foundNow(), got = new Set(found), missed = Core.suggest(h.letters, h.size).filter(w => !got.has(w)).sort(byValue); return (missed.length ? missed : found).slice(0, 5).map(w => ({ w, say: Core.show(w).toUpperCase(), path: Core.pathFor(h.letters, h.size, w) })); };
function recapOf(h, seats) {
  return { kind: 'recap', seats, ...recapSays(h), letters: [...h.letters], size: h.size, gold: h.gold, head: T('Longest words'), words: toldWords(h), awards: (h.awards || []).map(a => ({ pid: a.pid, cat: h.cats[a.pid], look: h.looks?.[a.pid], title: T(a.title), text: `${h.names[a.pid]}, ${T(a.text, a.n)}` })), digits: `0123456789${plural(1, 'word')}${plural(2, 'word')}${T('Away')}${T('Reopen Tangle!')}` };
}
// The end of a level, and of a party, played together (together.js).
const levelSays = h => ({ title: levelTitle(h), note: levelNote(h), go: goWord(h), stop: h.lives ? T('Stop here') : '', leave: T('End party') });
const levelOf = (h, seats) => ({ kind: 'level', seats, ...levelSays(h), letters: [...h.letters], size: h.size, gold: h.gold, head: T('Longest words'), words: toldWords(h), ...coopOf(h), cards: partsOf(h), digits: `0123456789 ${ptsOf(1)}${ptsOf(2)}${plural(1, 'word')}${plural(2, 'word')}${T('Away')}${T('Reopen Tangle!')}` });
const togetherSays = h => ({ title: endTitle(h), note: endNote(h), go: T('Play again'), stats: T('Statistics'), leave: T('End party') });
const togetherOf = (h, seats) => ({ kind: 'together', seats: seats.map(s => ({ ...s, mood: 'love' })), ...togetherSays(h), counts: Object.fromEntries(h.seats.map(p => [p, plural(wordsOf(h, p), 'word')])), digits: `0123456789 ${plural(1, 'word')}${plural(2, 'word')}${T('Away')}` });
const atButton = (act, at, text, hot, go) => `<button class="btn ${hot ? 'hot huge' : 'line'}" data-${go ? 'go' : 'act'}="${act}" data-at="${at}">${text}</button>`;
const levelPage = (h, ghosts) => { const s = levelSays(h); return `<div class="hall recap level wrapup"><h1>${s.title}</h1><p>${T('{0} of 3 balls of wool left', h.lives)}</p><p>${h.have || 0} / ${h.goal || 1}</p>${s.note ? `<p>${s.note}</p>` : ''}<ul class="parts">${partsOf(h).map(c => `<li><b>${esc(c.name)}</b> ${c.pts} ${c.unit}, ${c.count}${c.fact ? `. ${c.fact} ${c.word}` : ''}</li>`).join('')}</ul><p class="missedword">${T('Longest words')}: <span class="slot"></span> <span class="means"></span></p>${atButton('next', 'next', s.go, true)}${s.stop ? atButton('co-stop', 'stop', s.stop) : ''}${atButton('leave', 'leave', s.leave)}${ghosts}</div>`; };
const togetherPage = (h, ghosts) => { const s = togetherSays(h); return `<div class="hall recap together wrapup"><h1>${s.title}</h1>${s.note ? `<p>${s.note}</p>` : ''}<ul>${h.seats.map(p => `<li><b>${esc(h.names[p])}</b> ${plural(wordsOf(h, p), 'word')}</li>`).join('')}</ul>${atButton('next', 'next', s.go, true)}${atButton('stats', 'stats', s.stats, false, true)}${atButton('leave', 'leave', s.leave)}${ghosts.replaceAll('data-mood="idle"', 'data-mood="love"')}</div>`; };
// Its story, once it is drawn. news: the page has just come; otherwise it was only drawn again.
function tellRecap(news) {
  const at = party, l = Core.lang(), d = hall, { h } = at; d.begin({ fresh: news, hear: i => Sound.play('letter', i), meaning: w => meaningOf(w, l).then(([m]) => m?.[2] || ''), told: (w, m) => { const p = $('.missedword'); if (p) { $('.slot', p).textContent = w; $('.means', p).textContent = m; } } });
  if (news && h.coop) h.seats.forEach((p, i) => setTimeout(() => { if (party !== at || h.phase !== 'results') return; Sound.play('join', h.cats[p]); mood($(`.seat[data-pid="${p}"] .cat`), 'love', 1400); }, 900 + i * 450));
  if (news && !h.coop) h.awards?.forEach((a, i) => setTimeout(() => { if (party !== at || h.phase !== 'results') return; Sound.play('join', h.cats[a.pid]); mood($(`.seat[data-pid="${a.pid}"] .cat`), 'love', 1600); }, 900 + i * 900));
}
const PORCH = ['door', 'join', 'seek', 'seat'], ALONE = ['sum', 'score'], EVE = ['solopick', 'dayin'], withHall = m => EVE.includes(m.kind) ? drawing('hall.js').then(() => part('porch.js')).then(() => part('before.js')) : m.kind === 'after' ? drawing('troupe.js').then(() => part('hall.js')).then(() => part('porch.js')).then(() => part('endings.js')) : ALONE.includes(m.kind) ? drawing('hall.js').then(() => part('porch.js')).then(() => part('solo.js')) : m.kind === 'house' ? drawing('hall.js').then(() => part('porch.js')).then(() => part('hearth.js')) : ['stats', 'words', 'find'].includes(m.kind) ? drawing('hall.js').then(() => part('porch.js')).then(() => m.end ? part('trail.js') : 0).then(() => part('ledger.js')) : m.kind === 'map' ? drawing('hall.js').then(() => part('porch.js')).then(() => part('trail.js')) : ['shop', 'closet'].includes(m.kind) ? drawing('hall.js').then(() => part('porch.js')).then(() => part('stall.js')).then(() => m.kind === 'closet' ? part('fitting.js') : 0) : PORCH.includes(m.kind) ? drawing('hall.js').then(() => part('porch.js')) : drawing('troupe.js').then(() => part('hall.js')).then(() => ['recap', 'level', 'together'].includes(m.kind) ? part('recap.js') : 0).then(() => ['level', 'together'].includes(m.kind) ? part('together.js') : m.kind === 'options' ? part('options.js') : 0); // a phone's own pages are in porch.js
let stagesLost = 0;
// Draws m, on the stage that is there if there is one. True once it is on view. Asked again for what is already being drawn, it
// waits for that: the light changes with the screen, and on a slow device the second drawing then undid the first (2027-01-01).
function drawHall(m, tries = 0) {
  const box = hallBox(), as = JSON.stringify([m, innerWidth, innerHeight, document.body.dataset.scene, placeNow, Art.skinned(), lang]), now = drawHall.now; if (now && now.as === as && now.box === box && !tries) return now.done;
  const mine = drawHall.now = { as, box }; return mine.done = drawingHall(m, tries).finally(() => { if (drawHall.now === mine) drawHall.now = null; });
}
async function drawingHall(m, tries) {
  const box = hallBox(), at = party; if (!box) return false; const size = innerWidth + 'x' + innerHeight, as = JSON.stringify([m, document.body.dataset.scene, placeNow, Art.skinned(), lang]), mine = ++hallTurn, still = () => mine === hallTurn && party === at && box.isConnected, on = d => { Object.assign(d, { as, size, box }); Fx.ink = d.ink; d.page(box); paintHall(); return true; };
  if (hall && hall.size === size && !hall.S.lost()) { const d = hall; if (d.as === as) return on(d); try { await withHall(m); await (drapes?.shut || 0); return await d.become(m, still) && still() && on(d); } catch (e) { console.warn('hall', e); if (hall === d) { front = null; dropped(d); } d.close(); if (!still()) return false; } } // it could not be drawn there: it is tried again on a stage of its own
  let d = null; const again = () => { if (hall === d) { front = null; dropped(d); d.close(); } if (still()) { if (tries < 3) drawHall(m, tries + 1); } else if (stagesLost++ < 9) againHall(); }; // the stage may have gone on to other pages since: then it is the page of now that is drawn
  try { await withHall(m); d = still() ? await Hall.open(m, { still, from: takeStage, lost: () => { if (hall === d) again(); } }) : null; } catch (e) { console.warn('hall', e); if (still() && tries < 3) { await new Promise(ok => setTimeout(ok, 400)); return drawHall(m, tries + 1); } if (still()) { box.classList.add('bare'); leaveStage(); } }
  if (!d || !still()) { d?.close(); return false; } front = hall = d; on(d); d.show(); return true;
}
// The same with a page that is not drawn before it: it stays in sight until then. paint: puts the new page there.
// While the wardrobe is open it has the stage: what changes under it is drawn once it is closed.
let covered = null; const hallBox = () => $('#closet:not([hidden]) .hall') || $('.hall', app);
function hallPage(paint, model, then) { if ($('#closet').hidden) return showHall(paint, model, then); paint(); covered = { model, then }; }
function showHall(paint, model, then) { let up; const ready = new Promise(ok => { up = ok; }); if (drapes || !front) holdScreen(ready); paint(); hallPage.then = then; hallPage.model = model; drawHall(model()).then(ok => { up(); if (ok) hallDrawn(); }, e => { console.warn('hall', e); up(); }); }
// Something of a phone's page has changed: it is drawn again on the same stage.
const porchAgain = () => { if ($('.hall.porch') && hallPage.model) drawHall(hallPage.model()).then(ok => ok && hallDrawn()); };
// What was to follow, once, whichever drawing got there.
const hallDrawn = () => { const then = hallPage.then; hallPage.then = null; then?.(); };
// What stands under each name, and the number on the ball.
function paintHall() {
  const d = hall, h = party?.h; if (!d?.box.isConnected) return; if (d.m.kind === 'count') d.count($('#tick')?.textContent || ''); if (!h || !d.troupe || d.m.kind === 'home' || d.box.matches('.porch')) return; const here = players();
  for (const p of h.seats) { const s = standing(h, p, here); d.troupe.away(p, !s.on); d.pill(p, s.text, s.ready); }
}
const againHall = () => { clearTimeout(drawHall.t); drawHall.t = setTimeout(() => { if (!$('.hall')) return; if ($('.hall.porch')) porchAgain(); else if (view === 'home') drawHome(); else if (party?.h && (['lobby', 'count', 'results'].includes(party.h.phase) || party.h.coop && party.h.phase === 'final')) { const was = hall?.as; drawHall(hallOf(party.h, $('.hall.announce'))).then(ok => { if (!ok) return; if (party?.h?.phase === 'results' && !hallPage.then && hall.as !== was) tellRecap(false); hallDrawn(); }); } }, 150); };
addEventListener('resize', againHall); new MutationObserver(againHall).observe(document.body, { attributes: true, attributeFilter: ['data-scene', 'data-place'] });
// What stays on the page under the drawing: the real buttons, and what a screen reader tells.
const recapPage = (h, ghosts) => { const s = recapSays(h); return `<div class="hall recap wrapup"><h1>${s.title}</h1><h2>${roundLine(h)}</h2><p>${T(h.seats.length < 2 ? 'Scores stay secret until the big reveal.' : h.round >= h.rounds ? h.rounds > 1 ? 'Who wins the party? Drum roll, please!' : 'This round’s points stay secret until the end.' : 'Who is ahead? That stays secret until the end.')}</p><ul class="awards">${(h.awards || []).map(a => `<li><b>${T(a.title)}</b> ${esc(h.names[a.pid])}, ${T(a.text, a.n)}</li>`).join('')}</ul><p class="missedword">${T('Longest words')}: <span class="slot"></span> <span class="means"></span></p><button class="btn hot huge" data-act="next" data-at="next">${s.go}</button><button class="btn line" data-act="leave" data-at="leave">${s.leave}</button>${ghosts}</div>`; };
// Is that phone there, and what is said under its name?
function standing(h, p, here) {
  const on = here.has(p), counted = h.coop || (h.told || []).includes(h.round), n = (party.words[p] || []).length; // how many words each player has is a secret until the round has been counted
  const text = !on && h.phase !== 'results' ? T('Away') : h.phase === 'play' ? counted ? plural(n, 'word') : '' : on && VERSION && ['lobby', 'results'].includes(h.phase) && p !== me.pid && here.get(p).v !== VERSION ? T('Reopen Tangle!') : h.phase === 'lobby' ? T('Ready') : h.phase === 'results' && counted && !h.coop ? plural(h.res[p]?.n || 0, 'word') : '';
  return { on, text, ready: on && text === T('Ready') };
}
/* ---------- A round: the drawing (table.js) ---------- */
// What one sees of a round is drawn. The page holds the places of the board, its letters, the clock and the companions, and in writing what a screen reader tells.
let table = null, tableTurn = 0;
const ofTeam = (h, p) => h.teams ? teams[sideOf(h, p)].color : Art.at(h.cats[p]).scarf;
// During a round the players sit on both sides of the board; a team keeps its side.
function wings(h) { const all = lineUp(h), cut = h.teams && bothSides(h) ? all.filter(p => !sideOf(h, p)).length : Math.ceil(all.length / 2); return [all.slice(0, cut), all.slice(cut)]; }
const roundName = h => h.special ? T(specials[h.special].name) : roundLine(h), extraSays = h => T('Extra time: {0}', h.seats.filter(p => h.more?.[p]).map(p => h.names[p]).join(', '));
const coopOf = h => ({ lives: h.lives, goal: h.goal || 1, have: h.have || 0, parts: h.seats.map((p, i) => ({ pid: p, c: Art.at(h.cats[p]).scarf, cat: h.cats[p], look: h.looks?.[p], p: shareOf(h)[i]?.[0] || 0 })) });
function tableOf(h) {
  const [left, right] = wings(h).map(l => l.map(p => ({ pid: p, name: h.names[p] || T('Player'), cat: h.cats[p], look: h.looks?.[p], wins: crownsOf(p), c: ofTeam(h, p) }))), fight = h.special === 'fight' && !h.coop, names = h.seats.map(p => h.names[p]).join('');
  return { letters: [...h.letters], size: h.size, gold: h.gold, title: roundName(h), left, right, fight, coop: h.coop ? coopOf(h) : null, gone: T('Away'), end: { says: overSays(h), small: T('Untangling everyone’s words') }, small: `0123456789 ·${ptsOf(1)}${ptsOf(2)}${plural(1, 'word')}${plural(2, 'word')}`, says: [names, T('{0} words, all of you!', ''), T('{0} finds a word of {1} letters!', '', ''), T('{0} is on a roll!', ''), T('{0} letters!', ''), ...(h.coop ? [T('Found already!')] : []), ...(fight ? Object.values(fightSays).flat().map(t => T(t)) : [])] };
}
const withTable = () => drawing('troupe.js').then(() => part('table.js'));
// While the count before the round is looked at, the round is painted out of sight.
function readyTable() { const at = party, r = at.h.round, d = hall; if (d) withTable().then(() => Table.prepare(tableOf(at.h), () => party === at && at.h.phase === 'count' && at.h.round === r && hall === d, d.S)).catch(e => console.warn('table', e)); }
// The first round of a party has everything to paint, and a count is too short for that on a TV (1 s of stillness when the
// round came, 2027-01-01): the lobby begins it, with the letters one meets most. What it paints stays for the whole party.
function readyParty() {
  clearTimeout(readyParty.t); const at = party, d = hall, still = () => party === at && at.h?.phase === 'lobby' && !at.tune && hall === d && d.box.isConnected;
  readyParty.t = setTimeout(async () => { if (!still()) return; const h = { ...at.h, round: 1, letters: [...(at.h.lang === 'fr' ? 'eaisnrtoludcmpgbv' : 'eaionrtlsudgcmpbh')].concat([...'fhvyqkwjx']).slice(0, at.h.size ** 2), gold: -1, special: '' };
    try { await d.ready(hallOf({ ...h, phase: 'count' }, null), still); if (!still()) return; await withTable(); if (still()) await Table.prepare(tableOf(h), still, d.S); } catch (e) { console.warn('table', e); } }, 700);
}
// The page between two rounds gets ready while the winner of the round is looked at (S: the stage of the count).
function readyRecap(S, still) { setTimeout(async () => { if (!still()) return; try { const m = hallOf({ ...party.h, phase: 'results' }); await withHall(m); if (still()) await Hall.prepare(m, still, S); } catch (e) { console.warn('recap', e); } }, 1600); } // once the sceptre has come down
// Behind that page, what the next round needs: its count, and the letters that have not come yet.
function readyNext() {
  const at = party, d = hall, { h } = at, r = h.round, still = () => party === at && at.h.phase === 'results' && at.h.round === r && hall === d && d.box.isConnected; if (h.coop ? !h.lives : r >= h.rounds) return; clearTimeout(readyNext.t);
  readyNext.t = setTimeout(async () => { if (!still()) return; try { const next = { ...h, round: r + 1, special: '', gold: -1, ...h.coop && { level: h.level + (h.passed ? 1 : 0), have: 0 } }; await d.ready(hallOf({ ...next, phase: 'count' }, null), still); if (!still()) return; await withTable(); if (still()) await Table.prepare(tableOf(next), still, d.S); } catch (e) { console.warn('recap', e); } }, 3500); // once the mentions have come
}
const tableMark = () => JSON.stringify([innerWidth, innerHeight, document.body.dataset.scene, placeNow, Art.skinned(), lang, party.painted.replace('["collect"', '["play"'), party.h.looks]);
const overSays = h => h.coop ? [T('Time’s up!'), T('Goal reached!')] : [T('Time’s up!')], reached = h => h.coop && h.have >= h.goal ? 1 : 0;
async function drawTable(fresh, tries = 0) {
  const box = $('.round'), at = party; if (!box) return; if (table && table.as === tableMark() && !table.S.lost()) { table.box = box; table.page(box); return paintTable(); }
  const mine = ++tableTurn, as = tableMark(), still = () => mine === tableTurn && party === at && box.isConnected, old = front;
  const ready = (async () => {
    await null; let d = null; const again = () => { if (front === d) front = null; dropped(d); d.close(); if (still() && tries < 3) drawTable(false, tries + 1); };
    try { await withTable(); d = still() ? await Table.open(tableOf(at.h), { still, from: takeStage, lost: () => { if (table === d) again(); } }) : null; } catch (e) { console.warn('table', e); if (still() && tries < 3) { await new Promise(ok => setTimeout(ok, 400)); return drawTable(fresh, tries + 1); } if (still()) { box.classList.add('bare'); leaveStage(); } }
    if (!d || !still()) return d?.close();
    front = table = Object.assign(d, { as, box }); Fx.ink = d.ink; d.page(box); paintTable(); d.show(); if (fresh) { d.deal(); gauge('play', () => `open-${d.took}_made-${d.made}_late-${d.late()}`); }
  })();
  if (fresh || !old) holdScreen(ready);
}
const againTable = () => { clearTimeout(drawTable.t); drawTable.t = setTimeout(() => { if (table && party?.h && table.as !== tableMark() && $('.round')) drawTable(); }, 150); };
addEventListener('resize', againTable); new MutationObserver(againTable).observe(document.body, { attributes: true, attributeFilter: ['data-scene', 'data-place'] });
// Brings the drawing up to what is known now. It can be called at any moment: only what has changed moves.
function paintTable() {
  const { h } = party, d = table; if (!d?.box.isConnected) return; if (h.phase === 'collect') return d.finish(reached(h)); if (h.phase !== 'play') return; const ms = h.until - Date.now(), over = ms <= 0, left = Math.ceil(Math.max(0, ms + (over ? overtime(h) : 0)) / 1000), here = players(), k = d.at.k, f = (d.at.coop ? 20 : 15) * k;
  d.clock(clockText(left), Math.min(1, left / h.secs), left <= 10); if (over) d.extra(extraSays(h)); if (h.coop) d.coop.set(coopOf(h)); paintBadges();
  h.seats.forEach((p, i) => { const on = here.has(p), [pts, w] = shareOf(h)[i] || [0, 0], n = plural(w, 'word'), one = `${pts} ${ptsOf(pts)}`; d.troupe.away(p, !on); d.says(p, !on ? [[T('Away'), f]] : !h.coop ? [] : d.at.coop.lines > 1 ? [[one, f], [n, .8 * f]] : [[`${one} · ${n}`, .72 * f]]); });
}
function hostPaint() {
  const { h } = party, over = h.phase === 'play' && Date.now() >= h.until, ms = Math.max(0, (h.until || 0) + (over ? overtime(h) : 0) - Date.now()), left = Math.ceil(ms / 1000);
  if (party.playing && ['count', 'play', 'collect'].includes(h.phase)) { party.painted = ''; return; } // this screen shows the player's view
  const url = Net.pageUrl(), here = players();
  const frame = JSON.stringify([h.phase, h.round, h.seats, h.names, h.cats, h.rounds, h.secs, h.size, h.strike, h.gifts, party.playing, h.lang, party.tune, party.more, h.extra, h.fight, h.teams, h.sides, h.phase === 'count' && h.intro && left > 3, h.coop, h.lives]);
  const moment = { lobby: ['day', 'lobby'], count: ['night', 'none'], play: ['night', 'play'], collect: ['night', 'none'], results: ['party', 'lobby'], tally: ['night', 'play'], reveal: ['night', 'play'], final: ['party', 'results'] }[h.phase], at = party;
  if (party.painted !== frame || view !== 'host') {
    if (veiled(moment[0], 'host', () => { if (party === at) hostPaint(); })) return;
    Core.use(h.lang);
    const news = party.shown !== `${h.phase}:${h.round}`; party.shown = `${h.phase}:${h.round}`;
    party.painted = frame; view = 'host'; if (news && h.phase === 'lobby') Brag.reset();
    scene(...moment);
    const couch = `<div class="couch">${lineUp(h).map((p, i, all) => (h.teams && i && sideOf(h, p) !== sideOf(h, all[i - 1]) ? '<div class="gap"></div>' : '') + seat(p)).join('')}</div>`, ghosts = `<div class="couch">${lineUp(h).map(p => ghost(h, p)).join('')}</div>`, intro = h.phase === 'count' && left > 3 && announced(h);
    if (h.phase === 'tally' && !show) startShow((duel(h) ? teamRows() : rows()).map(p => ({ ...p, got: p.got - (h.best.includes(p.pid) ? 1 : 0) })), (h.log || []).filter(x => x[3] === h.round), h.lang, hostNext, { maps: h.maps, kind: 'round', title: () => roundLine(h), extra: h.bonus?.[h.round] });
    if (h.phase === 'reveal' && !show) { const all = duel(h) ? teamRows() : rows(), open = all.length < 2, told = h.told || []; startShow(all, (h.log || []).filter(x => !told.includes(x[3])), h.lang, hostNext, open ? { maps: h.maps } : { maps: h.maps, kind: 'last', extra: Object.entries(h.bonus || {}).flatMap(([r, l]) => told.includes(+r) ? [] : l), title: () => told.length ? T('The big reveal') : T('The scores stay secret') }); }
    if (h.phase === 'final' ? !h.coop && show?.at !== 'final' : show?.at === 'final') { endShow(); if (h.phase === 'final') startEnding(news); }
    if (show && !show.held) { show.held = true; holdScreen(show.ready); }
    if (news && h.phase === 'count') warmUp();
    const paint = () => { app.innerHTML = `<div class="tv at-${h.phase}">${{
      lobby: () => party.tune ? optionsPage(h) : `<div class="hall"><h1>${T('Join the party')}</h1><p>${lobbySay(url)}</p><p class="roomcode">${party.code.toUpperCase()}</p><p class="address">${Net.needsAccount ? T('Each phone needs a Claude sign-in and an invitation to this page.') : esc(url)}</p>${aids().map(([act, text], i) => `<button class="btn line" data-act="${act}" data-at="aid${i}">${text}</button>`).join('')}<h2>${T('This party')}</h2><ul class="plan">${plan(h).map(x => `<li>${x}</li>`).join('')}</ul><button class="btn line" data-act="tune" data-at="tune">${T('Change')}</button><button class="btn line" data-act="leave" data-at="leave">${T('End party')}</button><button class="btn hot huge" data-act="next" data-at="next" ${h.seats.length ? '' : 'disabled'}>${startText(h)}</button>${ghosts}</div>`,
      count: () => intro ? `<div class="hall announce"><h2>${intro.over}</h2><h1>${intro.text}</h1><p>${intro.say}</p>${h.coop ? `<p>${T('{0} of 3 balls of wool left', h.lives)}</p>` : ''}${ghosts}</div>` : `<div class="hall"><h1>${roundLine(h)}</h1><p>${countSay(h)}</p><span id="tick" class="count"></span>${ghosts}</div>`,
      play: () => `<div class="round"><div class="stage"><div class="board" role="img" aria-label="${T('Letters: {0}', h.letters.join(' '))}" style="--n:${h.size}">${h.letters.map(l => `<i class="tile"><b class="drop">${l}</b></i>`).join('')}</div><div class="stagetime"><p>${roundName(h)}</p><div id="timer" role="timer"><span id="tick"></span></div></div>${h.special === 'fight' && !h.coop ? '<p class="fightsay" aria-live="polite"></p>' : ''}${h.coop ? `<div class="cowrap" data-have="${h.have}">${h.have} / ${h.goal}</div>` : ''}</div>
        <div class="couch wings">${wings(h).map(l => `<div class="wing w${l.length}">${l.map(p => ghost(h, p)).join('')}</div>`).join('')}</div></div>`,
      collect: () => `<div class="round"><h1>${overSays(h)[reached(h)]}</h1><p>${T('Untangling everyone’s words')}</p>${ghosts}</div>`,
      results: () => h.coop ? levelPage(h, ghosts) : recapPage(h, ghosts),
      tally: () => show ? show.html() : '', reveal: () => show ? show.html() : '',
      final: () => h.coop ? togetherPage(h, ghosts) : show.html(),
    }[h.phase]()}</div>`; };
    if (h.phase === 'count' || h.phase === 'lobby') hallPage(paint, () => hallOf(h, intro), () => { // drawn: what comes next gets ready behind it
      if (h.phase !== 'count') return party.tune ? 0 : readyParty(); if (intro) { if (news) { Fx.confetti(50); h.seats.forEach(p => mood($(`.seat[data-pid="${p}"] .cat`), 'love', 2500)); } const d = hall, m = hallOf(h, null); d.ready(m, () => hall === d && party === at && d.m.kind === 'announce'); } readyTable();
    }); else if (h.phase === 'results') hallPage(paint, () => hallOf(h), () => { tellRecap(news); readyNext(); }); else if (h.phase === 'final' && h.coop) hallPage(paint, () => hallOf(h), () => { if (!news) return; Fx.confetti(170); setTimeout(() => { if (party?.h?.phase !== 'final') return; Fx.cannon(-1, 60); Fx.cannon(1, 60); }, 1000); }); else paint();
    sides(h.phase === 'count');
    if (h.phase === 'play' || h.phase === 'collect') drawTable(news && h.phase === 'play');
    if (news && h.phase === 'play') h.letters.forEach((_, i) => setTimeout(() => Sound.play('deal', i), i * 38));
    if (news && h.phase === 'play' && !h.coop) { // the count gets ready while everybody searches
      const last = h.round >= h.rounds, at = party, r = h.round, key = [document.body.dataset.scene, document.body.dataset.place, lineUp(h).join(), last, innerWidth, innerHeight, window.Knit?.age || 0].join('|');
      if (at.rehearsed !== key) setTimeout(() => { if (party === at && h.phase === 'play' && h.round === r) { at.rehearsed = key; rehearse(duel(h) ? teamRows() : rows(), h.maps[h.round], h.lang, () => roundLine(h), last && (duel(h) ? 2 : h.seats.length) > 1); } }, Math.min(14500, h.secs * 250)); // after the TV has told how smooth the round is
    }
    if (news && h.phase === 'collect') app.querySelectorAll('.cat').forEach(c => mood(c, 'shock', 1800));
    if (news && h.phase === 'final' && h.coop) { Sound.hold(9); Sound.play('crash'); }
    if (news && h.phase === 'count' && h.special) Sound.play('fanfare');
  }
  const tick = $('#tick');
  if (tick) {
    const count = h.phase === 'count', t = count ? left > 3 ? '' : String(left || T('Go')) : clockText(left);
    if (tick.textContent !== t) {
      tick.textContent = t;
      if (count) Sound.play('count');
      else if (left && left <= 10) { Sound.play('tick', left); Fx.anim($('#timer'), [{ transform: 'scale(1.12)' }, { transform: 'none' }]); }
    }
    if (!count && $('#timer')) { document.body.classList.toggle('hurry', left <= 10 && left > 0); Sound.heat(left <= 10 ? 2 : left <= h.secs / 2 ? 1 : 0); if (h.phase === 'play' && !over) Sound.rush(ms / 1000); cast.tick(`${party.code}:${h.t0}:${h.round}`, left); if (over && !$('.stagetime.over')) { $('.stagetime').classList.add('over'); $('.stagetime>p').textContent = extraSays(h); Sound.play('go'); } }
  }
  if (h.coop && h.phase === 'play' && $('.cowrap') && $('.cowrap').dataset.have !== String(h.have)) { $('.cowrap').dataset.have = h.have; $('.cowrap').textContent = `${h.have} / ${h.goal}`; }
  if (!tick && !show) cast.mill(h.phase);
  app.querySelectorAll('.seat[data-pid]').forEach(el => {
    const { on, text: t, ready } = standing(h, el.dataset.pid, here); el.classList.toggle('away', !on); el.classList.toggle('ready', ready);
    if (h.coop && h.phase === 'play' && on) { const [pts, w] = shareOf(h)[h.seats.indexOf(el.dataset.pid)] || [0, 0], c = `${pts} ${ptsOf(pts)}<small>${plural(w, 'word')}</small>`; if (el.dataset.n !== c) { el.dataset.n = c; $('.n', el).innerHTML = c; } return; }
    delete el.dataset.n; if ($('.n', el).textContent !== t) $('.n', el).textContent = t;
  });
  paintTable(); paintHall();
}
