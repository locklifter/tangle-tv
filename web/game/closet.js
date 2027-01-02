// Showing off, the wardrobe and the page of the shop (its prices are in shop.js).
/* ---------- Showing off on the big screen ---------- */
function feats() {
  const now = party?.g && party.g.phase !== 'final' ? `p-${party.code}-${party.g.t0}-` : null, all = records().filter(r => r.kind !== 'table' && !r.players && !(now && r.id?.startsWith(now)));
  const days = all.filter(r => r.kind === 'daily').map(r => r.day);
  return Brag.pick({ records: all, crown: Core.winsInARow(tables(), me.name, me.pid), days: Core.streak(days, today()), stars: Quest.total(), wear: things().filter(x => x.got).length });
}
const bragButton = () => party?.g?.big ? `<button class="btn line bragbtn" data-act="brag">${T('Show off on the TV')}</button>` : '';
function openBrag() { const f = feats(); $('#brag').innerHTML = `<div class="bar"><h2 class="grow">${T('Show off on the TV')}</h2><button class="btn line" data-act="bragdone">${T('Done')}</button></div>${f.length ? `<div class="feats">${Brag.list(f)}</div>` : `<p>${T('Finish a round first, then you’ll have something to show off.')}</p>`}`; $('#brag').hidden = false; }
let bragAt = 0;
function showOff(kind, answer) {
  const f = feats().find(x => x[0] === kind); if (!f || !party || !answer && Date.now() - bragAt < 3000) return;
  bragAt = Date.now(); party.bg1 = [Date.now() % 1e8, ...f]; publishMine(); $('#brag').hidden = true; navigator.vibrate?.([20, 40, 20]); Sound.play('love', me.cat);
}
// Somebody shows off on the TV: the other phones may show the same thing of theirs, as long as it is up there.
let dared = null;
function dareMe(g) {
  const b = g?.boast, on = b && b.pid !== me.pid && !b.in.includes(me.pid) && g.seats.includes(me.pid) && !party?.h && ['lobby', 'results', 'final'].includes(g.phase), at = on ? g.seats.indexOf(b.pid) : -1, box = $('#dare');
  if (at < 0) { box.hidden = true; if (!b) dared = null; return; }
  if (dared === b.id) return; dared = b.id;
  const mine = feats().find(x => x[0] === b.feat[0]), who = (party.peers || []).map(x => x.data?.p).find(p => p?.pid === b.pid); if (!mine) { box.hidden = true; return; }
  box.innerHTML = Brag.dare(b, esc(clean(String(who?.name || '')) || T('Player')), Math.round(num(g.cats[at], 0, Art.cats.length - 1, 0)), lookOf(who?.look), mine); box.hidden = false; navigator.vibrate?.(30);
}

/* ---------- The wardrobe ---------- */
const things = () => Wear.state(records().filter(r => r.kind !== 'table' && !r.players));
// Takes off what this player's results no longer earn, after the missions change.
// What was bought stays on until the home server has said what this player owns.
function tidyLook() {
  const mine = x => !Store.balance().known || owned(x.id), c = Shop.items.find(x => x.cat === me.cat); if (c && !mine(c)) { me.cat = Art.order[0]; Local.set('me', me); }
  if (!me.look?.some(Boolean)) return; const got = things().filter(x => x.got), at = (slot, n) => x => x.slot === slot && x.n === n;
  const look = me.look.map((n, slot) => { const x = Shop.items.find(at(slot, n)); return n && (x ? mine(x) : got.some(at(slot, n))) ? n : 0; }); if (look.join() !== me.look.join()) setLook(look);
}
// The thread and the skin are for the boards on this device; the TV keeps its own.
const dyed = () => { if (!Net.tv) { Art.dye(me.look?.[4] || 0); Art.reskin(me.look?.[5] || 0); } };
function setLook(look) { me.look = look; Local.set('me', me); dyed(); }
// The wardrobe also holds what was bought. The shop's things are not counted with those that are won by playing.
// With a board from the shop comes the plain one, to go back to it.
const closetThings = () => { const mine = Shop.items.filter(x => x.slot !== undefined && owned(x.id)).map(x => ({ ...x, tier: 0, got: true, need: 1, how: 'From the shop' })); return [...things(), ...mine, ...(mine.some(x => x.slot === 5) ? [{ id: 'b0', slot: 5, n: 0, name: 'Classic', tier: 0, got: true, need: 1, how: 'The first one' }] : [])].sort((a, b) => a.slot === 5 && b.slot === 5 ? a.n - b.n : 0); };
// The wardrobe has a tab for each kind of thing. Spools and threads share one.
let rack = 0, rxSlot = 0, glad = 0;
const racks = () => [['Hats', [0], { id: 'h1', slot: 0, n: 1 }], ['Glasses', [1], { id: 'g2', slot: 1, n: 2 }], ['Neck', [2], { id: 'n3', slot: 2, n: 3 }], ['Spools', [3, 4], { slot: 3, n: 1 }], ['Reactions', null, null], ['Boards', [5], { slot: 5, n: me.look?.[5] || 0 }]];
// What the wardrobe has to show (fitting.js draws it).
function closetOf() {
  const all = closetThings(), cat = party?.g ? myCat() : me.cat, tabs = racks().map(([name, slots, x], i) => ({ i, name: T(name), slots, x })).filter(t => !t.slots || all.some(x => t.slots.includes(x.slot))); if (!tabs.some(t => t.i === rack)) rack = 0;
  const thing = ({ id, slot, n, rx }) => ({ id, slot, n, rx }), cell = x => ({ id: x.id, x: thing(x), got: !!x.got, on: !!x.got && (me.look?.[x.slot] || 0) === x.n, name: x.got ? T(x.name) : '', how: (x.got ? '✓ ' : '') + T(x.how), tier: x.tier, tag: x.tier ? T(['', 'Rare', 'Legendary'][x.tier]) : '', now: x.now, need: x.need }), mine = Shop.items.filter(x => x.rx && owned(x.id)).map(x => x.rx), five = myRx(), known = [...Emote.free, ...mine];
  return { kind: 'closet', cat, look: me.look, glad, title: T('Wardrobe'), done: $('#tabs').hidden ? T('Done') : '', note: rack === 0 && party?.g?.crowns?.[party.g.seats.indexOf(me.pid)] > 0 ? T('Your crown takes the place of the hat for now.') : '',
    things: [...all.map(thing), ...known.map(rx => ({ rx }))], tabs: tabs.map(({ i, name, x }) => ({ i, name, x, on: i === rack })),
    racks: (racks()[rack][1] || []).map(slot => ({ title: slot === 4 ? T('Thread') : '', kind: ['small', 'small', 'small', 'spools', 'long', 'boards'][slot], cells: all.filter(x => x.slot === slot).map(cell) })).filter(r => r.cells.length),
    // Which reactions the phone shows: touch one of the five places, then the reaction that goes there.
    rx: rack !== 4 ? null : { hint: T(known.length > 5 ? 'Your five for the TV. Touch a place, then the reaction you want there.' : 'Your five for the TV. The shop has more.'), five, slot: rxSlot, all: known.map(id => ({ id, name: T(Emote.all[id].name), say: five.includes(id) ? T('Spot {0}', five.indexOf(id) + 1) : '' })) } };
}
// keep: the list stays where it is.
function drawCloset(keep) {
  const box = $('#closet'), m = closetOf(), as = JSON.stringify([m, lang]), at = $('.scroller', box); if (at && drawCloset.as === as) return; drawCloset.as = as;
  const top = keep && at ? at.scrollTop : 0, high = at ? at.firstElementChild.style.height : '', size = at?.style.cssText || '', e = box.contains(document.activeElement) && document.activeElement.dataset.at;
  const ware = c => `<button data-wear="${c.id}" data-at="w${c.id}" ${c.got ? `aria-pressed="${c.on}"` : 'disabled'} aria-label="${c.name || T('A surprise')}. ${c.how}${!c.got && c.need > 1 ? `, ${c.now}/${c.need}` : ''}">${c.name || c.how}</button>`;
  showHall(() => {
    box.innerHTML = `<div class="hall porch closet drawnlong"><h2>${m.title}</h2><i class="mirror" data-at="mirror"></i>${m.done ? `<button data-act="closetdone" data-at="done">${m.done}</button>` : ''}<div class="racktabs" role="group" aria-label="${m.title}">${m.tabs.map(t => `<button data-rack="${t.i}" data-at="rack${t.i}" aria-pressed="${t.on}">${t.name}</button>`).join('')}</div>
      <div class="scroller" style="${size}"><div style="height:${high}">${m.note ? `<p>${m.note}</p>` : ''}${m.racks.map(r => `${r.title ? `<h2>${r.title}</h2>` : ''}<div class="wearables ${r.kind}">${r.cells.map(ware).join('')}</div>`).join('')}${m.rx ? `<p>${m.rx.hint}</p><div class="myfive">${m.rx.five.map((id, i) => `<button data-rxslot="${i}" data-at="slot${i}" aria-pressed="${i === rxSlot}" aria-label="${T('Spot {0}', i + 1)}: ${T(Emote.all[id].name)}"></button>`).join('')}</div><div class="allrx">${m.rx.all.map((x, i) => `<button data-rxpick="${x.id}" data-at="pick${i}">${x.name} ${x.say}</button>`).join('')}</div>` : ''}</div></div></div>`;
    $('.scroller', box).scrollTop = top; if (e) $(`[data-at="${e}"]`, box)?.focus({ preventScroll: true });
  }, closetOf);
}
function rxPut(id) {
  const five = myRx(), from = five.indexOf(id); if (from >= 0) five[from] = five[rxSlot]; five[rxSlot] = id; me.rx = five; Local.set('me', me); rxSlot = (rxSlot + 1) % 5; drawCloset(true);
  const [x, y] = Fx.mid($('.mirror')); Emote.fly(id, x, y, party?.g ? myCat() : me.cat, me.look, true); Sound.play(Emote.all[id].sound || id, me.cat);
}
function openCloset() {
  const box = $('#closet'); $('#earned').hidden = true; if (!box.hidden) return; covered = $('.hall', app) ? { model: hallPage.model, then: hallPage.then } : null; box.hidden = false; document.body.classList.add('dressing'); paintTabs(); drawCloset();
}
// Puts it away; the page that comes next takes the stage. closeCloset goes back to the one that was there.
function shutCloset() { const box = $('#closet'); if (box.hidden) return; box.hidden = true; box.innerHTML = ''; document.body.classList.remove('dressing'); hallPage.model = covered?.model; hallPage.then = covered?.then; covered = null; }
function closeCloset() { shutCloset(); paintTabs(); if (view === 'home') home(); else if (view === 'phone') { party.seen = ''; phoneView(); } else if ($('.hall.porch', app)) porchAgain(); if (!$('.hall', app)) leaveStage(); }
function putOn(id) {
  const x = closetThings().find(x => x.id === id); if (!x?.got) return;
  const look = wearing(me.look?.[x.slot] === x.n ? { ...x, n: 0 } : x); setLook(look); if (look[x.slot]) glad++; drawCloset(true);
  Sound.play(look[x.slot] ? 'love' : 'tap', me.cat); if (party) publishMine(); Store.sync?.();
}
// The buttons that yesterday's puzzle brought, shown once on the front page. The server pays them the day after.
const nth = n => lang === 'fr' ? n + (n === 1 ? 'er' : 'e') : n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
function paidDay() {
  if (view !== 'home' || Net.tv || !$('#prize').hidden) return false;
  const days = Store.balance().days, seen = Local.get('daysSeen', []), fresh = Object.keys(days).filter(d => !seen.includes(d)).sort(); if (!fresh.length) return false;
  Local.set('daysSeen', [...seen, ...fresh].slice(-40));
  const box = $('#earned'), last = days[fresh.at(-1)], sum = fresh.reduce((s, d) => s + days[d].n, 0), day = fresh.at(-1).slice(0, 10);
  const name = fresh.length > 1 ? T('Your last daily puzzles') : day === Core.dayBefore(today()) ? T('Yesterday’s puzzle') : T('Puzzle of {0}', new Date(day + 'T12:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long' }));
  box.innerHTML = `${Art.button()}<span class="what"><b>+${plural(sum, 'button')}</b>${name}${fresh.length === 1 && last.of > 1 ? T(': {0} out of {1}', nth(last.place), last.of) : ''}</span>`;
  box.dataset.act = 'spend'; box.classList.add('paid'); box.hidden = false; clearTimeout(box.timer); Sound.play('love', me.cat);
  if (!Fx.still.matches) setTimeout(() => { const r = box.getBoundingClientRect(); if (r.width) Fx.burst(r.left + 40, r.top + r.height / 2, 14, ['#ffdf5e', '#fff6c4', '#ff8fc0'], ['star', 'pom'], .7); }, 350);
  box.timer = setTimeout(() => { box.hidden = true; }, 10000); return true;
}
// What the household's places will bring tomorrow.
const dayPrize = alone => Store.saves ? `<div class="panel dayprize"><h3>${T('To win, given tomorrow')}</h3><ol>${(alone ? [Shop.daily.alone] : Shop.daily.places).map((n, i) => `<li class="p${i + 1}">${alone ? '' : `<em>${nth(i + 1)}</em>`}${Art.button()}<b>${n}</b></li>`).join('')}</ol>${alone ? '' : `<p>${T('And {0} for everyone else', plural(Shop.daily.rest, 'button'))}</p>`}</div>` : '';
// Says so when something new was earned. The first look at an older player's results counts as one piece of news.
function earned() {
  if (Net.tv || (party?.h && !party.playing)) return;
  if (paidDay()) return;
  const got = things().filter(x => x.got), seen = Local.get('wearSeen', []), fresh = got.filter(x => !seen.includes(x.id)); if (!fresh.length) return;
  Local.set('wearSeen', got.map(x => x.id)); const box = $('#earned'); box.dataset.act = 'closet'; box.classList.remove('paid');
  if (fresh.length < 4) return showPrizes(fresh); // more than that is an older player's results on a new device
  if (view === 'quest-end' && $('.soloboard')) { newWear = fresh.map(x => x.id); boardPage(rereading.of, true, rereading.mark); Sound.play('love', me.cat); return; } // after an adventure board there is a place for it in the page, under the buttons
  box.innerHTML = `${fresh.slice(0, 3).map(x => `<span class="unlock">${Art.wearIcon(x.id)}${Art.lock(x.tier)}</span>`).join('')}<span class="what"><b>${fresh.length > 1 ? T('{0} new accessories!', fresh.length) : T('New: {0}!', T(fresh[0].name))}</b>${T('Touch to dress up')}</span>`;
  box.hidden = false; Sound.play('tap', me.cat); clearTimeout(box.timer);
  setTimeout(() => { if (box.hidden) return; Sound.play('love', me.cat); box.querySelectorAll('.unlock').forEach(u => { const r = u.getBoundingClientRect(); Fx.burst(r.left + r.width / 2, r.top + r.height / 2, 12, ['#ffdf5e', '#fff6c4', '#ff8fc0'], ['star', 'pom'], .7); }); }, Fx.still.matches ? 0 : 900); box.timer = setTimeout(() => { box.hidden = true; }, 8000);
}

// The great moment: a padlock fills the screen, opens, and the companion wears what it hid.
let prizes = [];
const wearing = x => [0, 1, 2, 3, 4, 5].map(i => i === x.slot ? x.n : me.look?.[i] || 0);
function showPrizes(list) { prizes = list; $('#closet').hidden || closeCloset(); prizeNow(); }
function prizeNow() {
  const x = prizes[0], tier = x?.price ? x.price < 6000 ? 1 : 2 : x?.tier, box = $('#prize'); if (!x) { box.hidden = true; shutPane(box); box.innerHTML = ''; document.body.classList.remove('prizing'); return; }
  const m = { kind: 'prize', ...pictureOf(x), tier, bought: !!x.price, kick: T(x.price ? 'Bought!' : 'A surprise!'), name: T(x.name), tag: x.tier ? T(['', 'Rare', 'Legendary'][x.tier]) : '', how: T(x.price ? 'From the shop' : x.how), yes: T(!x.price ? 'Wear it' : x.slot < 3 ? 'Wear it now' : 'Use it now'), no: T(prizes.length > 1 ? 'Next one' : 'Later'), open: false, since: performance.now() };
  box.innerHTML = `<div class="winpage"><p class="kick">${m.kick}</p><i class="hidden-thing" data-at="thing" aria-hidden="true"></i><div class="told"><h2>${m.name}</h2>${m.tag ? `<em class="tag${x.tier}">${m.tag}</em>` : ''}<p>✓ ${m.how}</p><div class="row"><button class="btn" data-act="prizeon" data-at="yes">${m.yes}</button><button class="btn line" data-act="prizenext" data-at="no">${m.no}</button></div></div></div>`;
  box.className = 'tier' + tier; box.hidden = false; document.body.classList.add('prizing'); showPane(box, m); Sound.play(x.price ? 'buy' : 'unlock'); navigator.vibrate?.([30, 250, 30, 250, 30]); clearTimeout(box.timer);
  box.timer = setTimeout(() => {
    if (box.hidden || prizes[0] !== x) return; box.classList.add('open'); m.open = true; const drawn = box.classList.contains('painted') && pane.d; if (drawn) drawn.reveal(); navigator.vibrate?.(80);
    const ink = drawn ? drawn.S : Fx, [a, b] = drawn ? [drawn.at.thing.x, drawn.at.thing.y] : [innerWidth / 2, innerHeight * .42]; // the fireworks go on the window's own stage, over its dark
    ink.burst(a, b, 30, ['#ffdf5e', '#fff6c4', '#ff8fc0', '#7ff0e2'], ['star', 'pom'], 1.2); if (tier) { ink.cannon(-1, 20 * tier); ink.cannon(1, 20 * tier); } setTimeout(() => { if (prizes[0] === x) { Sound.play('love', me.cat); $('[data-act=prizeon]', box)?.focus({ preventScroll: true }); } }, 700);
  }, Fx.still.matches ? 0 : 1350);
}
function nextPrize(wear) { const x = prizes.shift(); if (wear && x) { if (x.price) use(x, true); else { setLook(wearing(x)); Store.sync?.(); } if (view === 'home' && !prizes.length) home(); } prizeNow(); if (x?.price && view === 'shop') { shop(true); toItem(x.id); } }

/* ---------- The shop ----------
   Every word earns wool buttons (see shop.js), whatever the game, and they buy companions, accessories, spools, threads and skins of the board. */
const owned = id => Object.hasOwn(Store.balance().bought, id), much = amount;
// The five reactions on this phone.
const myRx = () => Emote.five(me.rx, id => Shop.items.some(x => x.rx === id && owned(x.id)));
const inUse = x => x.rx ? myRx().includes(x.rx) : x.cat === undefined ? me.look?.[x.slot] === x.n : me.cat === x.cat;
const coins = n => n ? `<div class="coins">${Art.button()}<b>+${plural(n, 'button')}</b></div>` : '';
// What a window shows of a thing, on this player's own companion (windows.js draws it).
const pictureOf = x => ({ thing: { id: x.id, rx: x.rx, cat: x.cat, slot: x.slot, n: x.n }, cat: me.cat, look: me.look, worn: x.slot < 3 ? wearing(x) : me.look });
function use(x, on = !inUse(x)) {
  if (x.rx) { if (on && !inUse(x)) { me.rx = [...myRx().slice(1), x.rx]; Local.set('me', me); } return Emote.fly(x.rx, innerWidth / 2, innerHeight * .62, me.cat, me.look, true), Sound.play(Emote.all[x.rx].sound || x.rx, me.cat); }
  if (x.cat === undefined) setLook(wearing(on ? x : { ...x, n: 0 }));
  else { if (on && !inUse(x)) me.was = me.cat; me.cat = on ? x.cat : Art.order.includes(me.was) ? me.was : Art.order[0]; Local.set('me', me); }
  Sound.play(on ? 'love' : 'tap', me.cat); Store.sync?.();
}
// A dot on the tab says that something can be bought now, once for each thing.
let shopDot = false;
const within = () => { const b = Store.balance(); return Shop.items.filter(x => !Object.hasOwn(b.bought, x.id) && x.price <= b.left).map(x => x.id); };
function lookAtPurse() { const seen = Local.get('shopSeen', []); shopDot = within().some(id => !seen.includes(id)); }
const purseMoved = () => { lookAtPurse(); if (view === 'home') setTimeout(paidDay, 900); if (view === 'shop') shop(true); };
const toItem = id => $(`[data-item="${id}"]`, app)?.focus({ preventScroll: true });
function shop(keep) {
  view = 'shop'; if (keep !== true) { scene('day', 'lobby'); if (Store.saves) Store.sync(); }
  const b = Store.balance(), seen = Local.get('shopSeen', []), now = within(), had = document.activeElement?.closest?.('[data-item]')?.dataset.item;
  if (now.some(id => !seen.includes(id))) Local.set('shopSeen', [...new Set([...seen, ...now])]); lookAtPurse();
  const m = shopOf(b), as = JSON.stringify([m, b.away, lang]), at = $('.hall.shop .scroller'); if (keep === true && at && shop.as === as) return; shop.as = as;
  const top = keep === true && at ? at.scrollTop : 0, high = keep === true && at ? at.firstElementChild.style.height : '', size = keep === true && at ? at.style.cssText : '';
  const ware = w => `<button data-item="${w.id}" class="${w.state}" ${w.state === 'mine' ? `aria-pressed="${w.on}"` : w.state === 'can' ? '' : 'disabled'}>${w.name}, ${w.price}${w.low ? `, ${w.low}` : ''}</button>`, line = ([name, cells]) => `<p>${name}: ${cells.join(', ')}</p>`;
  hallPage(() => { app.innerHTML = `<div class="hall porch shop drawnlong"><h1>${m.title}</h1><p class="purse" role="img" aria-label="${plural(b.left, 'button').replace(/^\S+/, m.left)}">${m.left}</p><div class="scroller" style="${size}"><div style="height:${high}">${m.away ? `<p class="away">${m.away}</p>` : ''}${ware(m.big)}${m.racks.map(r => `<h2>${r.title}</h2>${r.wares.map(ware).join('')}`).join('')}<p>${m.earns.lines.join(' ')}</p>${line(m.earns.letters)}${line(m.earns.buttons)}</div></div></div>`; $('.hall.shop .scroller').scrollTop = top; if (had && $('#ask').hidden && $('#prize').hidden) toItem(had); }, () => shopOf(Store.balance()));
}
// What the shop has to show (stall.js draws it).
function shopOf(b) {
  const big = Shop.items.reduce((a, x) => x.price > a.price ? x : a), rack = (title, kind, test) => ({ title: T(title), kind, wares: Shop.items.filter(x => x !== big && test(x)).map(ware) });
  const ware = x => { const mine = Object.hasOwn(b.bought, x.id), on = mine && inUse(x), can = !mine && x.price <= b.left; return { id: x.id, name: T(x.name), x, state: mine ? 'mine' : can ? 'can' : 'short', on, price: mine ? `✓ ${T('Yours')}` : much(x.price), p: +(b.left / x.price).toFixed(3),
    low: mine ? T(x.rx ? on ? 'one of your five' : 'touch to use' : on ? x.cat !== undefined ? 'your companion' : ['worn now', 'worn now', 'worn now', 'under your companion', 'on your boards', 'on this phone'][x.slot] : x.slot < 3 ? 'touch to wear' : 'touch to use') : can ? '' : T('{0} to go', much(x.price - b.left)) }; };
  return { kind: 'shop', cat: me.cat, look: me.look, title: T('The shop'), left: much(b.left), away: b.away ? T('The home server does not answer: this is what you had last time.') : '', big: ware(big), kick: T('The big one'),
    racks: [rack('Companions', 'pets', x => x.cat !== undefined), rack('Accessories', 'small', x => x.slot < 3), rack('Reactions', 'small', x => x.rx), rack('Spools', 'spools', x => x.slot === 3), rack('Thread', 'long', x => x.slot === 4), rack('Boards', 'boards', x => x.slot === 5)],
    earns: { lines: [T('Every word earns buttons.'), T('The longer it is, the more it earns.')], letters: [T('Letters'), Shop.table.map(([n], i) => n + (i === Shop.table.length - 1 ? '+' : ''))], buttons: [T('Buttons'), Shop.table.map(x => String(x[1]))] } };
}
function pickItem(id) {
  const x = Shop.item(id); if (owned(id)) { use(x); shop(true); return toItem(id); }
  const [before, after = ''] = T('Buy it for {0}?', '\u0001').split('\u0001'), m = { kind: 'offer', ...pictureOf(x), name: T(x.name), before: before.trim(), price: much(x.price), after: after.trim(), oops: '', buy: T('Buy'), no: T('Not now') };
  $('#ask').innerHTML = `<div class="winpage panel stack center offer" data-id="${id}"><h2 id="asked">${m.name}</h2><p class="deal">${T('Buy it for {0}?', `<b>${Art.button()}${m.price}</b>`)}</p><p class="oops" role="status" hidden></p><div class="row"><button class="btn hot" data-act="shop-buy" data-id="${id}" data-at="yes">${m.buy}</button><button class="btn line" data-act="stay" data-at="no">${m.no}</button></div></div>`;
  $('#ask').hidden = false; behind(true); showPane($('#ask'), m); $('#ask [data-act=shop-buy]').focus();
}
async function buyIt(b) {
  const id = b.dataset.id, x = Shop.item(id); b.disabled = true; pane.d?.busy(true);
  const why = await Store.buy(id), box = $(`.offer[data-id="${id}"]`);
  if (!why) { closeAsk(); if (view === 'shop') { shop(true); showPrizes([x]); } return; }
  if (!box || $('#ask').hidden) return;
  const oops = T(why === 'away' ? 'The shop needs the home server. Try again on the home Wi-Fi.' : why === 'poor' ? 'You don’t have enough buttons yet.' : 'The shop has changed. Close the game and open it again.'), again = T('Try again');
  $('.oops', box).textContent = oops; $('.oops', box).hidden = false; b.disabled = false; b.textContent = again; Object.assign($('#ask').m || {}, { oops, buy: again }); drawPane(); b.focus();
}
// While something is offered, the page behind it can't be reached with the keyboard.
const behind = on => [app, $('#tabs'), $('header')].forEach(e => { e.inert = on; });
