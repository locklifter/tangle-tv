// A phone in a party: finding one, joining, and its pages.
/* ---------- The parties open in the house ---------- */
// The front page and the page to join one ask the home server every few seconds, only while they are in view.
let openList = [], openTimer = null;
// What porch.js shows of an open party.
function openOf(p) {
  const mine = p.players.some(x => x.pid === me.pid), full = p.players.length > 7 && !mine, names = p.players.map(x => clean(String(x.name || '')) || T('Player'));
  const now = p.phase === 'lobby' ? T('In the lobby') : p.phase === 'final' ? T('Just finished') : p.coop ? T('Playing together') : p.rounds > 1 ? T('Round {0} of {1}', p.round | 0, p.rounds | 0) : T('Playing now');
  return { heads: p.players.slice(0, 3).map(x => Math.round(num(x.cat, 0, Art.cats.length - 1, 0))), name: names.length ? names.slice(0, 4).join(', ') + (names.length > 4 ? ` +${names.length - 4}` : '') : T('Party {0}', p.code.toUpperCase()), say: full ? T('The party is full') : now, go: full ? '' : T(mine ? 'Come back' : 'Join'), full };
}
const openTitle = () => T(openList.length > 1 ? 'Parties you can join' : 'A party is open!');
// draw: false while the page is being put there, when it is drawn anyway.
function openPaint(draw = true) {
  const box = $('#open'); if (!box) return;
  const html = !openList.length ? '' : `<h2>${openTitle()}</h2>${openList.map((p, i) => { const o = openOf(p); return `<button type="button" class="openparty" data-open="${p.code}" data-at="open${i}" ${o.full ? 'disabled' : ''}>${esc(o.name)}. ${o.say}. ${o.go}</button>`; }).join('')}`;
  if (box.dataset.was === html) return; box.dataset.was = html; box.innerHTML = html;
  const join = $('.home [data-act=join]'); if (join) join.textContent = openList.length ? T('Enter a code') : T('Join the TV'); if (draw) porchAgain();
}
async function openLook() {
  clearTimeout(openTimer); if (Net.tv || !['home', 'join'].includes(view)) return;
  if (!document.hidden) { const l = await Net.parties(); if (l) openList = l; if (!['home', 'join'].includes(view)) return; openPaint(); if (!l) openList = []; }
  clearTimeout(openTimer); openTimer = setTimeout(openLook, 5000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) openLook(); });

/* ---------- Party: player's phone ---------- */
function joinForm(code = '', name = me.name) {
  leaveParty(); view = 'join'; scene('day', 'lobby');
  const known = /^[a-z]{4}$/i.test(code), turn = (d, at, name) => `<button type="button" data-act="cat-next" data-d="${d}" data-at="${at}" aria-label="${name}"></button>`; joinSay('');
  hallPage(() => { app.innerHTML = `<form id="joinform" class="hall porch join"><h1>${T('Who’s coming?')}</h1>${known ? `<p class="roomcode" aria-label="${T('Party code')} ${esc(code)}">${esc(code.toUpperCase())}</p><input type="hidden" id="joincode" value="${esc(code)}">` : `<div id="open"></div><input class="code" type="text" id="joincode" data-at="code" aria-label="${T('Party code')}" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="····" value="${esc(code)}">`}
    ${turn(-1, 'before', T('Previous companion'))}${ghostMe('happy')}<input type="text" id="joinname" data-at="name" aria-label="${T('Your name')}" maxlength="14" autocomplete="nickname" placeholder="${T('Your name')}" value="${esc(name)}">${turn(1, 'after', T('Next companion'))}
    ${myChoice().map((c, i) => `<button type="button" data-cat="${c}" data-at="p${i}" aria-label="${T(Art.cats[c].name)}" aria-pressed="${c === me.cat}"></button>`).join('')}<p id="joinsay" role="alert"></p><button class="btn hot huge" data-at="go">${T('Hop in!')}</button></form>`; openPaint(false); }, () => joinOf(known ? code : ''));
  if (!known && !openList.length) $('#joincode').focus(); else if (!name) $('#joinname').focus(); // otherwise the keyboard would hide the list and the companion
  openLook();
}
function joinOf(code) {
  const list = myChoice(), at = Math.max(0, list.indexOf(me.cat)), near = d => list[(at + d + list.length) % list.length];
  return { kind: 'join', title: T('Who’s coming?'), code, open: code ? [] : openList.map(openOf), openTitle: openTitle(), codeSay: T('Party code'), cat: me.cat, look: me.look, near: [near(-1), near(1)], picks: list, alert: $('#joinsay')?.textContent || '', go: T('Hop in!') };
}
// What is wrong with the form.
function joinSay(text) { const p = $('#joinsay'); if (!p || p.textContent === text) return; p.textContent = text; porchAgain(); }
async function join(code) {
  view = 'phone'; wait(T('Joining…'));
  Local.set('joined', { code, at: Date.now() });
  if (!await connect({ code, peers: [] })) return;
  touched = Date.now(); stayAwake();
  publishMine(); phoneRoom();
}
function publishMine(done = !!round?.over) {
  if (!party?.room) return;
  const words = round?.kind === 'party' ? round.words.map(w => w[0]).join(',').slice(0, 1800) : '';
  party.room.set({ p: { v: VERSION, pid: me.pid, name: me.name || T('Player'), cat: me.cat, rx: party.sent1, bg: party.bg1, look: me.look, ...(party.tm === undefined ? {} : { tm: party.tm }), r: round?.tag?.round ?? 0, words, ...(round?.special === 'fight' ? { pw: round.pw || [], au: (round.au || []).join(',') } : {}), done, go: party.go || '' } });
}
// The host's game as this phone sees it. It comes from another device, so every field is checked.
function hostState() {
  if (party.h && party.playing) return { ...party.h, share: shareOf(party.h), cats: party.h.seats.map(p => party.h.cats?.[p]), sides: party.h.seats.map(p => sideOf(party.h, p)), res: party.h.seats.map(p => [p, party.h.res[p]?.score || 0, totalOf(party.h, p), wordsOf(party.h, p), party.h.wore?.[p] || 0]), dup: party.h.dup || [], best: party.h.seats.map(p => (party.h.best || []).includes(idOf(party.h, p)) ? 1 : 0), more: party.h.seats.map(p => party.h.more?.[p] || 0), hits: party.h.hits || [], rem: Math.max(party.h.phase === 'play' ? -60000 : 0, (party.h.until || 0) - Date.now()) };
  const h = (party.peers || []).map(p => p.data?.h).filter(h => h && Array.isArray(h.seats)).sort((a, b) => num(a.t0, 0, 9e15, 9e15) - num(b.t0, 0, 9e15, 9e15))[0];
  if (!h) return null;
  const size = +h.size === 5 ? 5 : 4, letters = String(h.letters || '').split(',');
  const ok = letters.length === size * size && letters.every(l => /^([a-z]|qu)$/.test(l));
  return { v: String(h.v || ''), boast: Brag.heard(h.boast), deal: num(h.deal, 0, 1e6, 0), coop: h.coop === true, intro: h.intro === true, level: num(h.level, 1, 999, 1), lives: num(h.lives, 0, 3, 0), goal: num(h.goal, 0, 1e5, 0), have: num(h.have, 0, 1e5, 0), share: shareOf(h), passed: h.passed === true, reached: { level: num(h.reached?.level, 0, 999, 0), record: h.reached?.record === true }, crowns: Array.isArray(h.crowns) ? h.crowns : [], best: Array.isArray(h.best) ? h.best.map(x => x ? 1 : 0) : [], strike: h.strike === true, teams: h.teams === true, duel: h.duel === true, sides: Array.isArray(h.sides) ? h.sides.map(x => x ? 1 : 0) : [], special: Object.hasOwn(specials, h.special) ? h.special : '', gold: num(h.gold, -1, size * size - 1, -1), big: h.big === true, lang: langOf(h), phase: String(h.phase), round: num(h.round, 0, 99, 0), rounds: num(h.rounds, 1, 99, 3), secs: num(h.secs, 10, 600, 90), size, letters: ok ? letters : [], rem: num(h.rem, -6e4, 6e5, 0), at: num(h.at, 0, 9e15, 0), hits: (Array.isArray(h.hits) ? h.hits : []).filter(x => Array.isArray(x) && Fight.tricks.includes(x[3])).slice(0, 12), t0: num(h.t0, 0, 9e15, 0), seats: h.seats.slice(0, 8), cats: Array.isArray(h.cats) ? h.cats : [], res: Array.isArray(h.res) ? h.res : [], dup: String(h.dup || '').split(',').filter(Boolean) };
}
// When the count or the round ends, by this device's clock. The host tells it by the home server's clock, which both know (Net.tune).
// Without that there is only the time left, which was right when it was sent: the earliest estimate has the least delay.
// The board comes with the count, so a phone starts the round by itself, at the same instant as the TV, and waits for no message.
function onTime(g) {
  if (!g || g.phase !== 'count' && g.phase !== 'play') return g;
  const now = Date.now();
  if (party.h) g.until = party.h.until;
  else {
    const key = [g.t0, g.deal, g.phase, g.at].join(), guess = now + g.rem, exact = g.at && Net.off !== null ? g.at - Net.off : 0;
    if (party.due?.key !== key) party.due = { key, until: guess }; else party.due.until = Math.min(party.due.until, guess);
    g.sure = !!exact && Math.abs(exact - party.due.until) < 5000; g.until = g.sure ? exact : party.due.until;
    if (g.phase === 'count' && now >= g.until && g.letters.length) { g.phase = 'play'; g.until += g.secs * 1000; }
  }
  g.rem = Math.max(g.phase === 'play' ? -60000 : 0, g.until - now); return g;
}
function phoneRoom() {
  const g = onTime(hostState()); dareMe(g);
  clearTimeout(party.alone);
  if (!g && ['results', 'tally', 'reveal', 'final'].includes(party.g?.phase)) { // the TV left: keep the scores on this phone, but do not wait for ever for a count
    const mine = party; if (['tally', 'reveal'].includes(party.g.phase)) mine.alone = setTimeout(() => { if (party === mine && !hostState()) { mine.g = null; phoneView(); } }, 15000);
    return;
  }
  // In the middle of a round, one plays on: after a restart of the server, the phones are often back before the TV.
  if (!g && view === 'round' && round?.kind === 'party' && !round.over) { const mine = party; mine.alone = setTimeout(() => { if (party === mine && !hostState()) { mine.g = null; phoneView(); } }, 15000); return; }
  party.g = g;
  if (!g) return phoneView();
  // A phone that never chose a language speaks the party's.
  if (!Local.get('lang', null) && lang !== g.lang) { lang = g.lang; paintLang(); party.seen = ''; }
  if (!Core.ready(g.lang)) { const mine = party; need(g.lang).then(() => { if (party === mine) phoneRoom(); }, () => { if (party === mine) noWords(); }); return; }
  Core.use(g.lang);
  const tag = { code: party.code, round: g.round, t0: g.t0, deal: g.deal || 0 }, same = r => r?.tag && r.tag.code === tag.code && r.tag.round === tag.round && r.tag.t0 === tag.t0 && (r.tag.deal || 0) === tag.deal;
  // The TV was restarted in the middle of this round and deals it again: the first try counts for nobody.
  const again = r => r.tag.code === tag.code && r.tag.t0 === tag.t0 && r.tag.round >= tag.round;
  if (!g.seats.includes(me.pid)) return phoneView();
  if (round && !same(round)) {
    // This phone missed the results screen, so keep the round without knowing which words others found too.
    if (!round.saved && round.tag && !again(round)) Store.add(record(round, { id: `p-${round.tag.code}-${round.tag.t0}-${round.tag.round}-${me.pid}` }));
    round = null;
  }
  if (g.phase === 'play' && g.letters.length) {
    const endAt = g.until;
    if (!round) {
      const l = Local.get('live', null);
      startRound({ kind: 'party', lang: g.lang, letters: g.letters, size: g.size, secs: g.secs, tag, special: g.special, gold: g.gold, ...(g.coop ? { co: true } : {}), ...(same(l) ? { letters: l.letters, words: l.words, gold: l.gold ?? -1, ...Object.fromEntries(['run', 'owed', 'offer', 'before', 'pw', 'au', 'golden', 'shield', 'times', 'extra', 'hitAt'].filter(k => l[k] !== undefined).map(k => [k, l[k]])) } : {}), endAt: endAt + (same(l) && l.extra || 0) });
      return publishMine(false);
    }
    if (!round.over) round.endAt = g.sure ? endAt + (round.extra || 0) : Math.min(round.endAt, endAt + (round.extra || 0));
    if (!round.over && round.special === 'fight') g.hits.forEach(x => { if (x[1] === me.pid && x[0] > (round.hitAt || 0)) trickOn(x); });
    if (g.coop && $('#aim')) goalIs({ text: T('Together'), n: g.have, of: g.goal });
    if (view === 'round') return;
  }
  if (g.phase === 'collect' && round && !round.over) return endRound();
  if (['results', 'tally', 'reveal', 'final'].includes(g.phase) && round && !round.saved) {
    round.saved = true; round.over = true; round.endAt = Math.min(round.endAt, Date.now());
    // The host's score counts: its list of shared words can be too long to send whole.
    const mine = g.res.find(r => r[0] === me.pid);
    party.last = record(round, { id: `p-${party.code}-${g.t0}-${g.round}-${me.pid}`, ...(mine ? { score: num(mine[1], 0, 1e5, 0) } : {}) }, g.seats.length > 1 && !g.coop ? new Set(g.dup) : null, g.strike);
    Store.add(party.last); Local.del('live');
  }
  if (g.phase === 'final') {
    const mine = g.res.find(r => r[0] === me.pid), totals = g.res.map(r => num(r[2], 0, 1e5, 0));
    if (mine && totals.length > 1 && !g.coop) Store.add({ id: `m-${party.code}-${g.t0}-${me.pid}`, kind: 'match', place: Core.place(totals, num(mine[2], 0, 1e5, 0)), of: totals.length, ...(g.duel ? { team: true } : {}), total: num(mine[2], 0, 1e5, 0) });
    if (!party.told) { party.told = true; setTimeout(earned, 3500); }
  } else party.told = false;
  phoneView();
}
// The cat this phone plays as: the host may have swapped it if someone else had it first.
const lookOf = x => Array.isArray(x) ? x.slice(0, 6).map(v => Math.round(num(v, 0, 99, 0))) : [];
const spoolOf = look => look?.[3] ? 'sp' + look[3] : ''; // the player's own spool, in the count and on the podium
const myCat = () => { const i = party?.g?.seats.indexOf(me.pid) ?? -1; return i < 0 ? me.cat : Math.round(num(party.g.cats[i], 0, Art.cats.length - 1, me.cat)); };
// This phone's place in the lobby, as porch.js shows it.
function seatOf(g) {
  const i = g.seats.indexOf(me.pid), side = g.sides[i] ? 1 : 0;
  return { kind: 'seat', title: T('You’re in, {0}', me.name || T('Player')), say: T('{0} around the table', plural(g.seats.length, 'player')) + (g.lang !== lang ? '. ' + T(g.lang === 'fr' ? 'This party plays in French.' : 'This party plays in English.') : ''), cat: myCat(), look: me.look, wins: num(g.crowns[i], 0, 999, 0), left: { icon: Art.icon('hat'), name: T('Dress up') }, right: g.big ? { icon: Art.icon('star'), name: T('Show off') } : null,
    team: g.teams ? { name: T(teams[side].name), color: teams[side].color, text: T('Change team') } : null, go: T('Everyone’s here, start'), rx: g.big ? { title: T('React on the TV'), all: myRx() } : null };
}
function phoneView() {
  const g = party.g;
  if (view === 'over' && Date.now() < lateUntil - 20) return; // the "Too late!" tag is still up
  if (party.h && g && ['lobby', 'results', 'tally', 'reveal', 'final'].includes(g.phase)) return hostPaint();
  if (g?.phase === 'play' && round?.tag && round.tag.round === g.round && !round.over && g.seats.includes(me.pid)) return view === 'round' ? undefined : drawRound(false); // back in the round that goes on
  const key = JSON.stringify(g ? [g.phase, g.round, g.seats.length, myCat(), lang, g.seats.includes(me.pid), g.res, g.teams, g.sides, g.phase === 'count' && Math.min(4, Math.ceil(g.rem / 1000)), g.coop, g.lives] : 'none') + (party.go || '');
  if (view === 'phone' && party.seen === key) return;
  const moment = { results: ['party', 'none'], tally: ['night', 'none'], reveal: ['night', 'none'], final: ['party', 'none'], count: ['night', 'none'], play: ['night', 'none'], collect: ['night', 'none'] }[g?.phase] || ['day', 'none'], at = party;
  if (veiled(moment[0], 'phone', () => { if (party === at) phoneView(); })) return;
  party.seen = key; view = 'phone'; if (!['lobby', 'results', 'final'].includes(g?.phase)) $('#brag').hidden = true; document.body.classList.remove('hurry');
  scene(...moment);
  if (!g) return seek(party.code); if (['lobby', 'count'].includes(g.phase)) readyRound();
  if (!g.seats.includes(me.pid)) return wait(g.seats.length >= 8 ? T('This party is full. Eight people can play.') : T('Joining…'));
  const asked = party.go === `${g.phase}:${g.round}:${g.t0}`;
  const go = t => `<button class="btn hot" data-act="go" ${asked ? 'disabled' : ''}>${t}</button>`;
  const mine = g.res.find(r => r[0] === me.pid) || [0, 0, 0], totals = g.res.map(r => num(r[2], 0, 1e5, 0)), my = num(mine[2], 0, 1e5, 0), rank = Core.place(totals, my);
  const bar = `<p class="reactname">${T('React on the TV')}</p><div class="react" role="group" aria-label="${T('React on the big screen')}">${myRx().map(m => `<button data-rx="${m}" aria-label="${T(Emote.all[m].name)}">${Emote.icon(m, myCat(), me.look)}</button>`).join('')}</div>`, crowns = num(g.crowns[g.seats.indexOf(me.pid)], 0, 999, 0), wore = num(mine[4], 0, 999, 0), mine1 = m => { const on = crowns || (g.phase === 'final' ? m === 'love' && !g.coop ? 1 : wore : 0); return `<div class="bigcat ${on || me.look?.[0] ? 'hatted' : ''}">${Art.cat(myCat(), m, on, me.look)}</div>`; };
  // The buttons tell how many words there were, so they wait for the count, as on the TV. The end of the party shows them all.
  const counted = g.coop || (g.rounds > 1 && g.seats.length > 1), earnedNow = g.phase === 'final' ? Store.all().filter(r => r.id?.startsWith(`p-${party.code}-${g.t0}-`)).reduce((s, r) => s + Shop.of(r, me.pid), 0) : 0;
  const side = g.sides[g.seats.indexOf(me.pid)] ? 1 : 0, flag = g.teams ? `<div class="myteam" style="--c:${teams[side].color}"><b>${T(teams[side].name)}</b></div>` : '';
  const aside = (act, icon, name, go) => `<button class="aside" data-${go ? 'go' : 'act'}="${act}"><i>${icon}</i>${name}</button>`, tray = `<div class="tray">${bar}</div>`;
  if (g.phase === 'lobby') hallPage(() => { const m = seatOf(g); app.innerHTML = `<div class="hall porch waitroom"><h1>${esc(m.title)}</h1><p>${m.say}</p><button data-act="closet" data-at="left">${m.left.name}</button>${ghostMe('happy')}${m.right ? `<button data-act="brag" data-at="right">${m.right.name}</button>` : ''}${m.team ? `<p>${m.team.name}</p><button data-act="team" data-at="team">${m.team.text}</button>` : ''}<button class="btn hot" data-act="go" data-at="go" ${asked ? 'disabled' : ''}>${m.go}</button>${m.rx ? `<p>${m.rx.title}</p>${m.rx.all.map((id, i) => `<button data-rx="${id}" data-at="rx${i}" aria-label="${T(Emote.all[id].name)}"></button>`).join('')}` : ''}<button class="leave" data-act="leave" data-at="leave">${T('Leave')}</button></div>`; }, () => seatOf(party?.g || g));
  else if (g.phase === 'count' && g.coop && g.intro && g.rem > 3000) app.innerHTML = `<div class="stack center announce"><h2>${roundLine(g)}</h2><h1 class="slam ${g.special ? 'sp-' + g.special : 'sp-coop'}">${T('{0} together', plural(g.goal, 'point'))}</h1><p>${g.special ? T(specials[g.special].long) : T('Each word counts once, whoever finds it.')}</p>${Coop.balls(g.lives)}</div>`;
  else if (g.phase === 'count' && g.special && g.intro && g.rem > 3000) app.innerHTML = `<div class="stack center announce"><h2>${roundLine(g)}</h2><h1 class="slam sp-${g.special}">${T(specials[g.special].name)}</h1><p>${T(specials[g.special].long)}</p></div>`;
  else if (g.phase === 'count') { const left = Math.ceil(g.rem / 1000), n = left > 3 ? '' : left || T('Go'); app.innerHTML = `<div class="stack center"><h2>${roundLine(g)}</h2><div class="countball"><svg viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg><div class="big count">${n}</div></div></div>`; if (n) Fx.anim($('.countball'), [{ transform: 'scale(.5) rotate(-25deg)' }, { transform: 'none' }], { duration: 480 }); if (n) navigator.vibrate?.(15); }
  else if (g.phase === 'results' && party.last && !g.coop) {
    const won = g.best[g.seats.indexOf(me.pid)], several = g.rounds > 1 && g.seats.length > 1, last = g.round >= g.rounds, n = party.last.w.length, got = counted ? Shop.of(party.last, me.pid) : 0, fig = (v, name, cls = '') => `<div class="${cls}"><b>${v}</b>${name}</div>`;
    const under = won ? roundLine(g) : last ? T(several ? 'Who wins the party? Drum roll, please!' : 'Scores stay secret until the big reveal.') : g.seats.length > 1 ? '' : T('Scores stay secret until the big reveal.');
    app.innerHTML = `<div class="waitroom endpage between"><h1 class="slam">${won ? T(g.duel ? 'Your team won the sceptre!' : 'You won the sceptre!') : roundLine(g)}</h1>${under ? `<p>${under}</p>` : ''}
      <div class="perchspot">${aside('mywords', Art.icon('list'), T(counted && g.seats.length > 1 ? 'The words' : 'My words'))}<div class="onspool ${spoolOf(me.look)}" style="--c:${Art.at(myCat()).scarf};--k:1">${mine1(won ? 'love' : 'happy')}<div class="spool"><div class="nums">${figOf(n, 'word')}${got ? fig('+' + got, Art.button(), 'coin') : ''}</div></div></div>${g.big ? aside('brag', Art.icon('star'), T('Show off')) : '<span></span>'}</div>
      ${go(last ? T(several ? 'The big reveal' : 'Reveal the scores') : T('Next round'))}${tray}</div><h2 class="lastround">${T(counted && g.seats.length > 1 ? 'Words of the round' : 'Your round')}</h2><div class="two top">${boardAndWords(party.last.letters, party.last.size, party.last.w.map(w => w[0]), null, false, true, party.last, counted ? othersOf(g) : [])}</div>`;
  }
  else if (g.phase === 'results' && g.coop && party.last) {
    const [pts, n] = g.share[g.seats.indexOf(me.pid)] || [0, 0], who = players(), part = g.seats.map((p, i) => ({ c: Art.at(num(g.cats[i], 0, Art.cats.length - 1, 0)).scarf, p: g.share[i]?.[0] || 0, n: g.share[i]?.[1] || 0, name: p === me.pid ? me.name : clean(who.get(p)?.name), head: Art.head(num(g.cats[i], 0, Art.cats.length - 1, 0), 'happy', lookOf(who.get(p)?.look)) }));
    app.innerHTML = `<div class="stack"><div class="bar topline panel mypart">${mine1('happy')}<div class="grow"><h1 class="slam">${T('Your share')}</h1><p><span><strong>${pts}</strong> ${ptsOf(pts)}</span><span>${plural(n, 'word')}</span></p>${coins(Shop.of(party.last, me.pid))}${Coop.balls(g.lives)}</div><div class="coall"><div class="cohead"><h3>${T('All together')}</h3>${Coop.tally(g.have, g.goal)}</div>${Coop.scarf(part, g.goal, 'wide')}<ul class="comini" style="--n:${part.length > 4 ? Math.ceil(part.length / 2) : part.length}">${part.map(x => `<li style="--c:${x.c}"><b ${[...x.name].length > 8 ? 'class="longname"' : ''}>${esc(x.name || T('Player'))}</b><span>${x.p} ${ptsOf(x.p)}</span><small>${plural(x.n, 'word')}</small></li>`).join('')}</ul></div>${go(goWord(g))}</div>${bar}${bragButton()}<div class="two top">${boardAndWords(party.last.letters, party.last.size, party.last.w.map(w => w[0]), null, false, false, party.last, othersOf(g))}</div></div>`;
  }
  else if (g.phase === 'results' && party.last) app.innerHTML = `<div class="stack"><div class="bar topline panel">${mine1('happy')}<div class="grow"><h1 class="slam">${plural(party.last.w.length, 'word')}</h1><p>${roundLine(g)}. ${g.coop ? `${g.have} / ${g.goal}` : g.best[g.seats.indexOf(me.pid)] ? `<b>${T(g.duel ? 'Your team won the sceptre!' : 'You won the sceptre!')}</b>` : g.round < g.rounds && g.seats.length > 1 ? '' : T(g.rounds > 1 && g.seats.length > 1 ? 'Who wins the party? Drum roll, please!' : 'Scores stay secret until the big reveal.')}</p>${counted ? coins(Shop.of(party.last, me.pid)) : ''}${g.coop ? Coop.balls(g.lives) : ''}</div>${go(g.coop ? goWord(g) : g.round >= g.rounds ? T(g.rounds > 1 && g.seats.length > 1 ? 'The big reveal' : 'Reveal the scores') : T('Next round'))}</div>${bar}${bragButton()}<div class="two top">${boardAndWords(party.last.letters, party.last.size, party.last.w.map(w => w[0]), null, false, !g.coop, party.last, counted ? othersOf(g) : [])}</div></div>`;
  else if (g.phase === 'tally') app.innerHTML = `<div class="waitroom endpage watching"><h1>${T('Who takes the sceptre?')}</h1><p>${T('Look at the big screen. Cheer your companion on!')}</p><div class="perchspot"><span></span><div class="onspool ${spoolOf(me.look)}" style="--c:${Art.at(myCat()).scarf};--k:1">${mine1('happy')}<div class="spool"></div></div><span></span></div>${tray}</div>`;
  else if (g.phase === 'reveal') app.innerHTML = `<div class="waitroom endpage watching"><h1>${T('The big reveal')}</h1><p>${T('Look at the big screen. Cheer your companion on!')}</p><div class="perchspot"><span></span><div class="onspool ${spoolOf(me.look)}" style="--c:${Art.at(myCat()).scarf};--k:1">${mine1('shock')}<div class="spool"></div></div><span></span></div>${tray}</div>`;
  else if (g.phase === 'final') {
    const won = g.coop ? false : rank === 1 && my > 0, n = num(mine[3], 0, 1e4, 0), brag = g.big, fig = (v, name, cls = '') => `<div class="${cls}"><b>${v}</b>${name}</div>`;
    const title = g.coop ? g.reached.level ? T('{0} done together!', plural(g.reached.level, 'level')) : T('Next time you’ll make it!') : g.duel ? (won ? (new Set(totals).size === 1 ? T('The two teams tie') : T('Your team wins!')) : T('The other team wins')) : won ? (totals.filter(t => t === my).length > 1 ? T('A tie for first') : T('You win')) : T('You came {0}', lang === 'fr' ? rank === 1 ? '1er' : rank + 'e' : rank + (['th', 'st', 'nd', 'rd'][rank] || 'th'));
    const under = g.coop ? g.reached.record ? T('A new record for the house!') : '' : won ? crownText(crowns || 1) : wore ? T('Your crown has a new owner. Win it back!') : '';
    app.innerHTML = `<div class="waitroom endpage"><h1 class="slam">${title}</h1>${under ? `<p>${under}</p>` : ''}${flag}
      <div class="perchspot">${aside('stats', Art.icon('bars'), T('My stats'), true)}<div class="onspool ${won ? 'crowning' : wore && !g.coop ? 'uncrowned' : ''} ${spoolOf(me.look)}" style="--c:${g.coop || rank > 3 || !my ? '#63c5b5' : ['', '#ffc02e', '#b9c4ea', '#f0915a'][rank]};--k:${Math.min(2, rank - 1)}">${mine1(won || g.coop ? 'love' : 'happy')}<div class="spool">${g.coop ? '' : `<span class="medal">${rank}</span>`}<div class="nums">${g.coop ? '' : figOf(my, 'point')}${figOf(n, 'word')}${earnedNow ? fig('+' + earnedNow, Art.button(), 'coin') : ''}</div></div></div>${brag ? aside('brag', Art.icon('star'), T('Show off')) : '<span></span>'}</div>
      ${go(T('Play again'))}${tray}</div>${party.last && !g.coop ? `<h2 class="lastround">${T('Your last round')}</h2><div class="two top">${boardAndWords(party.last.letters, party.last.size, party.last.w.map(w => w[0]), g.seats.length > 1 ? new Set(g.dup) : null, g.strike, false, party.last, othersOf(g))}</div>` : ''}`;
    if (won || g.coop) { Fx.confetti(90); if (won) navigator.vibrate?.([40, 60, 40, 60, 120]); }
  }
  else wait(g.phase === 'collect' || round?.over ? T('Time’s up. Look at the big screen.') : T('You’re in from the next round.'));
}
