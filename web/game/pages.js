// Results on the home server, statistics, the household and the journey: the pages around stats.js, family.js and quest.js.
/* ---------- Results kept by the home server ---------- */
const savedLine = () => !Store.saves ? '' : `<p class="soft savedline">${Store.state === 'saved' ? T('Saved on your home server too.') : T('Waiting for the home server. Nothing is lost: it will be sent later.')} <button class="linkish" data-act="find">${T('Find my results')}</button></p>`;
async function findMe() {
  view = 'find'; scene('day', 'lobby'); app.innerHTML = `<div class="stack panel" style="max-width:560px;margin:auto"><h1>${T('Who are you?')}</h1><p>${T('Choose your name to bring your results and crowns to this device.')}</p><div class="people"><p class="soft">${T('Looking…')}</p></div><button class="btn line" data-go="stats">${T('Back')}</button></div>`;
  let list = null; try { list = await Store.players(); } catch {}
  if (view !== 'find') return;
  list = list?.filter(p => p.pid !== me.pid);
  $('.people').innerHTML = !list ? `<p>${T('The home server does not answer. Try again on your Wi-Fi.')}</p>` : !list.length ? `<p>${T('Nobody else has results here yet.')}</p>` : list.map(p => `<button data-pid="${esc(p.pid)}" data-name="${esc(p.name)}" data-look="${esc(JSON.stringify(lookOf(p.look)))}" data-kitty="${num(p.cat, 0, Art.cats.length - 1, 0)}">${Art.head(num(p.cat, 0, Art.cats.length - 1, 0), 'idle', lookOf(p.look))}<span><b>${esc(p.name)}</b>${plural(num(p.rounds, 0, 1e6, 0), 'round')}, ${dateOf(num(p.at, 0, 9e15, 0))}</span></button>`).join('');
}
async function becomeMe(b) {
  me = { ...me, pid: b.dataset.pid, name: clean(b.dataset.name), cat: Art.awake(+b.dataset.kitty), look: lookOf(JSON.parse(b.dataset.look)) }; Local.set('me', me); dyed();
  await Store.sync(); go('stats');
}

/* ---------- Statistics ---------- */
const numbers = Numbers({ app, board, wordButtons, boardAndWords, word, byValue, records: () => records(), fix, tables: () => tables(), me: () => me, saved: () => savedLine(), kinds, dateOf, langOf, need, today: () => today(), here: () => view === 'stats', opened: () => paintTabs() });
function stats(fresh) { view = 'stats'; scene('day', 'lobby'); numbers.show(fresh); }

/* ---------- The household ---------- */
const house = Family({ app, words: wordButtons, word, byValue, tables: () => tables(), today, crowns: name => Core.winsInARow(tables(), name) });
async function family() {
  shutCloset();
  view = 'family'; scene('party', 'lobby'); Core.use(lang);
  app.innerHTML = `<div class="stack center"><div class="bigcat">${Art.cat(17, 'happy')}</div><p>${T('Gathering everyone’s results…')}</p></div>`;
  await house.show(() => view === 'family');
}

/* ---------- The journey ---------- */
let world = 0;
function questNow(r) { const l = Quest.level(r.quest), n = Quest.progress(l, r.words, r.gold ?? -1, r.letters); return { l, n, stars: Quest.stars(l, n, Math.max(0, r.endAt - Date.now()) / 1000 / r.secs) }; }
const questExtra = r => { const q = questNow(r); Quest.keep(r.quest, q.stars); return { quest: r.quest, stars: q.stars, reached: q.n }; };
function paintAim() {
  const { l, n } = questNow(round), next = l.goals.find(g => n < g) || l.goals.at(-1), got = l.goals.filter(g => n >= g).length, was = +($('#aim').dataset.got || 0);
  $('#aim').dataset.got = got; $('#aim').classList.toggle('done', got > 0);
  $('#aim').innerHTML = `<b>${Quest.goal(l, next)}</b><i style="--p:${Math.min(1, n / next).toFixed(3)}"></i><span>${n}/${next}</span>${l.type === 'cover' ? '' : [0, 1, 2].map(i => star(i < got)).join('')}`;
  if (got > was && l.type !== 'cover') { Sound.play('chime'); const [x, y] = Fx.mid($('#aim')); Fx.burst(x, y, 16, ['#ffdf5e', '#fff6c4'], ['star'], .8); Fx.anim($('#aim'), [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 420 }); }
  if (l.type === 'cover') { const used = new Set(round.words.flatMap(w => w[2] || [])); $('.board').querySelectorAll('[data-i]').forEach(g => g.classList.toggle('used', used.has(+g.dataset.i))); $('.board').querySelectorAll('[data-t]').forEach(g => g.classList.toggle('used', used.has(+g.dataset.t))); }
}
function questGo(id) {
  Core.use(lang); const l = Quest.level(id); goTo(Quest.worlds[+id[0]].id);
  startRound({ kind: 'solo', quest: id, letters: [...l.letters], size: l.size, secs: l.secs, ...(l.gold >= 0 ? { gold: l.gold } : {}) });
}
function journey(w, picked) {
  Core.use(lang); view = 'journey'; scene('day', 'lobby');
  const got = Quest.known(), first = Quest.worlds.flatMap((_, k) => Quest.ids(k)).find(id => !got[id]) || '3-7';
  world = w ?? +first[0]; const ids = Quest.ids(world), here = Quest.worlds[world], opened = Quest.open(ids[0], got), id = picked || (first[0] === String(world) ? first : ids[0]), won = Quest.won(got).includes(here.id);
  goTo(here.id);
  const l = opened && Quest.level(id), tall = [[14, 91], [44, 78], [84, 65], [60, 47], [18, 41], [16, 22], [52, 11], [87, 9]], wide = [[6, 76], [17, 40], [30, 68], [43, 32], [57, 64], [69, 28], [81, 60], [94, 32]];
  // The path goes up on a phone held upright and across on a wide screen: same stops, two drawings.
  const path = (at, cls) => { const d = at.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = at[i - 1], turn = Math.abs(a - x) < 30 && Math.abs(b - y) > 12 && cls === 'up'; return turn ? `C${a + (i === 3 ? 14 : -14)} ${b - (b - y) * .4} ${x + (i === 3 ? 30 : -12)} ${y + (b - y) * .2} ${x} ${y}` : `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; }).join(''); return `<svg class="${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="under" d="${d}"/><path d="${d}"/></svg>`; };
  const sum = ids.reduce((s, k) => s + (got[k] || 0), 0), at = ids.indexOf(id);
  app.innerHTML = `<div class="journey stack"><div class="bar"><button class="btn line" data-world="${world - 1}" ${world ? '' : 'disabled'} aria-label="${T('Previous world')}">‹</button><div class="stack center"><h1>${T(here.name)}</h1><p class="sum"><b><i>★</i> ${sum} / 24</b></p></div><button class="btn line" data-world="${world + 1}" ${world < Quest.worlds.length - 1 ? '' : 'disabled'} aria-label="${T('Next world')}">›</button></div>
    <div class="trailmap">${path(tall, 'up')}${path(wide, 'across')}${ids.map((k, i) => { const on = Quest.open(k, got), n = got[k] || 0; return `<button class="knot ${n ? 'done' : ''} ${i === 7 ? 'last' : ''}" style="--x:${tall[i][0]}%;--y:${tall[i][1]}%;--x2:${wide[i][0]}%;--y2:${wide[i][1]}%" data-knot="${k}" aria-pressed="${k === id && opened}" ${on ? '' : 'disabled'} aria-label="${T('Board {0}', i + 1)}, ${n} ★"><b>${i === 7 ? Art.crownIcon(3) : i + 1}</b>${on ? '' : `<i class="shut">${Art.lock(0)}</i>`}${n ? `<span>${[1, 2, 3].map(s => star(s <= n)).join('')}</span>` : ''}</button>`; }).join('')}${opened ? `<div class="walker ${tall[at][0] > 70 ? 'left' : ''}" style="--x:${tall[at][0]}%;--y:${tall[at][1]}%;--x2:${wide[at][0]}%;--y2:${wide[at][1]}%">${Art.cat(me.cat, 'happy', 0, me.look)}</div>` : ''}</div>
    <div class="panel next">${l ? `<div><h2>${T('Board {0}', at + 1)}</h2><p>${T('{0} in {1}', Quest.goal(l), mmss(l.secs))}</p><p>${l.type === 'cover' ? T('Two stars with a quarter of the time left, three with half.') : T('★★ at {0}, ★★★ at {1}', l.goals[1], l.goals[2])}</p>${at === 7 && !won ? `<p>${T('Finish board 8 and this place becomes yours as a background.')}</p>` : ''}</div><button class="btn hot" data-act="quest-go" data-id="${id}">${got[id] ? T('Play it again') : T('Play')}</button>` : `<p>${T('Finish {0} to open this world.', placeName(Quest.worlds[world - 1].id).toLowerCase())}</p>`}</div>
    ${won ? `<button class="btn line mine" data-act="use-place" data-id="${here.id}">${place === here.id ? T('Go back to the living room') : T('Use this place everywhere')}</button>` : ''}</div>`;
}
// The bit of the path around the board just played: this stop, the way to the next one, and the one after it.
function questPath(r, next) {
  const no = id => +id[2] + 1, after = next && Quest.next(next), far = after && after[0] === next[0] ? after : '';
  const stop = (id, cls, stars, say) => `<div class="stop ${cls}"><b>${no(id)}</b>${stars ? `<span>${[1, 2, 3].map(i => star(i <= stars)).join('')}</span>` : ''}${say ? `<small>${say}</small>` : ''}</div>`;
  const face = `<div class="walks">${Art.head(me.cat, r.stars ? 'love' : 'sad', me.look)}</div>`;
  if (!next) return `<div class="panel steps1 ${r.stars ? '' : 'missed'}">${face}${stop(r.quest, r.stars ? 'did' : 'now', r.stars, r.stars ? T('The whole journey is done!') : T('Still to win'))}</div>`;
  return `<div class="panel steps2">${stop(r.quest, 'did', r.stars, T('Board won'))}<div class="between2"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${['edge', 'wool', 'ply'].map(c => `<path class="${c}" d="M-12 14C22 44 72 40 112 8"/>`).join('')}</svg>${face}</div>${stop(next, 'now', 0, next[0] === r.quest[0] ? T('Next stop') : placeName(Quest.worlds[+next[0]].id))}<div class="dots"></div>${far ? stop(far, 'far', 0, '') : ''}</div>`;
}
function questEnd(r, played) {
  const l = Quest.level(r.quest), n = r.reached, w = +r.quest[0], last = r.quest.endsWith('-7'), next = r.stars && Quest.next(r.quest);
  const before = Store.all().some(x => x.id !== r.id && x.quest === r.quest && x.stars), prize = last && r.stars && !before;
  view = 'quest-end'; shown = r; scene('party', 'results');
  app.innerHTML = `<div class="stack"><div class="stack center questend"><div class="bigcat">${Art.cat(me.cat, r.stars ? 'love' : 'sad', 0, me.look)}</div><h1 class="slam">${r.stars ? T(['', 'Goal reached!', 'Superb!', 'Purrfection!'][r.stars]) : T('Almost! Try again.')}</h1><div class="stars big3" role="img" aria-label="${T('{0} of 3 stars', r.stars)}">${[1, 2, 3].map(i => star(i <= r.stars)).join('')}</div>
    <div class="reached"><p>${T('{0} out of {1}', plural(n, l.type === 'cover' ? 'letter' : l.type === 'points' ? 'point' : 'word').replace(/^\d+/, '<b>$&</b>'), l.goals[0])}</p>${coins(Shop.of(r, me.pid))}</div>${r.stars && ['points', 'words'].includes(l.type) ? '' : `<p class="aimed">${Quest.goal(l)}</p>`}${questPath(r, next)}${prize ? `<div class="panel prize"><h2>${T('You win {0}!', placeName(Quest.worlds[w].id).toLowerCase())}</h2><p>${T('It is now a background you can choose in the settings.')}</p><button class="btn" data-act="use-place" data-id="${Quest.worlds[w].id}">${T('Use this place everywhere')}</button></div>` : ''}
    <div class="onward">${next ? `<button class="btn hot" data-act="quest-go" data-id="${next}">${T('Next board')}</button>` : ''}<button class="btn ${next ? 'line' : 'hot'}" data-act="quest-go" data-id="${r.quest}">${T('Play it again')}</button><button class="btn line" data-act="journey">${T('Map')}</button></div><div id="newwear"></div></div>
    <div class="two top">${boardAndWords(r.letters, r.size, r.w.map(x => x[0]), null, false, false, { quest: r.quest })}</div></div>`;
  if (prize) { Sound.play('fanfare'); Fx.confetti(150); Fx.cannon(-1, 50); Fx.cannon(1, 50); } else if (r.stars) { Sound.play(r.stars > 1 ? 'fanfare' : 'go'); Fx.confetti(r.stars * 30); } else Sound.play('sad', me.cat);
  app.querySelectorAll('.big3 .star.on').forEach((s, i) => Fx.anim(s, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.4)' }, { transform: 'none' }], { duration: 520, delay: 250 + i * 280, fill: 'backwards' }));
  if (Store.saves) askHome(true); setTimeout(() => { if (view === 'quest-end') earned(); }, 3500);
}
// Places won by anyone in the house can be used on every device, the TV included.
let askedHome = 0;
async function askHome(now) {
  if (!Store.saves || (!now && Date.now() - askedHome < 60000)) return; askedHome = Date.now();
  try { const d = await Store.family(0, today(), lang), won = Quest.worlds.filter((_, w) => d.players.some(p => p.quest?.[`${w}-7`])).map(w => w.id); Local.set('placesHome', won); if (!$('#mixer').hidden) paintPlace(); } catch {}
}
