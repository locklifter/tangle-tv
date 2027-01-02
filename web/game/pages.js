// Results on the home server, statistics, the household and the journey: the pages around stats.js, family.js and quest.js.
/* ---------- Results kept by the home server ---------- */
const savedLine = () => !Store.saves ? null : { text: Store.state === 'saved' ? T('Saved on your home server too.') : T('Waiting for the home server. Nothing is lost: it will be sent later.'), link: T('Find my results') };
// A page of one card, drawn by ledger.js like the statistics. page: what stays in writing, with the real buttons.
const cardPage = (title, cards, page) => hallPage(() => { app.innerHTML = `<div class="hall porch find drawnlong"><div class="scroller"><div>${title ? `<h1>${title}</h1>` : ''}${page}</div></div></div>`; paintTabs(); }, () => ({ kind: 'find', tv: Net.tv, title, faces: [], tabs: [], cards }));
// A page that says the game can't go on: one card with a sad companion. The network may be what is gone, so it is plain buttons at once (`bare`), drawn as soon as the
// drawing files are there, and stays as it is if they never come. go and find: [attributes, words] of its buttons, the second one quieter.
function stuckPage(title, text, go, find) {
  const button = ([attr, label], at, kind) => `<button class="btn ${kind}" data-at="${at}" ${attr}>${label}</button>`;
  const model = () => ({ kind: 'find', tv: Net.tv, title: '', faces: [], tabs: [], cards: [{ type: 'none', pic: { cat: me.cat, look: me.look, mood: 'sad' }, title, text, go: { text: go[1], at: 'go' }, find: find && { text: find[1], at: 'find' } }] });
  app.innerHTML = `<div class="hall porch find stuck bare getting${Net.tv ? '' : ' drawnlong'}"><div class="scroller"><div><h1>${title}</h1><p>${text}</p>${button(go, 'go', 'hot')}${find ? button(find, 'find', 'line') : ''}</div></div></div>`; paintTabs();
  $('#holding')?.remove(); hallPage.model = model; hallPage.then = null; const box = $('.hall', app); // nothing of the page before may wait on top of it
  if (!$('#closet').hidden) { covered = { model }; return; }
  drawHall(model()).then(ok => ok && box.classList.remove('bare', 'getting'), e => console.warn('hall', e));
}
const gathering = () => cardPage('', [{ type: 'none', pic: { cat: 17, mood: 'happy' }, title: T('Gathering everyone’s results…') }], `<p>${T('Gathering everyone’s results…')}</p>`);
async function findMe() {
  view = 'find'; scene('day', 'lobby'); const say = T('Choose your name to bring your results and crowns to this device.'), back = T('Back');
  const show = (none, list = []) => cardPage(T('Who are you?'), [{ type: 'people', say, none, list: list.map((p, i) => ({ at: 'who' + i, cat: p.cat, look: p.look, name: p.name, text: p.text })), back }], `<p>${say}</p>${none ? `<p>${none}</p>` : ''}<div class="people">${list.map((p, i) => `<button data-at="who${i}" data-pid="${esc(p.pid)}" data-name="${esc(p.name)}" data-look="${esc(JSON.stringify(p.look))}" data-kitty="${p.cat}">${esc(p.name)}, ${p.text}</button>`).join('')}</div><button data-at="back" data-go="stats">${back}</button>`);
  show(T('Looking…')); let list = null; try { list = await Store.players(); } catch {}
  if (view !== 'find') return;
  list = list?.filter(p => p.pid !== me.pid).map(p => ({ pid: p.pid, name: clean(p.name) || T('Player'), cat: num(p.cat, 0, Art.cats.length - 1, 0), look: lookOf(p.look), text: `${plural(num(p.rounds, 0, 1e6, 0), 'round')}, ${dateOf(num(p.at, 0, 9e15, 0))}` }));
  show(!list ? T('The home server does not answer. Try again on your Wi-Fi.') : list.length ? '' : T('Nobody else has results here yet.'), list || []);
}
async function becomeMe(b) {
  me = { ...me, pid: b.dataset.pid, name: clean(b.dataset.name), cat: Art.awake(+b.dataset.kitty), look: lookOf(JSON.parse(b.dataset.look)) }; Local.set('me', me); dyed();
  await Store.sync(); go('stats');
}

/* ---------- Statistics ---------- */
const numbers = Numbers({ app, boardPage, gathering, byValue, records: () => records(), fix, tables: () => tables(), me: () => me, saved: () => savedLine(), kinds, dateOf, langOf, need, today: () => today(), here: () => view === 'stats', opened: () => paintTabs() });
function stats(fresh) { view = 'stats'; scene('day', 'lobby'); numbers.show(fresh); }

/* ---------- The household ---------- */
const house = Family({ app, byValue, tables: () => tables(), today, crowns: name => Core.winsInARow(tables(), name) });
async function family() {
  shutCloset();
  view = 'family'; scene('party', 'lobby'); Core.use(lang);
  paintTabs(); setTimeout(() => { if (view === 'family' && !$('.hall.house', app)) gathering(); }, 350); // an answer that comes at once needs no page to wait on
  await house.show(() => view === 'family');
}

/* ---------- The journey ---------- */
let world = 0;
function questNow(r) { const l = Quest.level(r.quest), n = Quest.progress(l, r.words, r.gold ?? -1, r.letters); return { l, n, stars: Quest.stars(l, n, Math.max(0, r.endAt - Date.now()) / 1000 / r.secs) }; }
const questExtra = r => { const q = questNow(r); Quest.keep(r.quest, q.stars); return { quest: r.quest, stars: q.stars, reached: q.n }; };
function paintAim() {
  const { l, n } = questNow(round), next = l.goals.find(g => n < g) || l.goals.at(-1), got = l.goals.filter(g => n >= g).length, was = +($('#aim').dataset.got || got), more = got > was && l.type !== 'cover';
  $('#aim').dataset.got = got; $('#aim').classList.toggle('done', got > 0); goalIs({ text: plain(Quest.goal(l, next)), n, of: next, stars: l.type === 'cover' ? null : got }, more);
  if (more) { Sound.play('chime'); pen?.burst(...pen.aim.middle(), 16, ['#ffdf5e', '#fff6c4'], ['star'], .8); }
  if (l.type === 'cover') { const used = new Set(round.words.flatMap(w => w[2] || [])); pen?.used(used); $('.board').querySelectorAll('[data-i]').forEach(g => g.classList.toggle('used', used.has(+g.dataset.i))); }
}
function questGo(id) {
  Core.use(lang); const l = Quest.level(id); goTo(Quest.worlds[+id[0]].id);
  startRound({ kind: 'solo', quest: id, letters: [...l.letters], size: l.size, secs: l.secs, ...(l.gold >= 0 ? { gold: l.gold } : {}) });
}
// The map of a world, as trail.js draws it. picked: the board that was touched.
function mapOf(picked) {
  const got = Quest.known(), ids = Quest.ids(world), here = Quest.worlds[world], opened = Quest.open(ids[0], got), won = Quest.won(got).includes(here.id), first = ids.find(k => !got[k]), id = picked || first || ids[0], at = ids.indexOf(id), l = opened && Quest.level(id);
  return { kind: 'map', id, title: T(here.name), sum: `${ids.reduce((s, k) => s + (got[k] || 0), 0)} / 24`, cat: me.cat, look: me.look, before: world > 0, after: world < Quest.worlds.length - 1, stops: ids.map((k, i) => ({ id: k, n: i + 1, stars: got[k] || 0, shut: !Quest.open(k, got) })), at: opened ? at : -1,
    next: l ? { title: T('Board {0}', at + 1), lines: [T('{0} in {1}', Quest.goal(l), mmss(l.secs)), l.type === 'cover' ? T('Two stars with a quarter of the time left, three with half.') : T('★★ at {0}, ★★★ at {1}', l.goals[1], l.goals[2]), ...(at === 7 && !won ? [T('Finish board 8 and this place becomes yours as a background.')] : [])], go: got[id] ? T('Play it again') : T('Play') } : { title: '', lines: [T('Finish {0} to open this world.', placeName(Quest.worlds[world - 1].id).toLowerCase())], go: '' },
    mine: won ? place === here.id ? T('Go back to the living room') : T('Use this place everywhere') : '' };
}
function journey(w, picked) {
  Core.use(lang); const was = view === 'journey' && document.activeElement?.dataset?.at; view = 'journey'; scene('day', 'lobby');
  const got = Quest.known(); world = w ?? +(Quest.worlds.flatMap((_, k) => Quest.ids(k)).find(id => !got[id]) || '3-7')[0]; const here = Quest.worlds[world]; goTo(here.id); const model = () => mapOf(picked), m = model(), way = (at, n, on, name) => `<button data-at="${at}" data-world="${world + n}" ${on ? '' : 'disabled'} aria-label="${name}"></button>`;
  hallPage(() => {
    app.innerHTML = `<div class="hall porch map"><h1>${m.title}</h1><p>${m.sum} ★</p>${way('before', -1, m.before, T('Previous world'))}${way('after', 1, m.after, T('Next world'))}
      ${m.stops.map((s, i) => `<button class="knot" data-at="knot${i}" data-knot="${s.id}" aria-pressed="${i === m.at}" ${s.shut ? 'disabled' : ''} aria-label="${T('Board {0}', s.n)}, ${s.stars} ★"></button>`).join('')}
      <h2>${m.next.title}</h2>${m.next.lines.map(x => `<p>${x}</p>`).join('')}${m.next.go ? `<button data-at="go" data-act="quest-go" data-id="${m.id}">${m.next.go}</button>` : ''}${m.mine ? `<button data-at="mine" data-act="use-place" data-id="${here.id}">${m.mine}</button>` : ''}</div>`;
    paintTabs(); if (was) $(`.map [data-at="${was}"]:not(:disabled)`)?.focus();
  }, model);
}
// How an adventure board went, as trail.js draws it: the bit of the path around it is this stop, the way to the next one, and the one after it.
let newWear = null; // what the wardrobe got with it (closet.js)
function endOf(r, prize) {
  const l = Quest.level(r.quest), no = id => +id[2] + 1, next = r.stars && Quest.next(r.quest) || '', after = next && Quest.next(next), far = after && after[0] === next[0] ? { far: no(after) } : {}, here = Quest.worlds[+r.quest[0]], won = Shop.of(r, me.pid), [, n, unit] = plural(r.reached, l.type === 'cover' ? 'letter' : l.type === 'points' ? 'point' : 'word').match(/^(\S+)\s+(.*)$/), play = (at, text, id, hot) => ({ at, text, act: 'quest-go', id, hot });
  return { pic: { cat: me.cat, look: me.look, mood: r.stars ? 'love' : 'sad' }, title: r.stars ? T(['', 'Goal reached!', 'Superb!', 'Purrfection!'][r.stars]) : T('Almost! Try again.'), stars: r.stars, reached: [n, T('{0} out of {1}', unit, l.goals[0])], coins: won ? '+' + plural(won, 'button') : '', goal: r.stars && ['points', 'words'].includes(l.type) ? '' : Quest.goal(l),
    path: next ? { did: no(r.quest), stars: r.stars, say: T('Board won'), next: no(next), now: next[0] === r.quest[0] ? T('Next stop') : placeName(Quest.worlds[+next[0]].id), ...far } : { did: no(r.quest), stars: r.stars, lost: !r.stars, say: r.stars ? T('The whole journey is done!') : T('Still to win') },
    prize: prize ? { title: T('You win {0}!', placeName(here.id).toLowerCase()), say: T('It is now a background you can choose in the settings.'), go: { at: 'prize', text: T('Use this place everywhere'), act: 'use-place', id: here.id } } : null,
    buttons: [...(next ? [play('next', T('Next board'), next, true)] : []), play('again', T('Play it again'), r.quest, !next), { at: 'map', text: T('Map'), act: 'journey', id: '' }], wear: newWear && { icons: newWear.slice(0, 3), text: T('{0} new accessories', newWear.length) } };
}
// The same in writing, with the real buttons.
const endPage = e => { const button = b => `<button data-act="${b.act}" data-id="${b.id}" data-at="${b.at}">${b.text}</button>`; return `<p class="stars" role="img" aria-label="${T('{0} of 3 stars', e.stars)}"></p><p>${e.reached.join(' ')}${e.coins ? `, <b class="coin">${e.coins}</b>` : ''}</p>${e.goal ? `<p>${e.goal}</p>` : ''}<p>${e.path.did}: ${e.path.say}${e.path.now ? `. ${e.path.next}: ${e.path.now}` : ''}</p>${e.prize ? `<h2>${e.prize.title}</h2><p>${e.prize.say}</p>${button(e.prize.go)}` : ''}${e.buttons.map(button).join('')}${e.wear ? `<button data-act="closet" data-at="wear">${e.wear.text}</button>` : ''}`; };
function questEnd(r, played) {
  if (veiled('party', 'quest-end', () => questEnd(r, played))) return;
  const prize = r.quest.endsWith('-7') && !!r.stars && !Store.all().some(x => x.id !== r.id && x.quest === r.quest && x.stars);
  view = 'quest-end'; shown = r; newWear = null; scene('party', 'results'); if (r.stars) Sound.play(prize || r.stars > 1 ? 'fanfare' : 'go'); else Sound.play('sad', me.cat);
  boardPage(() => { const end = endOf(r, prize); return { title: end.title, end, letters: r.letters, size: r.size, mine: r.w.map(x => x[0]), rule: { quest: r.quest } }; }, false, 'questend', () => { hall?.begin({}); if (prize) { Fx.confetti(150); Fx.cannon(-1, 50); Fx.cannon(1, 50); } else if (r.stars) Fx.confetti(r.stars * 30); });
  if (Store.saves) askHome(true); setTimeout(() => { if (view === 'quest-end') earned(); }, 3500);
}
// Places won by anyone in the house can be used on every device, the TV included.
let askedHome = 0;
async function askHome(now) {
  if (!Store.saves || (!now && Date.now() - askedHome < 60000)) return; askedHome = Date.now();
  try { const d = await Store.family(0, today(), lang), won = Quest.worlds.filter((_, w) => d.players.some(p => p.quest?.[`${w}-7`])).map(w => w.id); Local.set('placesHome', won); paintMixer(); } catch {}
}
