// Loaded last: clicks and keys, the way back, the start of the game, and new versions.
/* ---------- Clicks and routes ---------- */
const routes = { home, shop, stats: () => stats(true) };
// While a round or a party runs there is no way out by accident: no page links, and leaving asks first.
const busyNow = () => !!round && !round.over || ['late', 'over'].includes(view) || !!party && (party.h?.phase || party.g?.phase) !== 'final';
let onYes = null;
function ask(yes) {
  onYes = yes; const [title, text] = party?.h ? [T('End the party?'), T('It ends for everyone.')] : party ? [T('Leave the party?'), T('The others carry on without you.')] : round?.day ? [T('Leave today’s puzzle?'), T('It is one try a day: this will count as your result.')] : [T('Leave this round?'), round?.words?.length > 1 ? T('Your {0} will be lost.', plural(round.words.length, 'word')) : T('Its words will be lost.')];
  const stay = T('Keep playing'), go = T('Leave');
  $('#ask').innerHTML = `<div class="winpage panel stack center leaving"><h2 id="asked">${title}</h2><p>${text}</p><div class="row"><button class="btn hot" data-act="stay" data-at="yes">${stay}</button><button class="btn line" data-act="quityes" data-at="no">${go}</button></div></div>`;
  $('#ask').hidden = false; showPane($('#ask'), { kind: 'leave', sad: !Net.tv, cat: party && !party.h ? myCat() : me.cat, look: me.look, title, text, stay, go }); $('#ask [data-act=stay]').focus();
}
const closeAsk = () => { const id = $('#ask .offer')?.dataset.id; $('#ask').hidden = true; shutPane($('#ask')); $('#ask').innerHTML = ''; onYes = null; if (id) { behind(false); toItem(id); } };
// The windows are drawn by windows.js on a small stage of their own, which goes a little after the last one is closed. Their real buttons are here at once, plain until the drawing is.
const pane = { d: null, turn: 0, rest: 0, keep: 20000 };
// One stage: it draws what is over the others. The messages, the list, the card and those of the big screen (notes.js) come after the windows.
const notes = () => [$('.bragcard'), $('#brag'), $('#dare'), $('#earned'), $('#fresh')], topPane = () => [$('#ask'), $('#prize'), $('#meaning'), ...notes()].find(b => b?.m && !b.hidden);
// ready: called once, when the picture is there or at once if something lies over it: what comes with it (sounds, how long it stays) starts then.
function showPane(box, m, ready) {
  clearTimeout(pane.rest); box.m = m; const held = pane.d && box.contains(pane.d.holder) && box.classList.contains('painted'); // the same box again: its drawing stays until the new one is there
  if (!held) { box.classList.remove('painted', 'bare'); box.classList.add('getting'); }
  if (ready) { let told; m.ready = () => { if (!told && box.m === m) { told = true; ready(); } }; setTimeout(m.ready, 4000); }
  drawPane(); if (ready && topPane() !== box) m.ready();
}
async function drawPane(tries = 0) {
  const box = topPane(); for (const b of notes()) b?.classList.toggle('under', !!b.m && !b.hidden && b !== box); // out of sight while another has the stage
  if (!box) return; const m = box.m, mine = ++pane.turn, still = () => mine === pane.turn && topPane() === box && box.m === m;
  try {
    await part('knit.js'); if (m.thing) await part('troupe.js').then(() => part('hall.js')).then(() => part('porch.js')).then(() => part('stall.js')); await part('windows.js'); if (notes().includes(box)) await part('notes.js');
    const d = await Windows.open(box, m, { had: pane.d, still, lost: () => { pane.d?.end(); pane.d = null; drawPane(); } }); if (!d) return;
    pane.d = d; d.page(box); box.classList.remove('getting', 'bare'); box.classList.add('painted'); m.ready?.();
  } catch (e) { console.warn('windows', e); if (!still()) return; if (tries < 3) return setTimeout(() => still() && drawPane(tries + 1), 400); pane.d?.holder.remove(); box.classList.remove('getting', 'painted'); box.classList.add('bare'); m.ready?.(); } // the buttons of the page, as they are
}
function shutPane(box) { // once the box is hidden
  if (!box.m) return; box.m = null; pane.turn++; box.classList.remove('getting', 'painted', 'bare'); if (topPane()) return drawPane();
  pane.d?.holder.remove(); clearTimeout(pane.rest); pane.rest = setTimeout(() => { pane.d?.end(); pane.d = null; }, pane.keep);
}
// A message, a phone's list or a card: shown with its real elements, and put away.
function showNote(box, m, html, ready) { box.innerHTML = html; box.hidden = false; showPane(box, m, ready); }
function shutNote(box) { clearTimeout(box.timer); box.hidden = true; shutPane(box); box.innerHTML = ''; }
addEventListener('resize', () => { clearTimeout(pane.sized); pane.sized = setTimeout(() => drawPane(), 120); });
let tabsKey = '';
const stall = Art.icon('shop');
$('#sound').innerHTML = Art.icon('gear'); $('.brand').innerHTML = Art.icon('back');
function paintTabs() {
  document.body.classList.toggle('athome', view === 'home');
  const busy = busyNow(), on = !Net.tv && !busy && !party && !['lost', 'join', 'find', 'finale'].includes(view), worn = !$('#closet').hidden, key = [on, busy, view, worn, lang, Store.saves, shopDot].join(); if (key === tabsKey) return; tabsKey = key;
  document.body.classList.toggle('busy', busy); document.body.classList.toggle('tabbed', on); $('#tabs').hidden = !on; if (!on) { window.tabsNow = null; return window.Hall?.tabs(); }
  // What the tabs show, for the drawing of them (hall.js); under it, the real buttons.
  const tab = (attr, icon, label, chosen, dot = false) => ({ attr, icon: icon.startsWith('<') ? icon : Art.icon(icon), label, chosen, dot });
  window.tabsNow = [tab('data-go="home"', 'play', T('Play'), !worn && !['stats', 'family', 'shop'].includes(view)), tab('data-act="closet"', 'hat', T('Wardrobe'), worn), tab('data-go="shop"', stall, T('Shop'), !worn && view === 'shop', !!shopDot), ...(Store.saves ? [tab('data-act="family"', 'house', T('House'), !worn && view === 'family')] : []), tab('data-go="stats"', 'bars', T('Stats'), !worn && view === 'stats')];
  $('#tabs').innerHTML = window.tabsNow.map(t => `<button ${t.attr} ${t.chosen ? 'aria-current="page"' : ''} ${t.dot ? `class="dot" aria-label="${T('Shop')}, ${T('something you can buy')}"` : ''}>${t.icon}<span>${t.label}</span></button>`).join(''); window.Hall?.tabs();
}
function go(name, sure) {
  if (!sure && !Net.tv && busyNow()) return ask(() => go(name, true));
  Fx.clear(); endShow(); shutCloset();
  if (name === 'home') leaveParty(); else if (party) leaveParty();
  if (round?.day) Store.add(record(round, dailyExtra(round))); // the daily puzzle is one try
  round = null; forget();
  (routes[name] || home)(); if (name !== 'home') goTo(place); nav(); scrollTo(0, 0);
}
const nav = () => paintTabs();

/* ---------- The phone's Back button ----------
   Back closes what is open, asks before it leaves a round, then goes home; only from the front page does it leave the app.
   The browser's history holds one entry for each step. Chrome passes over entries that were added without a touch, so
   there is never more than one for each touch. */
const Back = (() => {
  if (Net.tv) return { sync() {} };
  const open = id => !$(id).hidden, again = () => view === 'stats' && $('[data-num=back]', app);
  const steps = () => (['', 'home'].includes(view) ? 0 : busyNow() ? 2 : 1) + (again() ? 1 : 0) + ['#prize', '#ask', '#mixer', '#brag', '#meaning', '#closet'].filter(open).length;
  const at = () => history.state?.step || 0;
  let touched = false, going = false;
  function sync() {
    if (going) return;
    const want = steps(), have = at();
    if (want > have && touched) { touched = false; history.pushState({ step: have + 1 }, ''); }
    else if (want < have) { going = true; setTimeout(() => { going = false; }, 600); history.go(want - have); }
  }
  function step() {
    if (open('#prize')) return nextPrize();
    if (open('#ask')) return closeAsk();
    if (open('#mixer')) return closeMixer();
    if (open('#brag')) return acts.bragdone();
    if (open('#meaning')) return closeMeaning();
    if (open('#closet')) return closeCloset();
    if (again()) return numbers.back();
    if (view !== 'home') acts.quit();
  }
  addEventListener('popstate', () => { touched = false; if (going) { going = false; return; } if (at() < steps()) step(); });
  for (const type of ['pointerup', 'keydown']) addEventListener(type, () => { touched = true; }, true);
  return { sync };
})();
const soloGo = () => { Core.use(lang); startRound({ kind: 'solo', letters: Core.board(opts.size), size: opts.size, secs: opts.secs }); };
const acts = {
  solo, daily, family,
  'solo-go': soloGo, 'to-board': () => soloWords(shown), 'from-board': () => results(shown, true), 'cat-next': b => nextMe(+b.dataset.d),
  spend: () => { shutNote($('#earned')); $('#tabs [data-go=shop]')?.click(); },
  'daily-go': () => { Core.use(lang); startRound({ kind: 'daily', day: today(), letters: Core.board(4, Core.random('tangle-' + today() + (lang === 'fr' ? '-fr' : ''))), size: 4, secs: 180 }); },
  whose: b => { closeMeaning(); whoseWords = b.dataset.v; boardPage(rereading.of, true, rereading.mark); },
  brag: () => openBrag(), metoo: b => { shutNote($('#dare')); showOff(b.dataset.kind, true); }, mywords: () => partyWords(), 'from-words': () => { if (!party) return; party.seen = ''; phoneView(); }, bragdone: () => shutNote($('#brag')), 'co-stop': () => { if (party?.h?.coop) { party.h.lives = 0; if (party.h.passed) party.h.level++; hostNext(); } },
  journey: () => journey(), 'quest-go': b => questGo(b.dataset.id), 'use-place': b => { setPlace(b.dataset.id === place ? '' : b.dataset.id); journey(world); },
  meaningdone: () => closeMeaning(), meaningmore: b => moreMeaning(b), wordbefore: () => nextWord(-1), wordafter: () => nextWord(1),
  closet: () => openCloset(), closetdone: () => closeCloset(), prizeon: () => nextPrize(true), prizenext: () => nextPrize(), 'shop-buy': b => { buyIt(b); },
  install: () => Install.go(), find: () => findMe(),
  'app-update': () => Remote.update(), direct: () => Remote.direct(),
  skip: () => show?.skip(),
  finish: () => endRound(false), power: b => usePower(b.dataset.power),
  rotate: () => {
    const n = round.size, turn = i => (i % n) * n + (n - 1 - Math.floor(i / n)); // where cell i lands
    round.letters = Core.rotate(round.letters, n); if (round.gold >= 0) round.gold = turn(round.gold);
    round.words.forEach(w => { w[2] = w[2].map(turn); }); if (round.mal) round.mal.cells = round.mal.cells.map(turn); if (round.tip) round.tip.cell = turn(round.tip.cell);
    round.sel = []; typed = ''; Local.set('live', live()); turnBoard();
  },
  host: () => host(), resume: () => host(Local.get('host', null)), join: () => joinForm(), askcode: () => { codeAsked = true; porchAgain(); $('#joincode')?.focus(); }, recode: () => { Local.del('joined'); joinForm(); },
  next: () => hostNext(), tune: () => { party.tune = !party.tune; party.more = false; hostPaint(); }, more: () => { party.more = !party.more; hostPaint(); },
  leave: () => { const out = () => { const was = party?.h; if (!was && party?.g && party.g.phase !== 'final') Local.set('left', { code: party.code, at: Date.now() }); go('home', true); if (was) { Local.del('host'); home(); } }; if (!Net.tv && busyNow()) ask(out); else out(); },
  quit: () => { closeMixer(); if (party) acts.leave(); else go('home'); }, stay: () => closeAsk(), quityes: () => { const f = onYes; closeAsk(); f?.(); }, rejoin: () => { const l = Local.get('left', null); Local.del('left'); if (l && me.name) join(l.code); else joinForm(l?.code || ''); },
  go: () => { party.go = `${party.g.phase}:${party.g.round}:${party.g.t0}`; publishMine(); phoneView(); },
  team: () => { const g = party.g; party.tm = g.sides[g.seats.indexOf(me.pid)] ? 0 : 1; publishMine(); },
  full: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}),
  lang: () => setLang(lang === 'fr' ? 'en' : 'fr'),
  sound: () => $('#mixer').hidden ? openMixer() : closeMixer(),
  mixed: () => closeMixer(), fps: () => { Meter.set(!Meter.on); paintMixer(); },
  pieces: async () => { if (party || busyNow() || $('.drawnpage')) return; await part('knit.js'); await part('pieces.js'); closeMixer(); Pieces.open(); },
  quieter: b => setVolume(b.dataset.kind, Sound.volume[b.dataset.kind] - 1), louder: b => setVolume(b.dataset.kind, Sound.volume[b.dataset.kind] + 1),
  music: () => { Sound.setMusic(!Sound.musicOn); paintMixer(); }, amb: () => { Sound.setAmb(!Sound.ambOn); paintMixer(); },
  sfx: () => { Sound.setSfx(!Sound.sfxOn); paintMixer(); Sound.play('word', 1); },
  copy: async e => {
    const r = shown, text = T('Tangle, {0}: {1}, {2}, {3} of {4} everyday words', dateOf(r.t), plural(r.score, 'point'), plural(r.w.length, 'word'), r.common[0], r.common[1]);
    try { await navigator.clipboard.writeText(text); e.textContent = T('Copied'); } catch { e.textContent = T('Copy blocked here'); }
  },
};
function choose(key, v) {
  if (key === 'lang') return setLang(v);
  if (party?.h) {
    if (key === 'playing') { party.playing = v === 'true'; if (party.playing) publishMine(); else party.room.set({ p: null }); }
    else { party.h[key] = ['strike', 'extra', 'gifts', 'teams', 'fight'].includes(key) ? v === 'true' : +v; if (key === 'teams') party.h.coop = v === 'coop'; const { rounds, secs, size, strike, extra, gifts, teams, coop, fight } = party.h; Local.set('partyOpts', { rounds, secs, size, strike, extra, gifts, teams, coop, fight }); }
    sendHost(); return hostRoom();
  }
  opts[key] = +v; Local.set('opts', opts);
  app.querySelectorAll(`[data-seg=${key}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); porchAgain();
}
addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { const c = e.target.closest('.home .cat, .bigcat .cat, .buddy .cat'); if (c) { const m = ['love', 'laugh', 'shock'][Math.floor(Math.random() * 3)]; mood(c, m); Sound.play(m, me.cat); } return; }
  if (!b.dataset.rx && b.dataset.kind !== 'sfx') Sound.play('tap');
  if (b.dataset.open) { Local.del('left'); return me.name ? join(b.dataset.open) : joinForm(b.dataset.open); }
  if (b.dataset.cat) { mood($('.cat', b), 'happy'); return chooseMe(+b.dataset.cat); }
  if (b.dataset.rx) {
    const now = Date.now(); if (!party || now - (party.rxAt || 0) < 350) return;
    party.rxAt = now; party.sent1 = [b.dataset.rx, (party.sent1?.[1] || 0) + 1]; publishMine();
    const r = Emote.all[b.dataset.rx]; Fx.shake($('.cat', b) || b, 4); mood($('.bigcat .cat'), r.mood, 2000); navigator.vibrate?.(12);
    const [x, y] = Fx.mid(b); return Emote.fly(b.dataset.rx, x, y - 20, myCat(), me.look, true);
  }
  if (b.dataset.go) return go(b.dataset.go);
  if (b.dataset.kitty) return becomeMe(b);
  if (b.dataset.feat) return showOff(b.dataset.feat);
  if (b.dataset.world) return journey(+b.dataset.world);
  if (b.dataset.knot) return journey(world, b.dataset.knot);
  if (b.dataset.place !== undefined) return setPlace(b.dataset.place);
  if (b.dataset.light) return setLight(b.dataset.light);
  if (b.dataset.rack) { rack = +b.dataset.rack; Sound.play('tap', me.cat); return drawCloset(); }
  if (b.dataset.rxslot) { rxSlot = +b.dataset.rxslot; return drawCloset(true); }
  if (b.dataset.rxpick) return rxPut(b.dataset.rxpick);
  if (b.dataset.wear) return putOn(b.dataset.wear);
  if (b.dataset.item) return pickItem(b.dataset.item);
  if (b.dataset.act) { acts[b.dataset.act](b); return nav(); }
  if (b.closest('[data-seg]')) return choose(b.closest('[data-seg]').dataset.seg, b.dataset.v);
  if (b.dataset.mean) return openMeaning(b);
  if (b.dataset.word) {
    openMeaning(b); app.querySelectorAll('[data-word]').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (hall?.m.kind === 'words') { const { letters, size } = hall.m.board; return hall.own.trace(Core.pathFor(letters, size, b.dataset.word) || [], b); }
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ask').hidden) return closeAsk(); if (e.key === 'Escape' && !$('#meaning').hidden) closeMeaning(); });
addEventListener('change', e => {
  if (e.target.id !== 'hostname') return;
  me.name = clean(e.target.value); Local.set('me', me); publishMine();
});
addEventListener('submit', e => {
  e.preventDefault();
  const code = ($('#joincode').value.trim() || soleParty()).toLowerCase(), name = clean($('#joinname').value);
  if (!/^[a-z]{4}$/.test(code)) return joinSay(T('The code is the four letters on the big screen.'));
  if (!name) return joinSay(T('Enter a name for the scoreboard.'));
  me.name = name; Local.set('me', me); join(code);
});
const tip = $('#tip');
const showTip = e => {
  const b = e.target.closest?.('[data-tip]');
  tip.hidden = !b; if (!b) return;
  tip.textContent = b.dataset.tip;
  const r = ($('i', b) || b).getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
};
addEventListener('pointerover', showTip); addEventListener('focusin', showTip);
$('#mixer').addEventListener('input', e => { if (e.target.dataset.kind) setVolume(e.target.dataset.kind, +e.target.value); });
addEventListener('pointerdown', e => { if (!$('#mixer').hidden && !e.target.closest('#mixer, #sound')) hideMixer(); });
addEventListener('scroll', () => { tip.hidden = true; });
addEventListener('hashchange', route);
function route() {
  const m = location.hash.match(/^#join-([a-z]{4})$/i);
  if (m && party?.code !== m[1].toLowerCase()) { joinForm(m[1].toLowerCase()); return true; }
  if (location.hash === '#stats') { go('stats'); return true; }
  // The TV app opened the page again, from the other place, to start a party there.
  if (Net.tv && /^#(host|resume)$/.test(location.hash)) { const again = location.hash === '#resume' ? Local.get('host', null) : undefined; history.replaceState(null, '', location.pathname + location.search); Sound.unlock(); /* the key was pressed on the page before this one, and maybe only the phones are touched from here on */ host(again, true); return true; }
  return false;
}
// Five times a second, and also at the very moment a number of the clock must change, so that all the screens change together.
function beat() {
  try { paintTabs(); Back.sync(); if (party?.h && party.room) hostTick(); tickRound(); if (party?.room && (party.h ? party.playing : party.g?.phase === 'count')) phoneRoom(); }
  finally { const end = view === 'round' && round ? round.endAt : (party?.h || party?.g)?.until || 0, ms = end - Date.now(); setTimeout(beat, ms > 0 ? Math.min(200, ms % 1000 || 200) : 200); }
}
setTimeout(beat, 200);

/* ---------- Start ---------- */
async function start() {
  // Browsers allow sound only after a touch or a key.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, Sound.unlock, { capture: true });
  scene('day', 'lobby');
  paintMixer();
  paintLang(); $('.loading').textContent = T('Untangling the letters…');
  // A game that was cut off by a reload goes on in the language it started in.
  try { await Promise.all([...new Set([lang, langOf(Local.get('live', null) || { lang })])].map(need)); } catch { return noWords(); }
  await Promise.race([Art.ready, new Promise(done => setTimeout(done, 5000))]);
  Core.use(lang);
  Store.connect(() => { if (view === 'stats') stats(); else if (view === 'home') home(); }, purseMoved);
  lookAtPurse(); dyed();
  const l = Local.get('live', null), joined = Local.get('joined', null);
  const rejoin = joined && me.name && Date.now() - joined.at < 7200e3, link = location.hash.slice(6).toLowerCase();
  if (rejoin && (!location.hash.startsWith('#join-') || link === joined.code)) return join(joined.code);
  if (route()) return nav();
  if (l && l.kind !== 'party' && l.kind !== 'pass') return startRound(l);
  Local.del('pass'); Local.del('passNames'); // left by a way to play that is gone
  home(); nav();
}
start();
// For the TV remote and for updates. calm: nothing is lost if the page opens again now. behind: the party runs another version.
window.Playing = () => { const g = party && !party.h ? hostState() : null; return { view, party: !!party, seats: party?.h?.seats.length || 0, calm: party ? !!g && ['lobby', 'results', 'final'].includes(g.phase) && (!round || !!round.saved) : view === 'home', behind: !!(VERSION && g?.v && g.v !== VERSION) }; };
// A new version. note(true): it is ready and waits for the end of what is being played. note(): it has just been installed.
const NEWS = 'tangle.news'; // for this tab only
function versionNote(ready) {
  const box = document.getElementById('fresh'), busy = ready && !Net.tv && (party || ['round', 'over'].includes(view)); // never over a board. In a party a phone changes by itself between two rounds
  if (busy || ready === false) return shutNote(box);
  if (!box.hidden && box.dataset.ready === String(!!ready)) return;
  const title = ready ? T('A new version is ready') : T('Tangle is up to date'), say = ready ? T(Net.tv ? 'It installs when this party ends.' : 'Touch to install it') : T('You have the newest version.');
  box.dataset.ready = String(!!ready); clearTimeout(box.timer);
  showNote(box, { kind: 'fresh', tv: document.body.classList.contains('tvbox'), title, say }, `<div class="winpage"><button class="btn line" data-at="go" ${!ready || Net.tv ? 'disabled' : ''}><b>${title}</b> <span>${say}</span></button></div>`, () => { if (!ready) box.timer = setTimeout(() => shutNote(box), 6000); });
}
function renew() { try { sessionStorage.setItem(NEWS, '1'); } catch {} location.reload(); }
document.getElementById('fresh').addEventListener('click', renew);
try { if (sessionStorage.getItem(NEWS)) { sessionStorage.removeItem(NEWS); setTimeout(versionNote, 900); } } catch {}
window.Fresh = { note: versionNote, renew };
// The TV asks the home server by itself (phones do it in pwa.js). It opens the new version on its first screen, never during a party.
if (Net.tv && Net.site) { let was = '', due = false;
  const look = async () => { if (due) return; try { const r = await fetch('tv', { cache: 'no-store' }), v = r.ok ? await r.text() : ''; if (!/^tangle-tv \w+$/.test(v)) return; was ||= v; due = v !== was; } catch {} };
  look(); setInterval(look, 60000); setInterval(() => { if (!due) return; if (!party && view === 'home') renew(); else versionNote(party?.h?.phase === 'lobby'); }, 2000);
}
// The companions take turns to wag their tail, nod and blink (see party.css).
document.body.classList.add('easy');
setInterval(() => { if (document.hidden || document.body.matches('.counting,.dozing') || (!Net.tv && (view === 'round' || Math.random() < .6))) return; // on a phone, not while someone looks for words: a found word makes the companion move anyway
  const list = [...app.querySelectorAll('.cat:not(.awake)')], c = list[Math.floor(Math.random() * list.length)]; if (c) { c.classList.add('awake'); setTimeout(() => c.classList.remove('awake'), 4500); } }, 2400);
// On a TV: how long each picture took for ten seconds, in the home server's own log, since a computer can't tell how smooth a TV is.
function gauge(what, more) { // more: what else to tell, of a drawn screen; those report from phones too
  if (!Net.tv && !more || gauge.on) return; gauge.on = true; const all = []; let was = 0;
  const step = t => { if (was) all.push(t - was); was = t; if (all.length < 1200 && t - gauge.t0 < 11000) return requestAnimationFrame(step); gauge.on = false; if (all.length < 9) return; all.sort((a, b) => a - b);
    const mean = all.reduce((a, b) => a + b, 0) / all.length; gauge[what] = Math.round(1000 / mean); if (what === 'play') document.body.classList.toggle('calm', mean > 45);
    if (Store.saves) fetch(`health?fps=${what}_${gauge[what]}_slow-${Math.round(all[Math.floor(all.length * .95)])}${more ? `_worst-${Math.round(all.at(-1))}_${more()}` : ''}_${innerWidth}x${innerHeight}x${devicePixelRatio}`).catch(() => {}); };
  requestAnimationFrame(t => { gauge.t0 = t; step(t); });
}
// Watch the first seconds: if pictures are drawn slower than about 25 a second, stop the idle movements.
Art.ready.then(() => setTimeout(() => {
  let n = 0, t0 = 0;
  const step = t => { t0 ||= t; if (document.hidden) return; if (++n < 60 && t - t0 < 4000) return requestAnimationFrame(step); document.body.classList.toggle('calm', (t - t0) / n > 40); };
  requestAnimationFrame(step);
}, 1500));
