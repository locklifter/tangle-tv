{
const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 14);
const num = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
const dateOf = t => new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
const kinds = { solo: 'Solo', daily: 'Daily', party: 'Party', pass: 'Pass the phone' };

// The words a game uses can differ from the language of the buttons: a phone set to English can join a French party.
const loading = {};
function need(l) {
  return loading[l] ||= Promise.all((l === 'fr' ? ['words.fr.txt', 'common.fr.txt'] : ['words.txt', 'common.txt']).map(async f => { const r = await fetch(f); if (!r.ok) throw r.status; return r.text(); }))
    .then(([a, b]) => Core.load(l, a, b)).catch(e => { delete loading[l]; throw e; });
}
const noWords = () => { app.innerHTML = `<p class="loading">${T('The word list didn’t load. Check your connection and reload the page.')}</p>`; };
const tone = n => 'n' + Math.min(7, n.length ?? n); // the colour of a word is the colour its thread has on the board
const word = (w, l) => esc(Core.show(w, l)); // a French word with its accents
const Brag = Feats({ word, num });
const langOf = r => r.lang === 'fr' ? 'fr' : 'en'; // rounds saved before French was added have no language
const dailyExtra = r => r.day ? { day: r.day, id: 'daily-' + r.day + (langOf(r) === 'fr' ? '-fr' : '') } : {};
let switching = 0;
async function setLang(l) {
  const turn = ++switching;
  try { await need(l); } catch { return noWords(); }
  if (turn !== switching) return;
  Local.set('lang', l); speak(l);
}
// Draw the current screen again in another language. A round that has started keeps its words.
function speak(l) {
  lang = l; paintLang();
  if (party?.h) { if (party.h.phase === 'lobby') { party.h.lang = l; sendHost(); } party.painted = ''; }
  if (party) party.seen = '';
  if (view === 'round') return drawRound();
  if (view === 'results' || view === 'finale') return endShow(), results(shown.kind === 'daily' && langOf(shown) !== l ? dailyDone() || shown : shown, true);
  if (view === 'join') return joinForm($('#joincode').value, $('#joinname').value);
  if (party) return party.h && !party.playing ? hostPaint() : party.room && phoneRoom();
  ({ home, stats, shop, solo, daily }[view] || home)(); nav();
}

let view = '', round = null, party = null;
let opts = { size: 4, secs: 180, ...Local.get('opts', {}) };
let me = Local.get('me', null) || { pid: Math.random().toString(36).slice(2, 10), name: '' };
me.cat = me.cat === undefined ? Art.order[Math.floor(Math.random() * Art.order.length)] : Art.awake(me.cat);
Local.set('me', me);

/* ---------- The room, the music and the cats ---------- */
const bg = document.getElementById('room');
// The place behind the game: the living room, or one of those won on the journey. A new picture shows once it has loaded.
const known = p => Sprites.live[p] ? p : ''; // an unknown place is the living room
let place = known(Local.get('place', '')), placeNow = place, roomKey = '';
const drawRoom = () => {
  const tall = innerHeight > innerWidth, key = tall + placeNow; if (roomKey === key) return;
  roomKey = key; const show = () => { if (roomKey === key) { bg.innerHTML = Art.room(tall, placeNow); document.body.dataset.place = placeNow; } };
  if (!placeNow) return show();
  const im = new Image(); im.onload = show; im.onerror = () => { if (roomKey === key) { placeNow = ''; drawRoom(); } }; 
  Promise.all(Art.liveFiles(placeNow, tall, isDay() ? 'day' : 'night').map(Art.load)).then(() => { im.src = `place-${placeNow}-${isDay() ? 'day' : 'night'}-${tall ? 'tall' : 'wide'}.webp`; });
};
const goTo = p => { placeNow = known(p); drawRoom(); Sound.place(placeNow, !isDay()); };
const placesWon = () => [...new Set([...Quest.won(), ...Local.get('placesHome', [])])].filter(id => Quest.worlds.some(w => w.id === id));
const placeName = id => T(Quest.worlds.find(w => w.id === id)?.name || 'The living room');
function paintPlace() {
  const all = ['', ...Quest.worlds.map(w => w.id)], won = placesWon();
  $('#placename').textContent = T('Place');
  $('#places').innerHTML = all.map((id, i) => { const ok = !id || id === place || won.includes(id); return `<button data-place="${id}" style="--i:${i}" ${ok ? '' : 'disabled'} aria-pressed="${id === place}" aria-label="${placeName(id)}${ok ? '' : ', ' + T('locked')}"><i>${ok ? '' : Art.icon('lock')}</i><span>${placeName(id)}</span></button>`; }).join('');
  $('#placehint').textContent = won.length < 4 ? T('Win more places on the journey') : '';
}
function setPlace(id) { const had = document.activeElement?.closest?.('#places'); place = id; Local.set('place', id); goTo(id); paintPlace(); if (had) $(`#places [data-place="${id}"]`)?.focus(); }

// scene: day, night or party. song: lobby, play, results or none. In a party the music comes from the big screen only.
// The light: day, night, or by the clock of this device. Without a choice, the clock decides.
let light = Local.get('light', 'auto');
const isDay = () => light === 'day' || (light !== 'night' && new Date().getHours() >= 7 && new Date().getHours() < 19);
drawRoom(); addEventListener('resize', drawRoom); Sound.place(placeNow, !isDay());
const lightOf = stage => isDay() ? 'day' : stage === 'party' ? 'party' : 'night';
function setLight(v) {
  light = ['day', 'night'].includes(v) ? v : 'auto'; Local.set('light', light); paintLight();
}
// Changes the light at once, also in the middle of a round: the letters keep their places and only change colour.
function paintLight() {
  const now = lightOf(document.body.dataset.stage), [from, to] = now === 'day' ? ['night', 'day'] : ['day', 'night'];
  document.body.dataset.scene = now; Sound.place(placeNow, now !== 'day');
  app.querySelectorAll('image').forEach(i => { const h = i.getAttribute('href'); if (h.startsWith('tiles-')) i.setAttribute('href', h.replace(from, to)); else if (h.startsWith('tray')) i.setAttribute('href', h.replace(/[dn]\.webp/, to[0] + '.webp')); });
  document.querySelectorAll('#mixer [data-light]').forEach(b => b.setAttribute('aria-pressed', b.dataset.light === light));
}
setInterval(() => { if (light === 'auto' && document.body.dataset.scene !== lightOf(document.body.dataset.stage)) paintLight(); }, 60000);
// A wool curtain closes and opens between two big moments. The new screen is drawn at once, behind it: what was there
// stays in sight as a copy until the two halves meet. Turning the pages of a menu needs no curtain.
const pages = ['', 'home', 'solo', 'daily', 'join', 'find', 'family', 'stats', 'shop', 'journey', 'lost'];
let sceneOf = '', drapes = null;
function curtain() {
  drapes?.end(); if (Fx.still.matches || document.hidden || document.body.classList.contains('calm') || !app.firstElementChild) return;
  const box = document.createElement('div'), old = app.cloneNode(true), at = app.getBoundingClientRect(), cut = (el, x) => el.animate([{ transform: `translateX(${x}%)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'both' });
  box.id = 'drapes'; box.setAttribute('aria-hidden', 'true'); box.inert = true; old.removeAttribute('id'); old.className = 'before'; old.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  Object.assign(old.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' }); box.append(old); box.insertAdjacentHTML('beforeend', '<i class="half"></i><i class="half r"></i>'); document.body.append(box);
  const [l, r] = box.querySelectorAll('.half'), mine = drapes = { end() { clearTimeout(mine.t); box.remove(); app.classList.remove('behind'); if (drapes === mine) drapes = null; } };
  app.classList.add('behind'); cut(l, -104); cut(r, -104); Sound.play('swish');
  mine.t = setTimeout(() => {
    old.remove(); app.classList.remove('behind');
    for (const [el, x] of [[l, -104], [r, -104]]) el.animate([{ transform: 'none' }, { transform: `translateX(${x}%)` }], { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' });
    mine.t = setTimeout(mine.end, 430);
  }, 340);
}
// The same curtain waits on both sides while a round counts down, then opens on the board.
function sides(on) {
  let box = $('#sides'); if (on && !box) { box = document.createElement('div'); box.id = 'sides'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i></i><i class="r"></i><u></u>'; app.before(box); }
  if (box && !on && !box.className) { box.className = 'open'; setTimeout(() => box.remove(), 800); if (view === 'host') Sound.play('swish'); }
}
function scene(name, song) { if (view !== 'host' || name !== 'night') sides(false); if (document.body.dataset.stage && document.body.dataset.stage !== name && view !== 'finale' && !document.body.dataset.lights && !(pages.includes(view) && pages.includes(sceneOf))) curtain(); if (name !== 'party' && view !== 'finale') lights(''); sceneOf = view; if (name !== 'day' && !$('#closet').hidden) { $('#closet').hidden = true; document.body.classList.remove('dressing'); } document.body.dataset.stage = name; document.body.dataset.scene = lightOf(name); document.body.classList.toggle('hosting', !!party?.h && view === 'host'); if (name !== 'night') cast.stop(); Sound.music(party && !party.h ? null : song); }
const paintSound = () => {
  if (Net.tv) { // on a TV, the delay is worth knowing: it tells whether the game or the TV is late
    const row = [...document.querySelectorAll('#mixer .mixrow')].at(-1), el = $('#lag') || row.insertAdjacentElement('afterend', Object.assign(document.createElement('p'), { id: 'lag' }));
    el.textContent = Sound.lag === null ? '' : T('Sound delay measured by the game: {0} ms', Sound.lag) + (Sound.tried.length ? ` (${Sound.tried.map(t => t.ms).join(' · ')})` : '');
  }
  for (const [kind, on] of [['music', Sound.musicOn], ['sfx', Sound.sfxOn], ['amb', Sound.ambOn]]) {
    const b = $('#' + kind), bar = $(`#mixer input[data-kind=${kind}]`), v = on ? Sound.volume[kind] : 0;
    b.classList.toggle('off', !v); b.setAttribute('aria-pressed', !!v); bar.value = v; bar.style.setProperty('--v', v / 10);
    $(`#mixer [data-act=quieter][data-kind=${kind}]`).disabled = v <= 0; $(`#mixer [data-act=louder][data-kind=${kind}]`).disabled = v >= 10;
  }
};
function setVolume(kind, v) {
  if (!Sound[kind + 'On']) v = Math.max(1, v > Sound.volume[kind] ? Sound.volume[kind] : v); // turned off: the first press brings it back
  Sound.setVolume(kind, v); paintSound(); if (kind === 'sfx') Sound.play('word', 1);
}
function openMixer() { paintPlace(); $('#quit').hidden = Net.tv || !busyNow(); $('#quit').textContent = party ? T('Leave the party') : T('Leave this round'); $('#mixer').hidden = false; $('#sound').setAttribute('aria-expanded', true); paintSound(); paintLight(); }
function closeMixer() { $('#mixer').hidden = true; $('#sound').setAttribute('aria-expanded', false); $('#sound').focus({ preventScroll: true }); }
// Give a cat a mood for a moment, with a hop.
function mood(cat, m, ms = 1500, hop = true) {
  if (!cat) return;
  cat.dataset.rest ||= cat.dataset.mood; cat.dataset.mood = m;
  clearTimeout(cat.timer); cat.timer = setTimeout(() => { cat.dataset.mood = cat.dataset.rest; }, ms);
  if (hop) Fx.anim(cat, m === 'angry' || m === 'shock' ? [0, -5, 5, -4, 4, 0].map(x => ({ transform: `translateX(${x}%)` }))
    : m === 'sad' ? [{ transform: 'none' }, { transform: 'scale(1.08,.86)' }, { transform: 'none' }]
    : [{ transform: 'none' }, { transform: 'translateY(6%) scale(1.12,.84)' }, { transform: 'translateY(-26%) scale(.92,1.12)' }, { transform: 'translateY(4%) scale(1.08,.92)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}
const cast = Live(app, mood);
const myChoice = () => [...Art.order, ...Art.extra.filter(i => owned('c' + i))];
// The page to join a party shows the companion chosen, with its two neighbours behind.
function showMe(d = 0) {
  const box = $('.chooser'), list = myChoice(), at = Math.max(0, list.indexOf(me.cat)); if (!box) return;
  const near = k => list[(at + k + list.length) % list.length]; $('.bigcat', box).innerHTML = Art.cat(me.cat, 'happy', 0, me.look); $('.onspool', box).style.setProperty('--c', Art.at(me.cat).scarf);
  box.querySelectorAll('.side').forEach((e, i) => { e.innerHTML = Art.cat(near(i ? 1 : -1), 'idle'); });
  if (d) Fx.anim($('.bigcat', box), [{ transform: `translateX(${d * 45}%) scale(.7)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.4,.5,1)' });
}
function nextMe(d) { const list = myChoice(); chooseMe(list[(Math.max(0, list.indexOf(me.cat)) + d + list.length) % list.length], d); }
function chooseMe(i, d = 0) { me.cat = i; Local.set('me', me); app.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.cat === i)); if ($('.scat')) $('.scat').innerHTML = Art.cat(i, 'happy', 0, me.look); showMe(d); Sound.play('join', i); }
const pickCat = () => `<div class="field">${T('Your companion')}<div class="catpick">${myChoice().map(i => [Art.cats[i], i]).map(([c, i]) => `<button type="button" data-cat="${i}" aria-label="${T(c.name)}" aria-pressed="${i === me.cat}" style="--c:${c.scarf}">${Art.head(i, 'idle')}</button>`).join('')}</div></div>`;
const pop = (html, cls = '', gold = []) => `<span class="chip ${cls} ${cls === 'lost' ? '' : tone([...html].length)}">${[...html].map((l, i) => `<b ${gold.includes(i) ? 'class="leaf"' : ''} style="--i:${i}">${esc(l)}</b>`).join('')}</span>`;

/* ---------- Board drawing ---------- */
function board(letters, size, path = [], cls = '', gold = -1) {
  const tile = (l, i) => { const x = i % size, y = Math.floor(i / size); return `<g data-i="${i}" class="tile ${path.includes(i) ? 'on' : ''} ${i === gold ? 'gold' : ''}" style="--i:${i};transform-origin:${x + .5}px ${y + .5}px"><rect class="drop" x="${x + .06}" y="${y + .1}" width=".88" height=".9" rx=".24"/>${Art.tile(i, x + .5, y + .49)}${i === gold ? `<rect class="ring" x="${x + .07}" y="${y + .06}" width=".86" height=".86" rx=".24"/><path class="spark" d="M${x + .84} ${y + .02}q.03 .13 .16 .16q-.13 .03 -.16 .16q-.03 -.13 -.16 -.16q.13 -.03 .16 -.16z"/>` : ''}</g>`; };
  const text = (l, i) => `<g data-t="${i}" class="glyph ${path.includes(i) ? 'on' : ''}" style="--i:${i};transform-origin:${i % size + .5}px ${Math.floor(i / size) + .5}px">${Art.glyph(l === 'qu' ? 'Qu' : l.toUpperCase(), i % size + .5, Math.floor(i / size) + .49)}</g>`;
  const pts = points(path, size), w = size + .36;
  return `<svg class="board ${cls}" viewBox="-.18 -.18 ${w} ${w + .06}" role="img" aria-label="${T('Letters: {0}', letters.join(' '))}">
    ${Art.tray(size)}${letters.map(tile).join('')}<g class="strand"><polyline class="yshade" points="${pts}"/><polyline class="yarn" points="${pts}"/><g class="wool">${Art.yarn(centres(path, size))}</g></g>${letters.map(text).join('')}</svg>`;
}
const centres = (path, size) => path.map(i => [i % size + .5, Math.floor(i / size) + .5]);
const points = (path, size) => path.map(i => `${i % size + .5},${Math.floor(i / size) + .5}`).join(' ');
function trace(svg, path, size, tip) {
  const p = points(path, size) + (tip && path.length ? ` ${tip[0].toFixed(2)},${tip[1].toFixed(2)}` : '');
  svg.querySelectorAll('.strand polyline').forEach(l => l.setAttribute('points', p));
  svg.querySelector('.strand .wool').innerHTML = Art.yarn(centres(path, size), tip);
  svg.querySelectorAll('[data-i]').forEach(g => g.classList.toggle('on', path.includes(+g.dataset.i)));
  svg.querySelectorAll('[data-t]').forEach(g => g.classList.toggle('on', path.includes(+g.dataset.t)));
}
// When a word is let go its yarn is either reeled in or falls off the board.
function release(svg, path, good) {
  if (path.length < 2) return;
  const g = svg.querySelector('.strand').cloneNode(true); g.classList.add('ghost', good === 'dupe' ? 'dupe' : good ? 'good' : 'bad');
  if (good === 'dupe') good = false;
  g.querySelectorAll('polyline').forEach(l => { l.setAttribute('points', points(path, Math.sqrt(svg.querySelectorAll('[data-i]').length))); l.setAttribute('pathLength', 1); });
  if (!good) g.querySelector('.wool').innerHTML = Art.yarn(centres(path, Math.sqrt(svg.querySelectorAll('[data-i]').length)));
  svg.querySelector('.strand').before(g); setTimeout(() => g.remove(), g.classList.contains('dupe') ? 1000 : 520);
  path.forEach((i, k) => { const t = svg.querySelector(`[data-i="${i}"]`), l = svg.querySelector(`[data-t="${i}"]`); [t, l].forEach(e => Fx.anim(e, good ? [{ transform: 'none' }, { transform: 'scale(1.16) rotate(4deg)' }, { transform: 'none' }] : [0, -.05, .05, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: good ? 300 : 220, delay: good ? k * 35 : 0, easing: 'ease-out' })); });
}

/* ---------- Home ---------- */
const today = () => Core.dayOf();
// Rounds saved under the first scoring rules are shown with the points their words are worth now.
const fix = r => r.w && r.rules !== 2 ? { ...r, score: r.w.reduce((s, [w, , mark]) => s + (mark === 1 ? 0 : Core.points(w)), 0) } : r;
const records = () => Store.all().map(fix);
const dailyDone = () => records().find(r => r.kind === 'daily' && r.day === today() && langOf(r) === lang);
let demo = 0;
// The TV's front page: those who play at home, the best of the week in the middle with the crown they wear. Three cats wait there until somebody has played.
const den = () => {
  const who = Local.get('den', null), list = Array.isArray(who) && who.length ? who.slice(0, 5) : [{ cat: 0 }, { cat: 17 }, { cat: 16 }], at = [2, 1, 3, 0, 4].filter(k => list.length > 4 || (list.length > 3 ? k < 4 : list.length > 2 ? k > 0 && k < 4 : list.length > 1 ? k === 1 || k === 2 : k === 2)), row = [];
  list.forEach((p, i) => { row[at[i]] = `<div class="${i ? '' : 'first'}">${Art.cat(Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), i % 2 ? 'idle' : 'happy', p.name ? Core.winsInARow(tables(), p.name) : 0, lookOf(p.look))}${p.name ? `<b>${esc(p.name)}</b>` : ''}</div>`; });
  return row.join('');
};
async function denFresh() {
  if (!Store.saves) return;
  try {
    const d = await Store.family(Date.now() - 7 * 864e5, today(), lang), list = d.players.filter(p => p.name).sort((a, b) => (b.week || 0) - (a.week || 0) || (b.words || 0) - (a.words || 0)).slice(0, 5).map(p => ({ name: String(p.name).slice(0, 14), cat: p.cat | 0, look: p.look || [] }));
    if (JSON.stringify(list) === JSON.stringify(Local.get('den', null))) return; Local.set('den', list); const box = view === 'home' && $('.den .fam'); if (box) box.innerHTML = den();
  } catch {}
}
function home() {
  view = 'home'; tidyLook(); scene('day', 'lobby'); goTo(place); askHome();
  const hero = 'TONSIARGMELDSUPE'.toLowerCase().split('');
  const hosting = Local.get('host', null), resume = hosting && Date.now() - hosting.saved < 7200e3;
  const done = dailyDone();
  const small = matchMedia('(max-width:760px)').matches, fresh = !records().length, last = Local.get('left', null), back = last && !resume && Date.now() - last.at < 3600e3;
  const hostB = cls => `<button class="btn ${cls}" data-act="host">${small ? T('Use this screen as the board') : Net.tv ? T('Start a party') : T('Start a party on this screen')}</button>`, joinB = cls => `<button class="btn ${cls}" data-act="join">${small ? Art.icon('tv') : ''}<span class="first">${T('Join the TV')}</span><span class="other">${T('Enter a code')}</span></button>`;
  const got = Quest.known(), step = Quest.worlds.flatMap((_, k) => Quest.ids(k)).find(id => !got[id]), streak = Core.streak(records().filter(r => r.kind === 'daily').map(r => r.day), today());
  const alone = (act, icon, name, say) => `<button data-act="${act}">${icon}<b>${name}</b><small>${say}</small></button>`;
  const perch = `<div class="perch"><div class="onboard">${Art.cat(0, 'idle')}${Art.cat(8, 'sleep')}</div>${board(hero, 4, [0, 5, 2, 7, 10, 15])}<svg class="heroball" viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg></div>`;
  if (Net.tv) {
    app.innerHTML = `<div class="home den"><h1 class="logo" aria-label="Tangle">${Art.logo()}</h1><p class="say">${T('Phones out! Everyone plays on their own.')}</p><div class="fam">${den()}</div>
      <div class="go">${Store.saves ? `<button class="btn line" data-act="family">${T('The household')}</button>` : ''}${hostB('hot huge')}<button class="btn line" data-go="stats">${T('Statistics')}</button>${resume ? `<button class="btn line" data-act="resume">${T('Resume party {0}', hosting.code.toUpperCase())}</button>` : ''}</div><div class="version" id="version">${window.Remote?.version() || ''}</div></div>`;
    clearInterval(demo); return denFresh();
  }
  app.innerHTML = `<div class="home ${fresh ? 'fresh' : ''}"><div class="stack intro"><div class="hero"><h1 class="logo" aria-label="Tangle">${Art.logo()}</h1>${Net.tv ? '' : small ? '' : `<div class="bigcat">${Art.cat(me.cat, 'happy', 0, me.look)}</div>`}</div>
    <p class="lead">${Net.tv ? T('Swipe the yarn through touching letters to make words. Start a party, then everyone scans the code with their phone.') : small ? T('Join touching letters to make words.') : T('Swipe the yarn through touching letters to make words. Put the board on the TV and everyone plays from their phone.')}</p>
    ${Net.tv ? `<div class="row">${hostB('hot huge')}${Store.saves ? `<button class="btn huge" data-act="family">${T('The household')}</button>` : ''}<button class="btn huge line" data-go="stats">${T('Statistics')}</button>${resume ? `<button class="btn line" data-act="resume">${T('Resume party {0}', hosting.code.toUpperCase())}</button>` : ''}</div><div class="version" id="version">${window.Remote?.version() || ''}</div>`
    : `${resume ? `<button class="btn banner" data-act="resume">${T('Resume party {0}', hosting.code.toUpperCase())}</button>` : back ? `<button class="btn banner" data-act="rejoin">${T('Go back to party {0}', esc(last.code.toUpperCase()))}</button>` : ''}
    ${small ? `<div class="bigcat welcome">${Art.cat(me.cat, 'happy', 0, me.look)}</div>` : '<section class="panel" id="open" hidden></section>'}<section class="panel together">${small ? '<div id="open" hidden></div>' : ''}<h2>${T('Play together')}</h2>${small ? joinB('hot huge') : `<div class="row">${hostB('hot huge')}${joinB('huge')}</div>`}${small ? `<div class="row more"><button class="way" data-act="host">${Art.icon('board')}<span>${T('Use this screen')}</span></button></div>` : ''}</section>
    <section class="alone"><h2>${T('Play alone')}</h2><div class="modes">
      ${alone('daily', Art.icon('day', new Date().getDate()), T('Today’s puzzle'), done ? T('Done, {0}', plural(done.score, 'point')) : streak > 1 ? T('{0} in a row', plural(streak, 'day')) : T('One board, one try'))}
      ${alone('journey', Art.icon('path'), T('The journey'), step ? `${T('Board {0}', +step[2] + 1 + 8 * +step[0])}, ${Quest.total(got)} ★` : `${Quest.total(got)} ★ / 96`)}
      ${alone('solo', `<svg class="modeicon" viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg>`, T('Solo'), T('At your own pace'))}</div></section>${window.Install?.button() || ''}`}</div>
    ${small ? '' : perch}</div>`;
  openPaint(); openLook();
  setTimeout(() => { if (view === 'home') earned(); }, 900);
  // The board on the front page spells words by itself.
  clearInterval(demo);
  const words = (lang === 'fr' ? ['tangle', 'relation', 'plume', 'ongle', 'super', 'amuser', 'merle'] : ['tangle', 'super', 'tonsil', 'meld', 'grade', 'range', 'smile']).map(w => Core.pathFor(hero, 4, w)).filter(Boolean);
  let w = 0, n = 6, hold = 6;
  demo = setInterval(() => {
    const svg = view === 'home' && $('.home .board'); if (!svg) return clearInterval(demo);
    if (Fx.still.matches) return;
    if (n < words[w].length) { n++; trace(svg, words[w].slice(0, n), 4); return; }
    if (hold-- > 0) return;
    release(svg, words[w], true); mood($('.onboard .cat'), 'happy', 900);
    w = (w + 1) % words.length; n = 0; hold = 5; trace(svg, [], 4);
  }, 230);
}

/* ---------- Settings pieces ---------- */
// The clock: a ring of wool that winds up as the time goes by, its ball at the end.
const woolRing = () => `<svg class="ring" viewBox="0 0 200 200" aria-hidden="true">${['wool', 'ply', 'hi', 'gone'].map(c => `<circle class="${c}" cx="100" cy="100" r="84" ${c === 'gone' ? 'pathLength="100"' : ''} transform="rotate(-90 100 100)"/>`).join('')}<g class="end"><image class="pink" href="ball-pink.webp" x="76" y="-8" width="48" height="48"/><image class="gold" href="ball-gold.webp" x="76" y="-8" width="48" height="48"/></g></svg>`;
const clockText = left => left > 0 && left <= 10 ? String(left) : mmss(left);
const seg = (key, value, list) => `<div class="seg" data-seg="${key}">${list.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(v) === String(value)}">${l}</button>`).join('')}</div>`;
// The size and the time are chosen by their picture: a small board, a ball of wool that grows with the minutes.
const miniBoard = (n, on) => `<span class="mini" style="--s:${n}">${Array.from({ length: n * n }, (_, i) => `<u${on.includes(i) ? ' class="on"' : ''}></u>`).join('')}</span>`;
const pics = (n, html) => html.replace('class="seg"', `class="seg pics" style="--n:${n}"`);
const sizeField = o => `<div class="field">${T('Board')}${pics(2, seg('size', o.size, [[4, miniBoard(4, [0, 1, 6, 7, 11]) + '4 × 4'], [5, miniBoard(5, [1, 2, 8, 12, 13, 19]) + '5 × 5']]))}</div>`;
const timeField = o => `<div class="field">${T('Time')}${pics(4, seg('secs', o.secs, [[60, '1 min'], [90, '1½ min'], [120, '2 min'], [180, '3 min']].map(([v, l]) => [v, `<span class="yb" style="--d:${Math.round(48 * Math.sqrt(v / 180))}px"><svg viewBox="-9 -8.5 117 117">${Art.ball()}</svg></span>${l}`])))}</div>`;

const langField = () => `<div class="field langs">${T('Language')}${seg('lang', lang, [['en', 'English'], ['fr', 'Français']])}</div>`;

function solo() {
  view = 'solo'; scene('day', 'lobby');
  app.innerHTML = `<div class="stack solox" style="max-width:560px;margin:auto"><h1>${T('Solo')}</h1><div class="scat" aria-hidden="true">${Art.cat(me.cat, 'happy', 0, me.look)}</div><div class="panel stack">${pickCat()}${langField()}${sizeField(opts)}${timeField(opts)}</div><button class="btn hot" data-act="solo-go">${T('Start')}</button></div>`;
}
function daily() {
  const done = dailyDone();
  if (done) return results(done, true);
  view = 'daily'; scene('day', 'lobby');
  const s = Core.streak(records().filter(r => r.kind === 'daily').map(r => r.day), today()), now = new Date(), part = o => esc(now.toLocaleDateString(locale(), o)), week = part({ weekday: 'long' });
  app.innerHTML = `<div class="stack dayin"><h1>${T('Today’s puzzle')}</h1>
    <div class="dayhero"><div class="daycal" role="img" aria-label="${part({ weekday: 'long', day: 'numeric', month: 'long' })}"><i></i><i></i><div class="sheet"><b>${week[0].toUpperCase() + week.slice(1)}</b><strong>${now.getDate()}</strong><em>${part({ month: 'long' })}</em></div></div>
      <div class="daypal"><div class="bigcat">${Art.cat(me.cat, 'happy', 0, me.look)}</div>${s > 1 ? `<p class="dayrun"><b>${s}</b> <span>${T('days<br>in a row')}</span></p>` : ''}</div></div>
    ${dayPrize(Local.get('alone', false))}${Store.saves ? '<div class="panel daywho" hidden></div>' : ''}
    <div class="daygo"><button class="btn hot" data-act="daily-go">${T('Play my board')}</button><p>${T('3 minutes, one try')}</p></div></div>`;
  if (Store.saves) house.waiting(alone => { const box = $('.dayin .dayprize'); Local.set('alone', alone); if (box) box.outerHTML = dayPrize(alone); });
}

/* ---------- A round on this device ---------- */
// round: { kind, letters, size, secs, endAt, words: [[word, second, cells]], day?, tag? }
function startRound(r) {
  round = { words: [], endAt: Date.now() + r.secs * 1000, lang, ...r }; Core.use(round.lang);
  round.sel = []; round.found = new Set(round.words.map(w => w[0]));
  Local.set('live', live());
  drawRound(!round.words.length);
}
const live = () => { const { sel, found, moved, tap, chain, lastAt, mal, tip, said, ...rest } = round; return rest; };
// In a game with others nobody sees points until the big reveal at the end.
function drawRound(fresh) {
  view = 'round'; scene('night', 'play');
  app.innerHTML = `<div class="play"><div class="field-of-play"><div class="hud"><div class="timer" id="timer">${woolRing()}<div class="big clock" id="clock" role="timer"></div></div><div class="buddy">${Art.cat(myCat(), 'idle', 0, me.look)}</div><div class="big score" id="score"></div></div>
    <div class="say" id="say" aria-live="polite" data-hint="${T('Swipe letters, tap them, or type')}"></div>${round.special === 'fight' ? '<div class="fbar" id="fbar"></div><div class="wane" id="wane" aria-hidden="true"></div>' : ''}${board(round.letters, round.size, [], fresh ? 'deal' : '', round.gold)}${round.quest || round.co ? '<div class="aim" id="aim"></div>' : ''}${round.special && round.special !== 'fight' ? `<p class="rule">${T(specials[round.special].short)}</p>` : ''}</div>
    <div class="stack found"><div class="choose" id="choose" hidden></div><div class="row tools"><button class="btn line" data-act="rotate">${Art.icon('turn')}<span>${T('Rotate board')}</span></button>${round.kind === 'party' ? '' : `<button class="btn line" data-act="finish">${Art.icon('flag')}<span>${T('Finish early')}</span></button>`}</div><ul class="words" id="words"></ul></div></div>`;
  if (fresh) for (let i = 0; i < round.letters.length; i++) setTimeout(() => Sound.play('deal', i), i * 38);
  bindBoard(); paintRound(); paintFight(); tickRound(); fitRound();
}
function paintRound() {
  // Points stay secret until the round is over, so the screen only counts words.
  const n = round.words.length;
  $('#score').innerHTML = `<span>${n}</span> <small>${plural(n, 'word').split(' ')[1]}</small>`;
  if (round.quest) paintAim();
  $('#words').innerHTML = [...round.words].reverse().map(([w], i) => `<li class="${tone(w)} ${i ? '' : 'new'}">${word(w)}</li>`).join('');
}
function say(text, cls = '') { const el = $('#say'); if (el) el.style.setProperty('--long', Math.max(6, text?.length || 0)); if (el) el.innerHTML = !text ? '' : cls === 'bad' ? `<span class="bad ${text.length > 24 ? 'long' : ''}">${Art.head(round.kind === 'party' ? myCat() : me.cat, 'shock')}<span>${esc(text).replace(/^\p{Lu}{2,}/u, '<b>$&</b>')}</span></span>` : cls.startsWith('dupe') ? `<span class="${cls}">${esc(text)}</span>` : pop(text, cls); }
const spell = sel => sel.map(i => round.letters[i]).join('');
function select(sel) {
  const was = round.sel.length;
  round.sel = sel;
  trace($('.board'), sel, round.size);
  const el = $('#say'), text = spell(sel).toUpperCase(), chip = $('.chip.live', el); el.style.setProperty('--long', Math.max(6, text.length));
  if (!text) el.innerHTML = '';
  else if (chip && sel.length > was) chip.insertAdjacentHTML('beforeend', `<b>${esc(round.letters[sel.at(-1)].toUpperCase())}</b>`);
  else el.innerHTML = pop(text, 'live');
  if (sel.length) hush();
  if (sel.length > was || (sel.length === 1 && was !== 1)) { Sound.play('letter', sel.length - 1); navigator.vibrate?.(8); } else if (sel.length && sel.length < was) Sound.play('back', sel.length);
}
// How big a fuss the room makes of a word, by its length. Points grow by one a letter; the fuss grows faster.
const fuss = w => [0, 0, 0, 1, 1, 2, 3, 5][w.length] ?? 11;
const praise = { 2: 'Nice', 3: 'Lovely', 5: 'Purrfect', 11: 'Unreal' };
// A word already on the list: the path blinks, a tag lands on the board and the word jumps in the list.
function repeat(word, path) {
  const svg = $('.board'), shownWord = Core.show(word).toUpperCase(), [x, y] = Fx.mid(svg);
  round.chain = 0; streak(0); Sound.play('again'); navigator.vibrate?.([45, 60, 45]); mood($('.buddy .cat'), 'shock', 900);
  release(svg, path, 'dupe');
  say(T('{0} already found', shownWord), 'dupe');
  hush(); Fx.float(x, y, `<b>${esc(shownWord)}</b>${T('Already found!')}`, 'dupe');
  const li = $('#words').children[round.words.length - 1 - round.words.findIndex(([w]) => w === word)], ul = $('#words');
  if (!li) return;
  ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: Fx.still.matches ? 'auto' : 'smooth' });
  li.classList.remove('dupe'); void li.offsetWidth; li.classList.add('dupe'); setTimeout(() => li.classList.remove('dupe'), 1600);
}
const hush = () => document.querySelectorAll('.float.dupe').forEach(f => f.remove());
function submit(word, path) {
  round.sel = []; trace($('.board'), [], round.size);
  if (Date.now() >= round.endAt) return;
  if (path?.some(tied)) path = null;
  const W = word.toUpperCase(), svg = $('.board'), cat = $('.buddy .cat');
  const no = (sound, why) => { Sound.play(sound); if (path) release(svg, path, false); mood(cat, sound === 'wrong' ? 'shock' : 'angry', 700); round.chain = 0; if (sound === 'wrong') streak(0); say(why, 'bad'); Fx.shake($('#say')); };
  if (word.length < 3) return word.length < 2 ? say('') : no('again', T('At least 3 letters!'));
  if (!path && round.mal && Core.pathFor(round.letters, round.size, word)) return no('again', T('Some of its letters are tied up!'));
  if (!path) return no('wrong', T('{0} isn’t on the board', W));
  if (round.found.has(word)) return repeat(word, path);
  if (!Core.has(word)) return no('wrong', T('{0} isn’t in the word list', W));
  round.found.add(word);
  const golden = round.special === 'gold' && Core.boosted(round, word) || !!round.golden;
  if (round.golden) { round.golden = false; (round.au ||= []).push(word); }
  round.words.push([word, Math.min(round.secs, Math.max(0, Math.round(round.secs - (round.endAt - (round.extra || 0) - Date.now()) / 1000))), path]);
  Local.set('live', live());
  const p = fuss(word), now = Date.now();
  round.chain = now - (round.lastAt || 0) < 8000 ? (round.chain || 0) + 1 : 1; round.lastAt = now;
  say(Core.show(word).toUpperCase(), 'good'); Sound.play('word', p);
  if (round.kind !== 'party' || !party?.g?.big) Sound.play('says', round.kind === 'party' ? myCat() : me.cat, p); // with a big screen, the animal is heard there
  navigator.vibrate?.(p >= 5 ? [25, 40, 60] : 22);
  release(svg, path, true);
  const [x, y] = Fx.mid(svg.querySelector(`[data-i="${path.at(-1)}"]`));
  Fx.burst(x, y, 6 + p * 4, undefined, p >= 5 ? ['pom', 'scrap', 'star'] : ['pom', 'scrap'], .7 + p * .06);
  if (golden) { const [bx, by] = Fx.mid(svg); Fx.float(bx, by, T('Golden!'), 'praise p5'); Fx.burst(x, y, 14, ['#ffdf5e', '#fff6c4'], ['star'], .9); }
  else if (praise[p]) { const [bx, by] = Fx.mid(svg); Fx.float(bx, by, T(praise[p]), 'praise p' + p); }
  else if (round.chain >= 3) { const [bx, by] = Fx.mid(svg); Fx.float(bx, by, T('{0} in a row', round.chain), 'streak'); }
  fireworks(word.length, x, y, .6, round.kind === 'party' && party?.g?.big ? 0 : .6); // with a big screen, they are heard there
  if (p >= 5) { Fx.shake(app, 6); Fx.cannon(-1, 26); Fx.cannon(1, 26); }
  mood(cat, p >= 3 ? 'love' : 'happy', 1100);
  paintRound(); Fx.anim($('#score span'), [{ transform: 'scale(1.6) rotate(-6deg)' }, { transform: 'none' }], { duration: 380 });
  if (round.special === 'fight') { if (round.tip?.word === word) round.tip = null; streak((round.run || 0) + 1, word.length); }
  if (round.kind === 'party') publishMine();
  if (round.quest && Quest.level(round.quest).type === 'cover' && questNow(round).n >= Quest.level(round.quest).goals[0]) { const r = round; setTimeout(() => { if (round === r) endRound(false); }, 700); }
}
// Turning the board: it lifts a little and swings a quarter turn while its letters stay upright. Another press adds a turn.
let swing = null;
const swinging = () => swing ? Math.min(1, (performance.now() - swing.t) / 420) : 1, glide = u => 1 - (1 - u) ** 3;
const turning = () => swing ? -swing.from * (1 - glide(swinging())) : 0;
function spin(from) {
  swing = null; const svg = $('.board'); if (!svg || Fx.still.matches) return;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), c = round.size / 2, steps = Array.from({ length: 13 }, (_, i) => i / 12), o = { duration: 420 };
  g.append(...svg.childNodes); svg.append(g); g.style.transformOrigin = `${c}px ${c}px`; swing = { t: performance.now(), from };
  g.animate(steps.map(u => { const a = from * (1 - glide(u)), r = Math.abs(a % 90) * Math.PI / 180; return { transform: `rotate(${a}deg) scale(${1 / (Math.cos(r) + Math.sin(r))})` }; }), o);
  svg.querySelectorAll('[data-t]').forEach(l => l.animate(steps.map(u => ({ transform: `rotate(${-from * (1 - glide(u))}deg)` })), o));
  Sound.play('swish');
}
/* ---------- Wool fight: on the phone ---------- */
const tied = i => round?.mal?.kind === 'knots' && round.mal.cells.includes(i);
const loose = () => round.letters.map((l, i) => tied(i) ? '#' : l); // the letters that can be used now
const rivals = () => { const g = party?.g; if (!g || g.coop) return false; const mine = g.seats.indexOf(me.pid); return g.seats.some((p, i) => i !== mine && !(g.duel && g.sides[i] === g.sides[mine])); };
// n good words in a row. Six of them, or one of six letters, give a power; a wrong word starts the row again.
function streak(n, length = 0) {
  if (round.special !== 'fight') return;
  const wins = (n >= Fight.NEED ? 1 : 0) + (length >= Fight.NEED ? 1 : 0); round.run = n >= Fight.NEED ? 0 : n;
  if (wins && playing()) { round.owed = Math.min(3, (round.owed || 0) + wins); deal(); }
  Local.set('live', live()); paintFight();
}
// Powers are for the time that everybody plays, not for the extra seconds.
const playing = () => round.endAt - (round.extra || 0) - Date.now() > 1500;
function deal() {
  if (round.offer || !round.owed) return;
  round.owed--; round.offer = Fight.offer({ rivals: rivals(), before: round.before, time: round.times, shield: round.shield, golden: round.golden }); round.before = round.offer;
  const [x, y] = Fx.mid($('.board')); Fx.float(x, y, T('A power!'), 'praise p5'); Sound.play('unlock'); navigator.vibrate?.([30, 40, 30, 40, 80]);
}
function usePower(kind) {
  if (!round?.offer?.includes(kind) || !playing()) return;
  round.offer = null; (round.pw ||= []).push(kind); const [x, y] = Fx.mid($('.board')), told = (text, k = kind) => tell(text, k, 'good', 2600);
  Fx.float(x, y, Art.power(kind), 'face'); Sound.play(Fight.tricks.includes(kind) ? 'swish' : 'join', myCat()); navigator.vibrate?.(30);
  if (kind === 'time') { round.extra = (round.extra || 0) + Fight.MORE * 1000; round.times = (round.times || 0) + 1; round.endAt += Fight.MORE * 1000; Fx.anim($('#timer'), [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 500 }); told(T('5 more seconds at the end!')); }
  else if (kind === 'shield') { round.shield = true; told(T('Your shield is up!')); }
  else if (kind === 'golden') { round.golden = true; told(T('Your next word counts double!')); }
  else if (kind === 'hint') hint(); else told(T('On its way!'));
  deal(); Local.set('live', live()); publishMine(); paintFight();
}
// A good word nobody has shown yet on this phone: its first letter glows, and its length is told.
function hint() {
  const left = Core.commonOn(loose(), round.size).filter(w => !round.found.has(w)), long = left.filter(w => w.length >= 5 && w.length <= 8), from = long.length ? long : left; if (!from.length) return;
  const word = from[Math.floor(Math.random() * from.length)]; round.tip = { word, cell: Core.pathFor(loose(), round.size, word)[0], until: Date.now() + 15000 };
  tell(T('A word of {0} letters starts here', word.length), 'hint', 'good', 15000);
}
// What the strip above the board says for a while, instead of the row of beads.
function tell(text, kind, cls = '', ms = 2600) { round.said = { text, kind, cls, until: Date.now() + ms }; paintFight(); }
// Somebody's trick lands here. x: [id, to, from, kind, blocked, name]
function trickOn([id, , from, kind, blocked, name]) {
  round.hitAt = id; const who = esc(clean(String(name || '')) || T('Player')), n = round.letters.length, cat = Math.round(num(party.g.cats[party.g.seats.indexOf(from)], 0, Art.cats.length - 1, 0)), svg = $('.board'); if (!svg) return;
  if (blocked) { round.shield = false; tell(who, 'shield', 'good', 3000); round.said.cat = cat; paintFight(); svg.insertAdjacentHTML('afterend', `<div class="guard">${Art.power('shield')}</div>`); const g = $('.guard'); setTimeout(() => g.remove(), 1300); Sound.play('laugh', myCat()); navigator.vibrate?.(40); return Local.set('live', live()); }
  round.said = null; round.mal = { kind, who, cat, cells: Fight.cellsFor(kind, n), taps: 0, until: Date.now() + Fight.lasts[kind] * 1000 }; typed = '';
  if (round.sel.length) select([]);
  mood($('.buddy .cat'), 'shock', 1200); if (party.g.big) Sound.play('bonk'); else { Sound.play('shout', langOf(party.g), Math.floor(Math.random() * 60), cat); setTimeout(() => Sound.play('bonk'), 700); } // the TV shouts for everyone navigator.vibrate?.([80, 40, 80]); Fx.shake($('.field-of-play'));
  if (kind === 'spin') { const mine = round.mal, turn = () => { if (round?.mal === mine && view === 'round') acts.rotate(); }; turn(); setTimeout(turn, 1500); setTimeout(turn, 3000); }
  paintFight(true); Local.set('live', live());
}
// Five taps and the visitor laughs so much that they leave.
function tickle(e) {
  const m = round.mal, cat = $('.mal .cat'); m.taps++; Sound.play('laugh', m.cat); navigator.vibrate?.(15); mood(cat, 'laugh', 1500); Fx.shake($('.mal')); Fx.burst(e.clientX, e.clientY, 6, ['#ffd84d', '#ffffff'], ['star', 'pom'], .5);
  if (m.taps >= 5) endTrick(true);
}
function endTrick(won) {
  const g = $('.mal'); round.mal = null; if (won) Sound.play('hop');
  if (g) { g.classList.add('gone'); setTimeout(() => g.remove(), 450); } paintFight();
}
function fightTick() {
  const now = Date.now(); if (round.mal?.until <= now) endTrick(); if (round.tip?.until <= now) { round.tip = null; paintFight(); }
  if (round.offer && !playing()) round.offer = null;
  paintFight();
}
// Whose trick it is, with their face. The one who sits on the board can be tickled away.
const sent = (cls, cat, k, small, large) => `<span class="sent ${cls}" style="--c:${Art.at(cat).scarf}"><i>${Art.head(cat, cls ? 'sad' : 'laugh')}</i><span><em>${small}</em><b>${large}</b></span>${Art.power(k)}</span>`;
// The patches reach down to the end of the screen, whatever the list of words leaves.
const roomFor = pick => pick.style.setProperty('--low', Math.round(pick.parentNode.getBoundingClientRect().bottom - innerHeight + 14) + 'px');
// The time that a trick has left: wool on the top cord of the board, which one animation pulls away.
function paintWane(m) {
  const el = $('#wane'), id = String(m?.until || ''), ms = m && Fight.lasts[m.kind] * 1000; if (!el) return;
  if ((el.dataset.id || '') !== id) { el.dataset.id = id; el.innerHTML = m ? `<div><span style="animation:wane ${ms}ms ${Math.min(0, m.until - ms - Date.now())}ms linear both"><b></b></span></div>` : ''; }
  const s = m && String(Math.max(1, Math.ceil((m.until - Date.now()) / 1000))), b = $('b', el); if (b && b.textContent !== s) b.textContent = s;
}
function paintFight(news) {
  const bar = $('#fbar'); if (!bar || !round || round.special !== 'fight') return;
  const now = Date.now(), m = round.mal; if (round.said?.until <= now) round.said = null;
  const set = (el, html) => { if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; return true; } };
  const hit = (cls, k, text) => `<span class="hit ${cls}">${Art.power(k)}<b>${text}</b></span>`, run = round.run || 0;
  const badges = `${round.shield ? Art.power('shield') : ''}${round.golden ? Art.power('golden') : ''}`;
  set(bar, m ? m.kind === 'cat' ? sent('', m.cat, m.kind, T('{0} is napping', m.who), T('Tickle them!')) : sent('', m.cat, m.kind, T('{0} sends you', m.who), T('{0}!', T(Fight.names[m.kind]))) : round.said?.cat !== undefined ? sent('good', round.said.cat, 'shield', T('Your shield stops'), T('{0}!', round.said.text)) : round.said ? hit(round.said.cls, round.said.kind, round.said.text) : round.offer ? `<span class="hit good"><b>${T('Pick your power!')}</b></span>` : `<span class="beads" role="img" aria-label="${T('{0} of {1} words in a row', run, Fight.NEED)}">${Array.from({ length: Fight.NEED }, (_, i) => `<i class="${i < run ? 'f' : ''}"></i>`).join('')}</span>${badges}`);
  paintWane(m); if (news) Fx.anim($('.sent', bar), [{ transform: 'scale(.6)' }, { transform: 'scale(1.06)', offset: .7 }, { transform: 'none' }], { duration: 360 });
  const pick = $('#choose'); pick.hidden = !round.offer; pick.parentNode.classList.toggle('picking', !!round.offer);
  if (set(pick, round.offer ? round.offer.map(k => `<button class="${Fight.tricks.includes(k) ? 'trick' : 'help'}" data-act="power" data-power="${k}">${Art.power(k)}<b>${T(Fight.names[k])}</b><span>${T(Fight.does[k])}</span><i>${T(Fight.tricks.includes(k) ? 'Attack' : 'Help')}</i></button>`).join('') : '') && round.offer) { roomFor(pick); Fx.anim(pick, [{ transform: 'scale(.7)' }, { transform: 'scale(1.04)', offset: .7 }, { transform: 'none' }], { duration: 320 }); }
  const svg = $('.board'), old = $('.mal:not(.gone)', svg), at = i => [i % round.size, Math.floor(i / round.size)], NS = 'http://www.w3.org/2000/svg';
  if (m && !old && m.kind !== 'spin') {
    const g = document.createElementNS(NS, 'g'), s = round.size; g.setAttribute('class', `mal m-${m.kind} ${news ? 'new' : ''}`);
    g.innerHTML = m.kind === 'cat' ? Art.cat(m.cat, 'happy').replace('<svg class="cat"', `<svg class="cat" x="${s * .19}" y="${s * .22}" width="${s * .62}" height="${s * .724}"`) : m.cells.map((c, i) => { const [x, y] = at(c); return `<g class="one" style="--i:${i};transform-origin:${x + .5}px ${y + .5}px">${m.kind === 'knots' ? `<rect x="${x + .06}" y="${y + .05}" width=".88" height=".88" rx=".24" fill="#4a2c35" opacity=".28"/>${Art.onCell('bow', x, y, .0104)}` : Art.onCell('fog', x, y, .0138)}</g>`; }).join('');
    svg.append(g);
  }
  const tip = round.tip && String(round.tip.cell), ring = $('.tipring', svg);
  if ((ring?.dataset.c || null) !== (tip || null)) { ring?.remove(); if (tip) { const [x, y] = at(+tip), r = document.createElementNS(NS, 'rect'); Object.entries({ class: 'ring tipring', x: x + .07, y: y + .06, width: .86, height: .86, rx: .24, 'data-c': tip }).forEach(([k, v]) => r.setAttribute(k, v)); svg.append(r); } }
  svg.classList.toggle('goldnext', !!round.golden);
}
// Safari on iPhone ignores touch-action on a drawing (WebKit bug 200610) and scrolled the page under the finger, so the box around the board refuses too, and so do the touches themselves.
const hold = (el, ...types) => types.forEach(t => el.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }));
// On a phone held upright the round fits the screen exactly: the board gives up what is missing.
function fitRound() {
  const f = $('.play .field-of-play'), pick = $('#choose'); if (view !== 'round' || !f) return; f.style.maxWidth = '';
  if (innerWidth > 760 || innerWidth > innerHeight || document.body.classList.contains('tvbox')) return;
  for (let k = 0; k < 2; k++) { const over = document.documentElement.scrollHeight - innerHeight; if (over > 0) f.style.maxWidth = Math.max(230, f.offsetWidth - over) + 'px'; }
  if (pick && !pick.hidden) roomFor(pick);
}
addEventListener('resize', fitRound);
function bindBoard() {
  const svg = $('.board');
  hold(svg, 'touchstart', 'touchmove'); hold($('.play .field-of-play'), 'touchmove');
  let last = null;
  const place = (x, y) => { const b = svg.getBoundingClientRect(), unit = b.width / (round.size + .36); return [(x - b.left) / unit - .18, (y - b.top) / unit - .18]; };
  const at = (x, y) => {
    const [cx, cy] = place(x, y), col = Math.floor(cx), row = Math.floor(cy);
    if (col < 0 || row < 0 || col >= round.size || row >= round.size) return -1;
    return Math.hypot(cx - col - .5, cy - row - .47) < .43 ? row * round.size + col : -1;
  };
  const touches = i => Core.neighbours(round.size)[round.sel.at(-1)].includes(i);
  svg.onpointerdown = e => {
    if (last || swinging() < .6) return; // the letters are still on their way
    if (round.mal?.kind === 'cat') { e.preventDefault(); return tickle(e); }
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch {}
    last = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const i = at(e.clientX, e.clientY);
    round.moved = false; round.tap = false;
    if (tied(i)) { Sound.play('again'); Fx.shake($('.mal')); return select([]); }
    if (i < 0) return select([]);
    if (round.sel.length && i === round.sel.at(-1)) round.tap = true;
    else if (round.sel.length && !round.sel.includes(i) && touches(i)) select([...round.sel, i]);
    else select([i]);
  };
  svg.onpointermove = e => {
    if (!last || last.id !== e.pointerId || !round.sel.length) return;
    // Fast swipes skip pixels, so check points along the line since the last event.
    const dx = e.clientX - last.x, dy = e.clientY - last.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
    for (let k = 1; k <= n; k++) {
      const i = at(last.x + dx * k / n, last.y + dy * k / n), s = round.sel;
      if (i < 0 || i === s.at(-1) || tied(i)) continue;
      if (s.length > 1 && i === s.at(-2)) { select(s.slice(0, -1)); round.moved = true; }
      else if (!s.includes(i) && touches(i)) { select([...s, i]); round.moved = true; }
    }
    last.x = e.clientX; last.y = e.clientY;
    // The loose end of the yarn follows the finger.
    const [tx, ty] = place(last.x, last.y), [lx, ly] = [round.sel.at(-1) % round.size + .5, Math.floor(round.sel.at(-1) / round.size) + .5], far = Math.hypot(tx - lx, ty - ly), k = Math.min(1, .8 / (far || 1));
    trace(svg, round.sel, round.size, far > .2 && [lx + (tx - lx) * k, ly + (ty - ly) * k]);
  };
  const up = e => {
    if (!last || last.id !== e.pointerId) return;
    last = null;
    if (e.type === 'pointercancel') return select([]);
    trace(svg, round.sel, round.size);
    if (round.sel.length && (round.moved || round.tap)) submit(spell(round.sel), round.sel);
  };
  svg.onpointerup = up; svg.onpointercancel = up;
}
let typed = '';
addEventListener('keydown', e => {
  if (view !== 'round' || e.ctrlKey || e.metaKey || e.altKey) return;
  const letter = e.key.length === 1 ? Core.plain(e.key.toLowerCase()) : '';
  if (/^[a-z]+$/.test(letter)) typed = (round.sel.length ? '' : typed) + letter;
  else if (e.key === 'Backspace') typed = typed.slice(0, -1);
  else if (e.key === 'Escape') typed = '';
  else if (e.key === 'Enter' && typed) { e.preventDefault(); const w = typed; typed = ''; return submit(w, Core.pathFor(loose(), round.size, w)); }
  else return;
  round.sel = [];
  trace($('.board'), typed ? Core.pathFor(loose(), round.size, typed) || [] : [], round.size);
  Sound.play('letter', Math.max(0, typed.length - 1));
  say(typed.toUpperCase(), 'live');
});
function tickRound() {
  if (!round || view !== 'round' || !$('#timer')) return;
  const ms = Math.max(0, round.endAt - Date.now()), left = Math.ceil(ms / 1000), c = $('#clock');
  if (c.textContent !== clockText(left)) { c.textContent = clockText(left); $('#timer').style.setProperty('--left', Math.min(1, ms / 1000 / round.secs).toFixed(3)); // the ball turns a notch each second
    if (left && left <= 10) { Sound.play('tick', left); Fx.anim($('#timer'), [{ transform: 'scale(1.14)' }, { transform: 'none' }]); } }
  $('#timer').classList.toggle('late', left <= 10); document.body.classList.toggle('hurry', left <= 10 && left > 0);
  Sound.heat(left <= 10 ? 2 : left <= round.secs / 2 ? 1 : 0); Sound.rush(ms / 1000);
  if (round.special === 'fight') fightTick();
  if (view === 'round') cast.alone($('.buddy .cat'), left, round.lastAt || round.endAt - round.secs * 1000);
  if (!left) endRound();
}
function record(r, extra = {}, shared = null, strike = false) {
  const more = w => (r.special && Core.boosted(r, w) ? 1 : 0) + (r.au?.includes(w) ? 1 : 0);
  Core.use(langOf(r));
  const cells = Array(r.size ** 2).fill(0);
  r.words.forEach(([, , p]) => p?.forEach(i => cells[i]++));
  const easy = Core.commonOn(r.letters, r.size), mine = new Set(r.words.map(w => w[0]));
  return { kind: r.kind, lang: langOf(r), t: Date.now(), size: r.size, secs: r.secs, letters: r.letters, cells,
    used: Math.max(Math.min(30, r.secs), Math.min(r.secs, Math.round(r.secs - Math.max(0, r.endAt - Date.now()) / 1000))),
    score: r.words.reduce((s, [w]) => s + Core.worth(w, shared, strike, more(w)), 0), rules: 2, ...(r.special ? { special: r.special, gold: r.gold } : {}), ...(r.au?.length ? { au: r.au } : {}),
    w: r.words.map(([w, s]) => [w, s, !shared ? 0 : !shared.has(w) ? 2 : strike ? 1 : 0]), common: [easy.filter(w => mine.has(w)).length, easy.length], ...extra };
}
// Time ran out with a word half made: the board stays a moment under a "Too late!" tag, then the next screen comes.
let lateUntil = 0;
const LATE = 1500;
function tooLate(w) {
  const svg = $('.board'), W = w.toUpperCase(), [x, y] = Fx.mid(svg);
  lateUntil = Date.now() + LATE;
  svg.onpointerdown = svg.onpointermove = svg.onpointerup = svg.onpointercancel = null; $('.play').inert = true;
  svg.classList.add('late'); $('#timer').classList.add('late'); $('#clock').textContent = mmss(0);
  say(T('{0}: too late!', W), 'dupe late'); mood($('.buddy .cat'), 'shock', LATE); navigator.vibrate?.([70, 50, 140]);
  hush(); Fx.float(x, y, `<b>${esc(W)}</b>${T('Too late!')}`, 'dupe late'); Fx.shake(svg);
}
// timeUp is false when the player chose to stop early.
function endRound(timeUp = true) {
  const r = round, half = typed || spell(r.sel || []), late = timeUp && view === 'round' && half.length > 1; typed = '';
  Sound.play('over'); document.body.classList.remove('hurry');
  if (late) tooLate(half);
  if (r.kind === 'party') {
    r.over = true; view = 'over'; publishMine(true);
    const mine = party;
    if (late) setTimeout(() => { if (party === mine && view === 'over') phoneView(); }, LATE);
    return phoneView();
  }
  const kept = Store.add(record(r, r.quest ? questExtra(r) : dailyExtra(r)));
  const next = () => { hush(); Local.del('live'); if (r.quest) questEnd(kept, r); else finale(kept); };
  round = null; if (kept) Local.del('live');
  if (!late) return next();
  view = 'late'; setTimeout(() => { if (view === 'late') next(); }, LATE);
}

/* ---------- What a word means ---------- */
// The meanings are in one file for each language and first letter: e holds [word, kind, sense, sense…], w says which of
// those belong to a word as it was played.
const meanings = {};
function meaningOf(w, l) {
  const k = l + '-' + w[0];
  return (meanings[k] ||= fetch(`def-${k}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { delete meanings[k]; throw e; })).then(d => [d.w[w] ?? []].flat().map(i => d.e[i]));
}
const tellable = () => [...app.querySelectorAll('[data-word],[data-mean]')], wordOf = b => b.dataset.word || b.dataset.mean;
async function openMeaning(b) {
  const w = wordOf(b), l = Core.lang(), box = $('#meaning'), list = tellable(), i = list.indexOf(b), arrow = (d, name, path) => `<button class="icon" data-act="${d}" aria-label="${T(name)}" title="${T(name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  // On a phone the panel covers the board, so the word's path is drawn on a small one beside its meaning.
  const from = b.dataset.word && !Net.tv && innerWidth <= 760 && $('[data-reveal]'), { letters, size } = from ? JSON.parse(from.dataset.reveal) : {}, path = from ? Core.pathFor(letters, size, w) || [] : [], mini = path.length ? `<div class="miniboard">${board(letters, size)}</div>` : '';
  const shown = [...Core.show(w, l)], turn = list.length > 1 ? `<div class="turnword">${arrow('wordbefore', 'Previous word', 'M15 5l-7 7 7 7')}${arrow('wordafter', 'Next word', 'M9 5l7 7-7 7')}</div>` : '';
  const paint = html => { box.innerHTML = `<h2 class="felted ${tone(shown)}" style="--n:${shown.length}">${shown.map(c => `<u>${esc(c)}</u>`).join('')}</h2>${arrow('meaningdone', 'Close', 'M6 6l12 12M18 6L6 18')}<div class="inside">${mini || turn ? `<div class="wordside">${mini}${turn}</div>` : ''}<div class="senses">${html}</div></div>`; if (mini) trace($('.board', box), path, size); };
  box.dataset.at = i; paint(`<p class="soft">${T('Looking it up…')}</p>`); box.hidden = false; document.body.classList.add('reading');
  let html; const site = `https://${l}.wiktionary.org/wiki/${encodeURIComponent(Core.show(w, l))}`, link = Net.tv ? '' : `<p><a href="${site}" target="_blank" rel="noopener noreferrer">${T('Look it up in Wiktionary')}</a></p>`;
  try {
    const found = await meaningOf(w, l);
    html = found.length ? found.map(([name, kind, ...senses]) => `<h3>${esc(name)} <small>${esc(kind)}</small></h3><ol class="${senses.length > 1 ? '' : 'one'}">${senses.slice(0, 2).map(s => `<li>${esc(s)}</li>`).join('')}</ol>${senses.length > 2 ? `<details><summary>${T('More')}</summary><ol start="3">${senses.slice(2).map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>` : ''}`).join('') + `<p class="soft source">${l === 'fr' ? T('Meanings from French Wiktionary, CC BY-SA 4.0, shortened') : T('Meanings from WordNet and Webster’s 1913, shortened')}</p>` : `<p>${T('This word counts, but its meaning is not in our dictionary.')}</p>${link}`;
  } catch { html = `<p>${T('The meaning didn’t load. Check your connection.')}</p>${link}`; }
  if (!box.hidden && +box.dataset.at === i && $('h2', box).textContent === Core.show(w, l)) paint(html);
}
function closeMeaning() { $('#meaning').hidden = true; $('#meaning').innerHTML = ''; document.body.classList.remove('reading'); }
function nextWord(by) { const list = tellable(); if (list.length) list[(+$('#meaning').dataset.at + by + list.length) % list.length].click(); }
new MutationObserver(() => { if (!$('#meaning').hidden && !tellable().length) closeMeaning(); }).observe(app, { childList: true });

/* ---------- Results of one round ---------- */
function wordButtons(list, shared = null, strike = false, hide = false, rule = null) {
  return list.map(w => { const star = rule?.special && Core.boosted(rule, w) || !!rule?.au?.includes(w), base = Core.points(w), p = Core.worth(w, shared, strike, star ? 1 : 0), twice = shared && !shared.has(w); return `<button data-word="${esc(w)}" aria-pressed="false" class="${!hide && !p ? 'dead' : tone(w) + (twice && !hide ? ' twice' : '')}">${word(w)}${hide ? '' : `<i>${star && p ? '<em>★</em> ' : ''}${p > base ? `<em>${base} × ${p / base} =</em> ` : ''}${p}</i>`}</button>`; }).join('');
}
const byValue = (a, b) => b.length - a.length || (a < b ? -1 : 1);
// shared: words found by more than one player, or null when one person played.
// hide: leave out the points.
// others: the words of everyone else in the party, once the round has been counted. One list at a time, chosen by a head.
let lists = null;
const listOf = who => { const { mine, others, shared, strike, hide, rule } = lists, x = others.find(o => o.pid === who), got = x ? x.words : mine, own = new Set(mine);
  return `<h3>${x ? got.length ? T('Words of {0}', esc(x.name)) : T('{0} found no words this time', esc(x.name)) : got.length ? T('You found') : T('You found no words this time')}</h3><div class="words ${x ? 'theirs' : ''}">${wordButtons([...got].sort(byValue), shared, strike, hide, x ? { ...rule, au: x.au } : rule).replace(/<button data-word="([a-z]+)"/g, (b, w) => x && own.has(w) ? b + ' data-also' : b)}</div>${x && got.some(w => own.has(w)) ? `<p class="soft">${T('A check marks the words you found too.')}</p>` : ''}`; };
function othersOf(g) {
  const key = `${g.t0}:${g.round}`; if (party.heard?.key !== key) party.heard = { key, by: {} };
  for (const [pid, p] of players()) if (pid !== me.pid && p.r === g.round && typeof p.words === 'string') party.heard.by[pid] = { pid, name: clean(p.name) || T('Player'), words: [...new Set(p.words.slice(0, 2000).split(','))].filter(w => /^[a-z]{3,25}$/.test(w)), au: String(p.au || '').slice(0, 600).split(',') };
  return g.seats.map((pid, i) => party.heard.by[pid] && { ...party.heard.by[pid], cat: Math.round(num(g.cats[i], 0, Art.cats.length - 1, 0)) }).filter(Boolean);
}
function boardAndWords(letters, size, mine, shared, strike, hide, rule = null, others = []) {
  lists = { mine, others, shared, strike, hide, rule };
  const tab = (pid, cat, name, n) => `<button data-act="whose" data-v="${esc(pid)}" aria-pressed="${!pid}">${Art.head(cat, 'happy')}<span>${name}</span><b>${n}</b></button>`;
  const twice = !hide && shared && mine.some(w => !shared.has(w)), dead = !hide && shared && strike && mine.some(w => shared.has(w));
  const got = new Set([...mine, ...others.flatMap(o => o.words)]), missed = Core.suggest(letters, size).filter(w => !got.has(w)).sort(byValue);
  return `<div class="stack"><div class="revealbox" data-reveal='${esc(JSON.stringify({ letters, size }))}'>${board(letters, size, [], '', rule?.gold)}</div><p class="soft" style="text-align:center;color:inherit">${T('Tap a word to see its path and what it means.')}</p></div>
    <div class="panel stack">${others.length ? `<div class="whose" role="group" aria-label="${T('Words of the round')}">${tab('', myCat(), T('You'), mine.length)}${others.map(o => tab(o.pid, o.cat, esc(o.name), o.words.length)).join('')}</div>` : ''}<div class="wholist stack">${listOf('')}</div>
    ${twice ? `<p class="soft">${T('Words that only you found count double.')}</p>` : ''}
    ${dead ? `<p class="soft">${T('Crossed-out words were found by someone else too, so they score nothing.')}</p>` : ''}
    ${rule?.quest ? '' : `<h3>${T('{0} left behind', plural(missed.length, 'everyday word'))}</h3><div class="words">${wordButtons(missed.slice(0, 40), null, false, hide)}</div>`}</div>`; // an adventure board can be played again, so what was missed stays a secret
}
let shown = null;
function results(r, again) {
  Core.use(langOf(r)); view = 'results'; shown = r; scene('party', 'results');
  const same = records().filter(x => x.kind === r.kind && langOf(x) === langOf(r) && x.size === r.size && x.secs === r.secs && x.id !== r.id);
  const best = same.length ? Math.max(...same.map(x => x.score)) : null;
  const mine = r.w.map(w => w[0]);
  const s = r.kind === 'daily' ? Core.streak(records().filter(x => x.kind === 'daily').map(x => x.day), today()) : 0;
  const record1 = best !== null && r.score > best;
  const got = starsOf(r), top = [...mine].sort(byValue)[0], missed = Core.suggest(r.letters, r.size).filter(w => !mine.includes(w)).sort(byValue)[0];
  const card = (title, w, cls) => w ? `<button class="pick ${cls}" data-word="${esc(w)}" aria-pressed="false"><span>${title}</span><b class="tiles n${Math.min(7, w.length)}" style="--n:${w.length}">${[...word(w).replace(/<[^>]+>/g, '')].map(c => `<u>${c}</u>`).join('')}</b></button>` : '', fig = (v, name, cls = '') => `<div class="${cls}"><b>${v}</b>${name}</div>`, unit = (v, k) => plural(v, k).replace(/^\S+\s/, ''), won = Shop.of(r, me.pid);
  const news = s ? T('{0} in a row. Next puzzle tomorrow.', plural(s, 'day')) : best === null ? '' : record1 ? `<i>${T('New record!')}</i> ${T('Before: {0}', best)}` : T('Your best is {0}.', best);
  if (!again) setTimeout(() => { if (shown === r && view === 'results') mood($('.bigcat .cat'), !r.score ? 'sad' : record1 ? 'love' : 'happy', 4000); }, 300);
  app.innerHTML = `<div class="stack"><div class="waitroom endpage soloend topline ${r.kind === 'daily' ? 'dayend' : ''}"><div class="stars" role="img" aria-label="${T('{0} of 3 stars', got)}">${[1, 2, 3].map(n => star(n <= got)).join('')}</div>
      <div class="onspool ${spoolOf(me.look)}" style="--c:${Art.at(me.cat).scarf}"><div class="bigcat">${Art.cat(me.cat, 'idle', 0, me.look)}</div><div class="spool"><div class="nums">${figOf(r.score, 'point')}${figOf(mine.length, 'word')}${won ? fig('+' + won, Art.button(), 'coin') : ''}</div></div></div>
      ${news ? `<p class="verdict">${news}</p>` : ''}${r.kind === 'daily' && Store.saves ? '<div id="daystand"></div>' : ''}${top || missed ? `<div class="panel picks">${card(T('Your finest word'), top, 'best')}${card(T('The one that got away'), missed, 'lost')}</div>` : ''}
      <div class="again ${r.kind === 'daily' ? 'day' : ''}">${r.kind === 'daily' ? `<button class="btn line" data-act="copy">${T('Copy result')}</button><button class="btn hot" data-act="solo">${T('Play solo')}</button>` : `<button class="btn line" data-act="solo" aria-label="${T('Settings')}">${Art.icon('list')}</button><button class="btn hot" data-act="solo-go">${T('Play again')}</button>`}<button class="btn line" data-act="to-board" aria-label="${T('See the board')}">${Art.icon('grid')}</button></div></div>
    <p class="boardsum">${T('{0}, including {1} of {2} everyday words on the board.', plural(mine.length, 'word'), r.common[0], r.common[1])}</p>
    ${r.kind === 'daily' && Store.saves ? '<div id="famday"></div>' : ''}<div class="two top">${boardAndWords(r.letters, r.size, mine, null)}</div></div>`;
  if (r.kind === 'daily') house.today(r);
}

/* ---------- The end of a round for one player ----------
   The words come back one at a time, traced on the board, while the score winds a yarn past three stars and the best
   score so far. The finest word is kept for last, then comes the verdict. */
// A padded, knitted star; one that is missing leaves a stitched empty place.
const STAR = 'M0-10.200C1.400-10.200 2.700-5.400 3.900-4.500S10.300-3.900 10.700-2.600 6.800 1.300 6.300 2.700 7.700 8.600 6.600 9.400 1.500 6.700 0 6.700-5.500 10.200-6.600 9.400-5.800 4.100-6.300 2.700-11.100-1.300-10.700-2.600-5.100-3.600-3.900-4.500-1.400-10.200 0-10.200z';
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="plg" cx=".4" cy=".3" r=".75"><stop offset="0" stop-color="#ffe98f"/><stop offset=".55" stop-color="#ffc93f"/><stop offset="1" stop-color="#e99a1c"/></radialGradient><pattern id="plk" width="2.600" height="2.200" patternUnits="userSpaceOnUse"><path d="M0 .3L1.300 1.500L2.600 .3" fill="none" stroke="#a96404" stroke-width=".5" opacity=".42"/></pattern></defs></svg>');
const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="-14 -14 28 28" aria-hidden="true"><g class="off" transform="scale(1.120)"><path d="${STAR}" class="o1"/><path d="${STAR}" class="o2"/></g><g class="lit" transform="scale(1.120)"><path d="${STAR}" transform="translate(0 1.500)" fill="#a5620c" stroke="#a5620c" stroke-width="2.400"/><path d="${STAR}" fill="url(#plg)" stroke="#f2ab2b" stroke-width="2.200"/><path d="${STAR}" fill="url(#plk)"/><path d="${STAR}" transform="scale(.84)" fill="none" stroke="#fff6d8" stroke-width=".95" stroke-dasharray="1.900 1.300" stroke-linecap="round"/><path d="M-1.800-6.300C-2.400-4.500-3-3.500-4.800-3.100" stroke="#fff" stroke-width="1.300" fill="none" stroke-linecap="round" opacity=".75"/></g></svg>`;
const starsOf = r => Core.goals(r.letters, r.size, r.secs).filter(g => r.score >= g).length;
const verdicts = ['Just warming up', 'Nicely done!', 'Superb!', 'Purrfection!'];
function finale(r) {
  Core.use(langOf(r));
  const same = records().filter(x => x.kind === r.kind && langOf(x) === langOf(r) && x.size === r.size && x.secs === r.secs && x.id !== r.id), best = same.length ? Math.max(...same.map(x => x.score)) : 0;
  const goals = Core.goals(r.letters, r.size, r.secs), list = r.w.map(w => w[0]).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)), end = Math.max(goals[2], best) * 1.12;
  if (!list.length) return results(r);
  view = 'finale'; shown = r; scene('night', 'play'); endShow(); scrollTo(0, 0);
  const pace = Math.min(800, Math.max(150, 8000 / list.length)), at = n => Math.min(100, n / end * 100).toFixed(1);
  let sum = 0, stars = 0, beaten = false;
  const s = show = { timer: 0 }, later = (ms, f) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (show === s) f(); }, ms); };
  app.innerHTML = `<div class="finale"><div class="f-top"><div class="bigcat">${Art.cat(me.cat, 'happy', 0, me.look)}</div><div class="f-score"><span class="big sum">0</span><small>${plural(0, 'point').split(' ')[1]}</small></div></div>
    <div class="skein"><div class="track"><div class="wound" style="width:0%"><svg viewBox="0 0 100 100" aria-hidden="true"><image href="ball-pink.webp" width="100" height="100"/></svg></div></div>${goals.map(g => `<span class="goal" style="left:${at(g)}%">${star(false)}</span>`).join('')}${best ? `<span class="flag" style="left:${at(best)}%">${T('Best {0}', best)}</span>` : ''}</div>
    <div class="f-word" aria-live="polite"><p class="kick">${T('Let’s count your words')}</p></div>
    <div class="f-board">${board(r.letters, r.size)}</div>
    <button class="btn line" data-act="skip">${T('Skip')}</button></div>`; paintTabs();
  function add(w, last) {
    const svg = $('.board'), path = Core.pathFor(r.letters, r.size, w) || [], p = Core.points(w), cat = $('.f-top .cat');
    sum += p; trace(svg, path, r.size);
    $('.f-word').innerHTML = `${pop(Core.show(w).toUpperCase(), 'good')}<span class="big plus">+${p}</span>`;
    $('.sum').textContent = sum; $('.f-score small').textContent = plural(sum, 'point').split(' ')[1]; $('.wound').style.width = at(sum) + '%';
    Fx.anim($('.sum'), [{ transform: `scale(${last ? 1.7 : 1.3})` }, { transform: 'none' }], { duration: last ? 500 : 240 });
    if (last || pace > 450) Sound.play('word', fuss(w)); else Sound.play('score', Math.floor(sum / end * 12));
    if (path.length && (last || pace > 300)) { const [x, y] = Fx.mid(svg.querySelector(`[data-i="${path.at(-1)}"]`)); Fx.burst(x, y, last ? 26 : 5, undefined, last ? ['pom', 'star'] : ['pom', 'scrap'], last ? 1.1 : .6); fireworks(w.length, x, y, .7); }
    app.querySelectorAll('.goal').forEach((g, i) => {
      if (i < stars || sum < goals[i]) return;
      stars = i + 1; $('.star', g).classList.add('on'); Fx.anim(g, [{ transform: 'scale(2.6) rotate(-40deg)' }, { transform: 'none' }], { duration: 480 });
      const [x, y] = Fx.mid(g); Fx.burst(x, y, 16, ['#ffdf5e', '#fff6c4', '#ff8fc0'], ['star'], .8); setTimeout(() => { if (show === s) Sound.play('join', me.cat); }, 120); mood(cat, 'love', 900);
    });
    if (best && !beaten && sum > best) { beaten = true; $('.flag').classList.add('beaten'); $('.flag').textContent = T('New best!'); Fx.anim($('.flag'), [{ transform: 'scale(2)' }, { transform: 'none' }], { duration: 420 }); Sound.play('crash'); }
  }
  let i = 0;
  function step() {
    if (i >= list.length - 1) return hush();
    add(list[i++], false); Sound.heat(i / list.length > .6 ? 2 : 1); later(pace, step);
  }
  // A breath before the finest word.
  function hush() {
    trace($('.board'), [], r.size); Sound.heat(0);
    if (list.length < 3) return later(250, () => { add(list.at(-1), true); later(1500, verdict); });
    Sound.play('roll', 1.3); mood($('.f-top .cat'), 'shock', 1400, false);
    $('.f-word').innerHTML = `<p class="kick">${T('And your finest word…')}</p>`;
    later(1400, () => { add(list.at(-1), true); Fx.shake(app, 6); later(1700, verdict); });
  }
  function verdict() {
    const won = beaten || stars === 3 || (r.kind === 'daily' && stars > 0);
    scene('party', 'none'); trace($('.board'), [], r.size); $('.finale').classList.add('told'); paintTabs();
    $('.f-word').innerHTML = `<h1 class="slam">${beaten ? T('New best!') : T(verdicts[stars])}</h1>`;
    mood($('.f-top .cat'), won || stars > 1 ? 'love' : 'happy', 5000);
    if (won) { Sound.play('crash'); setTimeout(() => { if (show === s) Sound.play('air', me.cat); }, 350); Fx.confetti(110); Fx.cannon(-1, 36); Fx.cannon(1, 36); } else if (stars) { Sound.play('go'); Fx.confetti(stars * 25); } else Sound.play('love', me.cat);
    later(won ? 4400 : 2200, close);
  }
  const close = () => { endShow(); results(r); };
  s.skip = close;
  later(900, step);
}

/* ---------- The table of a party ---------- */
function saveTable(kind, rows, id) {
  if (rows.length < 2) return;
  Store.add({ id, kind, players: rows.map(r => ({ name: r.name, ...(r.pid ? { pid: r.pid } : {}), total: r.total, place: Core.place(rows.map(x => x.total), r.total) })) });
}
// Fireworks of wool, more and bigger with every letter. They start at x, y and open behind everything else.
const wools = { 4: '#4fc78f', 5: '#43b4ea', 6: '#a17cf2' };
function fireworks(n, x, y, ease = 1, loud = ease, aside = false) {
  const N = Math.round([0, 0, 0, 0, 1, 2, 4, 6][n] * ease) || (n > 7 ? Math.round(9 * ease) : 0), W = innerWidth, H = innerHeight, unit = Math.min(W * .3, H * .22) * (n > 7 ? 1 : .55 + (n - 4) * .13);
  // One on each side in turn, the first ones near whoever found the word.
  const spots = [[.14, .24], [.86, .2], [.3, .1], [.7, .1], [.93, .42], [.07, .48], [.5, .07], [.68, .4], [.36, .4]], first = aside && n < 6 ? (x < W / 2 ? [[.29, .2], [.71, .14]] : [[.71, .2], [.29, .14]]) : n < 6 ? [[Math.max(.12, Math.min(.88, x / W - .1)), .22], [Math.max(.12, Math.min(.88, x / W + .14)), .14]] : spots;
  Fx.settle(); if (loud && !Fx.still.matches) Sound.play('fire', n, loud);
  for (let i = 0; i < N; i++) { const [a, b] = (first[i] || spots[i]), c = wools[n] || Art.wools[(i * 2) % Art.wools.length]; Fx.rocket(x, y, W * a, H * b, unit * (i % 3 === 2 ? .7 : 1), c, wools[n] ? (i % 2 ? '#fff6c4' : '#ffd84d') : Art.wools[(i * 2 + 3) % Art.wools.length], i * (n > 6 ? 90 : 130)); }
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
function endShow() { document.body.classList.remove('counting'); if (show) { clearTimeout(show.timer); show = null; } }
// What a round adds to the reveal.
// Its last part names those for whom the word was golden: they get its plain points once more.
function logOf(t, ids, n, golden = () => false) {
  const by = new Map();
  t.players.forEach((p, i) => p.words.forEach(w => by.set(w, [...(by.get(w) || []), ids[i]])));
  return [...by].map(([w, who]) => { const au = who.filter(id => golden(id, w)); return [w, who, t.value[w], n, ...(au.length ? [au] : [])]; });
}
// players: [{ pid, name, cat, total, got }], got being the sceptres they have. done runs when the winner is to be shown.
function startShow(players, log, l, done, { kind = 'plain', title, maps } = {}) {
  if (kind === 'round') players = players.map(p => ({ ...p, total: log.reduce((s, x) => s + gain(x, p.pid), 0) })); // a round is counted from zero
  const list = Core.revealOrder(log), pace = Core.revealPace(list.length).map((s, i) => s + [0, .15, .45, .8, 1.2][Math.max(0, Math.min(8, list[i][0].length) - 4)]), // the longer a word, the longer it stays
    secret = kind === 'last', sums = {}, counts = {}, top = Math.max(1, ...players.map(p => p.total));
  players.forEach(p => { counts[p.pid] = 0; sums[p.pid] = p.total - log.reduce((s, x) => s + gain(x, p.pid), 0); });
  const names = who => who.map(id => players.find(p => p.pid === id)?.name).filter(Boolean).map(esc).join(', ');
  const stopped = {}; let lift = .3, won = null; // for the last round: who has stopped, and how high the others are
  const height = pid => secret ? (stopped[pid]?.h ?? lift).toFixed(3) : (Math.max(0, sums[pid]) / top).toFixed(3), tower = pid => app.querySelector(`.tower[data-pid="${pid}"]`);
  const pts = x => Math.max(0, ...x[1].map(pid => gain(x, pid))); // what the word gave. In a secret round only the totals are hidden
  const chip = x => `<li class="${x[2] ? tone(x[0]) : 'dead'} ${gilt(x).length ? 'gilt' : ''}"><span>${word(x[0], l)}</span><b class="pt">${pts(x)}</b></li>`;
  const heads = x => players.length > 1 && !players[0].cats ? `<span class="finders">${x[1].map(pid => players.find(p => p.pid === pid)).filter(Boolean).slice(0, 8).map(p => Art.head(p.cat, 'happy', p.look)).join('')}</span>` : '';
  // Under the word, only why it is worth more: who found it and for how much is told on the spools.
  const timed = x => Math.round(pts(x) / Core.points(x[0]));
  const got = x => { const m = timed(x), au = gilt(x).length, one = players.length > 1 && x[1].length === 1; return `<p class="got">${m > 1 ? `<span class="${m > 2 ? 'three' : ''}">${m === 2 && au ? T('Golden letter') : m === 3 && au && one ? T('Golden and unique word') : m === 2 && one ? T('Unique word') : ''} <b>×${m}</b></span>` : ''}</p>`; };
  // The board the word comes from, beside it, with the thread on its way through the letters. Words of several rounds each have theirs.
  const rounds = [...new Set(list.map(x => x[3]))].filter(n => maps?.[n]), pathOf = x => { const m = maps?.[x[3]]; return m && (m.gold >= 0 && Core.pathFor(m.letters, m.size, x[0], m.gold) || Core.pathFor(m.letters, m.size, x[0])); };
  // Which letters of a word as it is written lie on the golden tile. A Qu tile gives two, and œ stands for two.
  const gilt = x => { const m = maps?.[x[3]], path = m?.gold >= 0 && x[2] ? pathOf(x) : null, k = path ? path.indexOf(m.gold) : -1; if (k < 0) return []; const from = path.slice(0, k).reduce((n, i) => n + m.letters[i].length, 0), to = from + m.letters[m.gold].length; let at = 0; return [...Core.show(x[0], l)].flatMap((c, i) => { const a = at; at += /[œæ]/i.test(c) ? 2 : 1; return a < to && at > from ? [i] : []; }); };
  const chart = () => rounds.length && !won && !s.climb && !s.hush ? `<div class="chart" aria-hidden="true">${rounds.map(n => { const x = list[Math.max(0, s.i - 1)], on = x?.[3] === n; return `<div data-round="${n}" ${on ? '' : 'hidden'}>${board(maps[n].letters, maps[n].size, on && s.i ? pathOf(x) || [] : [], x && s.i ? tone(x[0]) : '', maps[n].gold)}</div>`; }).join('')}</div>` : '';
  const follow = (x, sec) => {
    const box = $('.chart'), path = pathOf(x); if (!box) return; box.querySelectorAll('[data-round]').forEach(e => { e.hidden = +e.dataset.round !== x[3]; });
    const svg = $(`[data-round="${x[3]}"] .board`, box), at = s.i; if (!svg || !path) return; svg.setAttribute('class', 'board ' + tone(x[0]));
    let n = sec < .5 || Fx.still.matches ? path.length : 1; const gap = Math.min(110, sec * 550 / path.length), go = () => { if (show !== s || s.i !== at || !svg.isConnected) return; trace(svg, path.slice(0, n), maps[x[3]].size); if (n++ < path.length) setTimeout(go, gap); }; go();
  };
  // How far the count has come: a ball of yarn rolls and leaves its thread behind. A button marks where the words of one player only begin. No numbers, for the suspense.
  const some = list.length || 1, shared = list.filter(x => x[1].length > 1).length, cut = shared / some, both = shared && shared < list.length;
  const floor = innerWidth > 760 && innerHeight > 500; // a wide screen has room for the thread on the floor, under the presents
  const reel = () => `<div class="reel ${floor ? 'floor' : ''} ${s.i > shared ? 'own' : ''}" style="--a:${cut};--p:${s.i / some}" aria-hidden="true"><div class="yline"><div class="run"><div><i></i><i></i></div></div>${both ? '<svg class="knob" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#ffd24a"/><circle cx="5" cy="5" r="3.9" fill="none" stroke="#c98f16" stroke-width=".5"/><g fill="#8a5a10"><circle cx="3.7" cy="3.7" r=".8"/><circle cx="6.3" cy="3.7" r=".8"/><circle cx="3.7" cy="6.3" r=".8"/><circle cx="6.3" cy="6.3" r=".8"/></g></svg>' : ''}<div class="roll"><i></i><i></i></div></div></div>`;
  const s = show = { i: 0, timer: 0, hush: false }; document.body.classList.add('counting'); gauge('count'); // the room holds still, so that the count runs smoothly
  const later = (ms, f) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (show === s) f(); }, ms); };
  const tally = () => { const [n, ...rest] = plural(s.i, 'word').split(' '); return `<b>${n}</b> ${rest.join(' ')}`; }; // the words told so far, never how many are still to come
  const later2 = (ms, f) => { const at = s.i; setTimeout(() => { if (show === s && s.i === at) f(); }, ms); }; // something small during a word
  const kick = () => s.hush ? T('And the winner is…') : s.climb ? T('The final climb') : title?.() || T('The big reveal');
  const sum = pid => secret ? stopped[pid]?.total ?? '?' : sums[pid], under = pid => secret ? stopped[pid] ? T('Place {0}', stopped[pid].place) : '' : plural(counts[pid], 'word');
  const spoils = () => { const win = players.filter(p => won.includes(p.pid)), more = win.length === 1 && win[0].got; return won.length ? `${banner1(win.length > 1 ? win.length > 3 ? T('{0} winners this round', win.length) : T('{0} share the round', win.map(p => p.name).join(T(' and '))) : T('{0} wins the round', win[0].name))}<p class="crownline">${Art.sceptre()}<b>${win.length > 1 ? T('A sceptre each!') : more ? T('Sceptre number {0} for {1}!', more + 1, esc(win[0].name)) : T('A sceptre for {0}!', esc(win[0].name))}</b></p>` : `<h1 class="slam">${T('Nobody scored')}</h1>`; };
  s.html = () => `<div class="reveal ${s.hush ? 'hush' : ''} ${secret ? 'secret' : ''} ${won ? 'awarded' : ''} ${chart() ? 'charted' : ''}"><div class="spot ${chart() ? 'mapped' : ''} ${players.length > 4 ? 'crowded' : ''}">${chart()}<div class="told">${chart() && !floor ? reel() : ''}${won ? spoils() : `<p class="kick">${kick()}</p><div class="bigword"></div>`}</div><ul class="words trail">${won || s.climb ? '' : list.slice(Math.max(0, s.i - 9), Math.max(0, s.i - 1)).reverse().map(chip).join('')}</ul>${chart() ? `<p class="told-n">${tally()}</p>` : ''}</div>
    <div class="towers ${players.length > 4 ? 'many' : ''}" style="--k:${players.length}">${players.map(p => `<div class="tower ${p.cats ? 'team' : spoolOf(p.look)} ${won?.includes(p.pid) ? 'on' : ''}" data-pid="${p.pid}" style="--c:${p.color || Art.at(p.cat).scarf};--h:${height(p.pid)}"><div class="well"><div class="lift">${p.cats ? `<div class="pack">${p.cats.map(([c, wore, look]) => Art.cat(c, 'idle', wore, look)).join('')}</div>` : Art.cat(p.cat, 'idle', p.wore, p.look)}${won?.includes(p.pid) ? `<span class="held">${Art.sceptre()}</span>` : ''}<div class="block"><i class="turn"><i></i></i><i class="tag"></i><span class="big sum">${sum(p.pid)}</span><b class="sewn" style="--n:${Math.max(4, [...p.name].length)}">${esc(p.name)}</b><span class="count-w">${under(p.pid)}</span>${sceptres((p.got || 0) + (won?.includes(p.pid) ? 1 : 0))}</div></div></div></div>`).join('')}</div>${floor && maps ? chart() ? reel() : '<div class="reel floor gone"></div>' : ''}
    <div class="row"><button class="btn line" data-act="skip" aria-label="${kind === 'round' ? won ? T('Go on') : T('Skip to the sceptre') : T('Skip to the winner')}">${kind === 'round' && won ? T('Go on') : T('Skip')}</button></div></div>`;
  const paint = pid => { const t = tower(pid); if (!t) return; t.style.setProperty('--h', height(pid)); $('.sum', t).textContent = sum(pid); $('.count-w', t).textContent = under(pid); };
  // Whoever found the word: their step lights up in their colour, with the points above their head.
  const unlight = () => { $('.towers')?.classList.remove('lit'); app.querySelectorAll('.tower.on').forEach(t => { t.classList.remove('on'); $('.bub', t)?.remove(); }); };
  // The thread of a word leaves its side and runs behind the companion down to the spool; golden when the word counts double or more.
  function spin(pid, twice) {
    const a = $('.bigword .chip'), b = $('.block', tower(pid)); if (!a || !b || Fx.still.matches || document.body.classList.contains('calm')) return;
    const w = a.getBoundingClientRect(), r = b.getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.top + r.height * .1, side = x1 < w.left + w.width / 2 ? -1 : 1, x0 = side < 0 ? w.left - 6 : w.right + 6, y0 = w.top + w.height * .55, x2 = x1 + side * r.width * .3, p = `M${x0} ${y0}C${x0 + side * w.height * .7} ${y0 + (y1 - y0) * .2} ${x2 + side * r.width * .45} ${y0 + (y1 - y0) * .5} ${x2} ${y1}`, el = document.createElement('div');
    el.className = 'spun'; el.style.setProperty('--c', twice ? '#ffc42e' : getComputedStyle(tower(pid)).getPropertyValue('--c')); el.innerHTML = `<svg aria-hidden="true">${`<path pathLength="1" d="${p}"/>`.repeat(3)}</svg>`;
    $('.reveal').append(el); setTimeout(() => el.remove(), 680);
  }
  function step() {
    const x = list[s.i], last = list.length - s.i; if (!x) return later(900, after);
    const [w, who, worth] = x, only = players.length > 1 && who.length === 1, sec = pace[s.i], big = $('.bigword'), trail = $('.trail');
    if (s.i && trail) { trail.insertAdjacentHTML('afterbegin', chip(list[s.i - 1])); if (trail.children.length > 8) trail.lastChild.remove(); }
    s.i++;
    who.forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); follow(x, sec); const n = $('.told-n'); if (n) { n.innerHTML = tally(); Fx.anim(n.firstChild, [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 240 }); } $('.reel')?.style.setProperty('--p', s.i / some); $('.reel')?.classList.toggle('own', s.i > shared);
    if (both && s.i === shared + 1) { const k = $('.knob'); if (k) { const [a, b] = Fx.mid(k); Fx.anim(k, [{ transform: 'scale(2.2) rotate(180deg)' }, { transform: 'none' }], { duration: 500 }); Fx.burst(a, b, 12, ['#ffdf5e', '#fffaf0'], ['star'], .7); } Sound.play('sparkle'); }
    if (big) big.style.setProperty('--long', w.length), big.innerHTML = `${pop(Core.show(w, l).toUpperCase(), worth ? 'good' : 'lost', gilt(x))}${got(x)}<p class="sr">${names(who)}</p>`;
    app.querySelectorAll('.chart .board').forEach(b => b.classList.remove('hit')); // the golden letter shines in the word and on the board
    if (gilt(x).length) later2(260, () => { const b = $('.bigword .leaf'); if (!b) return; const [a, c] = Fx.mid(b); Fx.burst(a, c, 10, ['#ffdf5e', '#fff6c4', '#ffb800'], ['star'], .7); $(`[data-round="${x[3]}"] .board`)?.classList.add('hit'); Sound.play('sparkle'); });
    unlight(); $('.towers')?.classList.toggle('lit', sec > .45); // a quick list would flicker, so there the others stay bright
    Sound.heat(s.i / list.length > .75 ? 2 : s.i / list.length > .35 ? 1 : 0);
    if (!worth) Sound.play('snip'); else if (last <= 6 || sec > .7) Sound.play('word', fuss(w)); else Sound.play('score', Math.floor(s.i / list.length * 12));
    who.forEach(pid => {
      paint(pid); const t = tower(pid), cat = t && $('.cat', t); if (!cat) return;
      t.classList.add('on'); const by = times(x, pid); $('.lift', t).insertAdjacentHTML('beforeend', `<span class="bub ${worth ? '' : 'none'} ${sec > .45 ? 'after' : ''}">+${gain(x, pid)}${by > 1 && by !== timed(x) ? ` <i class="${by > (only ? 2 : 1) ? 'au' : ''}">×${by}</i>` : ''}</span>`);
      t.querySelectorAll('.cat').forEach(cat => mood(cat, !worth ? 'sad' : only && worth >= 6 ? 'love' : 'happy', Math.max(500, sec * 900))); if (!secret) Fx.anim($('.sum', t), [{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 260 });
      if (sec > .45 && worth && who.length < 5) spin(pid, times(x, pid) > 1);
      if (sec > .3 && worth) { const r = $('.block', t).getBoundingClientRect(), a = r.left + r.width / 2, b = r.top; Fx.burst(a, b, only ? 8 : 4, [(q => q.color || Art.at(q.cat).scarf)(players.find(p => p.pid === pid)), '#fffaf0'], ['pom', 'scrap'], .6); }
    });
    const from = worth && (sec > .35 || w.length > 6) && tower(who[0]); // a quick list keeps its fireworks for the long words
    if (from) { const [a, b] = Fx.mid($('.cat', from)); fireworks(w.length, a, b, 1, 1, innerWidth > 760); } // on each side of the word, never through it
    if (worth && w.length > 6) { Fx.shake($('.towers'), 6); app.querySelectorAll('.tower .cat').forEach((c, i) => Fx.anim(c, [{ transform: 'none' }, { transform: `translateY(-${w.length > 7 ? 1.9 : 1}em) rotate(${i % 2 ? 7 : -7}deg)` }, { transform: 'none' }], { duration: 520, delay: i * 50, easing: 'ease-out' })); }
    if (last === 1) later(sec * 1000, after); else later(sec * 1000, step);
  }
  const addUp = () => { unlight(); while (s.i < list.length) { const x = list[s.i++]; x[1].forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); } };
  const after = () => kind === 'round' ? award() : secret ? climb() : hush();
  // The round's winner is given a sceptre, which comes down turning into their paw.
  function award() {
    addUp(); const most = Math.max(...players.map(p => sums[p.pid])); won = most > 0 ? players.filter(p => sums[p.pid] === most).map(p => p.pid) : []; Sound.heat(0);
    const el = $('.reveal'); if (el) el.outerHTML = s.html();
    if (!won.length) { Sound.play('sad', players[0].cat); return later(2600, done); }
    $('.towers')?.classList.add('lit'); Sound.play('fanfare'); setTimeout(() => { if (show === s) Sound.play('applause'); }, 1300);
    won.forEach(pid => { const t = tower(pid), held = t && $('.held', t); if (!held) return;
      Fx.anim(held, [{ transform: 'translateY(-60vh) rotate(-540deg) scale(1.7)' }, { transform: 'translateY(0) rotate(12deg) scale(1.15)', offset: .8 }, { transform: 'rotate(12deg)' }], { duration: 1100, easing: 'cubic-bezier(.3,.7,.4,1)' });
      setTimeout(() => { if (show !== s || !held.isConnected) return; const [a, b] = Fx.mid(held); Fx.burst(a, b, 26, ['#ffdf5e', '#fff6c4', '#ff8fae', '#c9b6ff'], ['star', 'pom'], 1); t.querySelectorAll('.cat').forEach(c => mood(c, 'love', 4500)); Sound.play('love', players.find(p => p.pid === pid).cat); }, Fx.still.matches ? 0 : 950); });
    Fx.confetti(50); app.querySelectorAll('.tower').forEach((t, i) => { if (!won.includes(t.dataset.pid)) setTimeout(() => t.querySelectorAll('.cat').forEach(c => { mood(c, 'happy', 3000, false); cast.pose(c, 'clap', 3000); }), 1100 + i * 90); });
    later(6500, done);
  }
  // Everybody rises together. Those with the lowest totals stop first, and the last two never stop here.
  // On a big screen the crown to be won hangs under the title, the same one whoever wins, and each player has a lamp.
  const stage = () => {
    const el = $('.reveal'); if (!floor || !Net.tv && innerWidth <= 760 || !el || $('.prizecrown', el) || players.length < 2) return; el.classList.add('staged');
    const mid = innerWidth / 2, H = innerHeight, foot = $('.towers', el).getBoundingClientRect().bottom, down = Math.max(-H * .07, Math.min(H * .063, H * .883 - foot)); el.style.setProperty('--down', down + 'px'); // the spools stay clear of the ribbon below them
    const ways = players.map(p => { const t = tower(p.pid); if (!t) return ''; const b = t.getBoundingClientRect(), x = b.left + b.width / 2, w = b.width * .48, y = b.bottom - H * .008, x0 = mid + (x - mid) * .25; return `<path data-of="${p.pid}" d="M${x0 - 9} 0L${x - w} ${y}Q${x} ${y + H * .035} ${x + w} ${y}L${x0 + 9} 0Z"/>`; }).join('');
    el.insertAdjacentHTML('afterbegin', `<div class="lamps" aria-hidden="true"><svg viewBox="0 0 ${innerWidth} ${H}" preserveAspectRatio="none"><defs><linearGradient id="lampray" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop stop-color="#ffe2a0" stop-opacity=".5"/><stop offset=".85" stop-color="#ffd48a" stop-opacity=".05"/></linearGradient></defs>${ways}</svg></div><div class="prizecrown" aria-hidden="true">${Art.crownIcon(3)}</div>`);
  };
  const unmap = () => { $('.chart')?.remove(); $('.told-n')?.remove(); $(floor ? '.none' : '.reel')?.remove(); $('.reel')?.classList.add('gone'); $('.spot')?.classList.remove('mapped'); $('.reveal')?.classList.remove('charted'); };
  function climb() {
    addUp(); const order = [...players].sort((a, b) => sums[a.pid] - sums[b.pid]), totals = players.map(p => sums[p.pid]), goal = sums[order.at(-2).pid] || sums[order.at(-1).pid];
    if (!Math.max(...totals)) return done();
    const levels = [...new Set(order.filter(p => sums[p.pid] < goal).map(p => sums[p.pid]))], up = v => .3 + .7 * v / goal; let at = 0, k = 0, note = 0; clearInterval(s.notes);
    s.climb = true; unmap(); stage(); Sound.heat(2); const spot = text => { const b = $('.bigword'); if (b) b.innerHTML = text ? `<p class="crownline"><b>${text}</b></p>` : ''; };
    const el = $('.reveal'); if (el) { $('.kick', el).textContent = kick(); $('.trail', el).innerHTML = ''; } spot('');
    const rise = (v, ms, then) => { lift = up(v); at = v; players.forEach(p => { const t = tower(p.pid); if (!t || stopped[p.pid]) return; t.classList.add('on'); t.style.setProperty('--rise', ms + 'ms'); t.style.setProperty('--h', height(p.pid)); }); $('.towers')?.classList.add('lit', 'rising');
      clearInterval(s.notes); s.notes = setInterval(() => { if (show !== s) return clearInterval(s.notes); Sound.play('score', Math.min(13, note++ % 14)); }, 330); later(ms, () => { clearInterval(s.notes); then(); }); };
    const next = () => {
      const v = levels[k++];
      if (v === undefined) return rise(goal, Math.max(1500, 3600 * (goal - at) / goal), hush);
      rise(v, Math.max(700, 3600 * (v - at) / goal), () => {
        const out = players.filter(p => sums[p.pid] === v), left = players.length - Object.keys(stopped).length - out.length;
        out.forEach(p => { stopped[p.pid] = { h: lift, total: v, place: Core.place(totals, v) }; const t = tower(p.pid); if (!t) return; t.classList.remove('on'); paint(p.pid); if ($('.staged')) { t.classList.add('out'); $(`.lamps [data-of="${p.pid}"]`)?.classList.add('off'); $('.block', t).insertAdjacentHTML('beforeend', `<i class="rank">${T('Place {0}', stopped[p.pid].place).replace('Place ', '')}</i>`); } Fx.anim($('.sum', t), [{ transform: 'scale(2)' }, { transform: 'none' }], { duration: 420 }); t.querySelectorAll('.cat').forEach(c => mood(c, 'sad', 1800)); });
        Sound.play('hop'); Sound.play('sad', out[0].cat); spot(T(out.length > 1 ? '{0} stop here. {1} still climbing!' : '{0} stops here. {1} still climbing!', out.map(p => esc(p.name)).join(T(' and ')), left)); later(1500, next);
      });
    };
    later(700, next);
  }
  function hush() {
    clearInterval(s.notes); addUp();
    if (!players.some(p => sums[p.pid] > 0)) return done();
    s.hush = true; unmap(); stage(); Sound.music('none'); Sound.heat(0); Sound.hold(16); Sound.hush(1); lights('low'); toldAt = Date.now(); // a breath, then a roll of drums that swells, and the orchestra, whose great chord comes with the name
    const drum = players.length > 1, wait = drum ? 5000 : 2900;
    if (drum) setTimeout(() => { if (show !== s) return; Sound.play('drums'); if (!Fx.still.matches) $('.towers')?.animate(Array.from({ length: 61 }, (_, i) => ({ transform: `translate(${(i % 2 ? 1 : -1) * (.5 + i / 18)}px, ${(i % 4 < 2 ? 1 : -1) * i / 40}px)` })), { duration: 4600 }); }, 400);
    setTimeout(() => { if (show === s) Sound.play('tutti'); }, wait - 2000);
    players.forEach(p => { paint(p.pid); const t = tower(p.pid); if (t) t.querySelectorAll('.cat').forEach(c => mood(c, 'shock', wait + 300, false)); });
    const el = $('.reveal'); if (el) { el.classList.add('hush'); $('.kick', el).textContent = kick(); $('.bigword', el).innerHTML = '<span class="dots big"><i>●</i><i>●</i><i>●</i></span>'; $('.trail', el).innerHTML = ''; }
    later(wait, done);
  }
  s.skip = () => { if (s.hush) return; clearTimeout(s.timer); clearInterval(s.notes); if (kind !== 'round') hush(); else if (won) done(); else award(); };
  setTimeout(() => { // the numbers to come are sewn while the title shows
    const jobs = [...app.querySelectorAll('.tower')].flatMap(t => { const c = getComputedStyle(t).getPropertyValue('--c'), sum = $('.sum', t), n = $('.count-w', t); return [...(sum ? Sew.ready(sum, c, '0123456789', true) : []), ...(n ? Sew.ready(n, c, '0123456789' + [...new Set(plural(1, 'word') + plural(2, 'word'))].join('').replace(/\d/g, ''), true) : [])]; });
    const go = () => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 7) jobs.shift()(); if (jobs.length && show === s) setTimeout(go, 9); }; go();
  }, 60);
  later(1500, step);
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

/* ---------- Special rounds and teams ---------- */
const specials = {
  gold: { name: 'Golden letter', long: 'Every word that goes through the golden letter counts double!', short: 'Golden letter: words through it count double' },
  flash: { name: 'Lightning round', long: 'Half the time, and every word counts double!', short: 'Lightning round: every word counts double' },
  fight: { name: 'Wool fight', long: 'A word of 6 letters, or 6 good words in a row, gives you a power!', short: 'Wool fight' },
  big: { name: 'Giant board', long: 'Five by five letters, for longer words!', short: 'Giant board' },
};
// Two teams: every crown comes down on the winning side at once.
function duelCheer() {
  app.querySelectorAll('.won .hat').forEach(g => Fx.anim(g, [{ transform: 'translateY(-160px) scale(1.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1200, delay: 500, fill: 'backwards' }));
  const won = [...app.querySelectorAll('.won .cat')]; if (!won.length) return lights('');
  spotlights([won[0], won.at(-1)]); setTimeout(() => { if (won[0].isConnected) salute(rows().find(r => sideOf(party.h, r.pid) === sideOfWinner())?.cat ?? 0, onStage().filter(c => !won.includes(c))); }, 2400);
}
const sideOfWinner = () => { const t = party.h.totals; return (t.t1 || 0) > (t.t0 || 0) ? 1 : 0; };
const teams = [{ name: 'Sun team', color: '#ffb52e' }, { name: 'Moon team', color: '#7f8cff' }];
const roundLine = h => h.coop ? T('Level {0}', h.level) : T('Round {0} of {1}', h.round, h.rounds);
const duel = h => !!h.duel, sideOf = (h, p) => h.sides?.[p] ? 1 : 0, bothSides = h => h.teams && new Set(h.seats.map(p => sideOf(h, p))).size > 1;
const lineUp = h => h.teams ? [...h.seats].sort((a, b) => sideOf(h, a) - sideOf(h, b)) : h.seats;
const idOf = (h, p) => duel(h) ? 't' + sideOf(h, p) : p;
const totalOf = (h, p) => h.totals[duel(h) ? 't' + sideOf(h, p) : p] || 0, wordsOf = (h, p) => countWords(h.log, duel(h) ? 't' + sideOf(h, p) : p);
// The letter that most words go through would be too easy to find, so it is one of the five best.
function goldenCell(letters, size) {
  const n = letters.map(() => 0); Core.commonOn(letters, size).forEach(w => Core.pathFor(letters, size, w).forEach(i => n[i]++));
  return n.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0])[Math.floor(Math.random() * 5)][1];
}
function newRound(h) {
  if (h.base) Object.assign(h, h.base);
  const kind = h.coop ? Coop.kind(h.level, h.extra, h.size) : h.fight ? 'fight' : h.extra ? Core.special(h.round + 1, h.rounds, h.past ||= [], h.size, Math.random, h.seats.length > 1) : '', told = h.fight && !h.coop && h.round > 0; (h.past ||= []).push(kind);
  h.base = { secs: h.secs, size: h.size };
  if (kind === 'flash') h.secs = Math.max(Math.min(30, h.secs), Math.round(h.secs / 2)); if (kind === 'big') h.size = 5;
  const letters = Core.board(h.size);
  Object.assign(h, { phase: 'count', round: h.round + 1, deal: (h.deal || 0) + 1, letters, special: kind, gold: kind === 'gold' ? goldenCell(letters, h.size) : -1, until: Date.now() + ((kind || h.coop) && !told ? 9000 : 4000), res: {}, dup: [], awards: [], hits: [], more: {} });
  h.maps = { ...(h.round > 1 ? h.maps : {}), [h.round]: { letters, size: h.size, gold: h.gold } }; // for the count of the words
  if (h.coop) Object.assign(h, { goal: Coop.goal(h, h.seats.length), have: 0, share: [], facts: [], passed: null, back: false, spare: 0 });
}

/* ---------- Party: shared ----------
   Every device in the room keeps one small state object that the others can read.
   The host screen's object has h (the game); a player's has p (their name and words).
   The host alone decides phases and scores. Players may only ask it to move on. */
const codeChars = 'bcdfghjklmnpqrstvwxz';
// About how many ems the code takes on the big screen, so that wide letters shrink instead of sliding under the settings.
const codeWide = c => [...c.toUpperCase()].reduce((n, x) => n + ('WM'.includes(x) ? 1.15 : .84), .1).toFixed(2);
const newCode = () => Array.from({ length: 4 }, () => codeChars[Math.floor(Math.random() * codeChars.length)]).join('');
async function connect(p) {
  party = p;
  const mine = p;
  let room = null;
  try { room = await Net.open(p.code, peers => { if (party === mine) { mine.peers = peers; onRoom(); } }, () => { if (party === mine) lost(); }); } catch {}
  if (party !== mine) { room?.leave(); return false; }
  if (!room) { noRoom(); return false; }
  p.room = room;
  return true;
}
// The battery of a phone. The screen is only kept on while a party needs it: always on the big screen, and on a phone during a
// round, or for five minutes after the last touch. The room stands still when nobody looks at it.
let touched = Date.now(), lock = null, asking = false;
addEventListener('pointerdown', () => { touched = Date.now(); rests(); }, true); addEventListener('keydown', () => { touched = Date.now(); rests(); }, true);
const since = () => Date.now() - touched;
async function stayAwake() {
  const g = party && !party.h ? hostState() : null, want = !document.hidden && !!party && (!!party.h || ['count', 'play', 'collect', 'tally', 'reveal'].includes(g?.phase) || since() < 300e3);
  if (!want) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock && !lock.released || asking) return;
  asking = true; try { lock = await navigator.wakeLock?.request('screen') || null; } catch {} asking = false;
}
function rests() { const small = !Net.tv && !party?.h; document.body.classList.toggle('still', small && (!!party || view === 'round' || since() > 8000)); document.body.classList.toggle('dozing', small && since() > 30000); }
setInterval(() => { stayAwake(); rests(); }, 2000);
function leaveParty() { endShow(); Brag.reset(); $('#brag').hidden = true; if (party) { party.room?.leave(); party = null; round = null; forget(); Local.del('joined'); } }
// A round of a party is kept, for whoever leaves it and comes back before it ends.
const forget = () => { if (Local.get('live', null)?.kind !== 'party') Local.del('live'); };
function lost() { endShow(); party = null; round = null; view = 'lost'; scene('day', 'lobby'); app.innerHTML = `<div class="stack center"><h1>${T('Connection lost')}</h1><p>${T('Open the party again to carry on. Your score is kept on the party screen.')}</p><button class="btn hot" data-go="home">${T('Back to start')}</button></div>`; }
function noRoom() {
  party = null; view = 'lost'; scene('day', 'lobby');
  app.innerHTML = `<div class="stack center" style="max-width:600px;margin:auto"><h1>${T('This device can’t join')}</h1><p>${Net.needsAccount ? T('Party screens connect only for people signed in to Claude who have been invited to this page. Sign in and reload.') : T('The game server did not answer. Check that this device is on the same Wi-Fi.')}</p><div class="row"><button class="btn hot" data-act="solo">${T('Play solo')}</button><button class="btn line" data-go="home">${T('Back to start')}</button></div></div>`;
}
const wait = text => { app.innerHTML = `<div class="stack center"><div class="bigcat">${Art.cat(me.cat, 'sleep', 0, me.look)}</div><p style="font-size:22px">${text}</p><button class="btn line" data-act="leave">${T('Leave')}</button></div>`; };
// Looking for a party by its code. When nobody answers for a while the page says so, and goes on looking.
function seek(code) {
  if ($(`.seeking[data-code="${code}"]`)) return;
  app.innerHTML = `<div class="stack center seeking" data-code="${esc(code)}"><h1>${T('Looking…')}</h1><div class="roomcode" aria-label="${T('Party code')} ${esc(code)}">${[...code.toUpperCase()].map(c => `<span>${esc(c)}</span>`).join('')}</div><div class="bigcat">${Art.cat(me.cat, 'idle', 0, me.look)}</div><div class="rug"></div><p role="status">${T('Knocking at the door…')}</p><button class="btn hot huge" data-act="recode">${T('Change the code')}</button></div>`;
  const box = $('.seeking'); setTimeout(() => { if (!box.isConnected) return; $('h1', box).textContent = T('Party not found'); $('p', box).textContent = T('Check the code on the TV. We keep looking!'); mood($('.cat', box), 'shock', 2500); }, 5000);
}
function onRoom() { if (party.h) hostRoom(); if (party && (!party.h || party.playing)) phoneRoom(); }

/* ---------- Party: host screen ---------- */
async function host(saved, placed) {
  leaveParty();
  view = 'host'; goTo(place); scene('day', 'lobby'); wait(T('Opening a party…'));
  const h = saved?.h || { phase: 'lobby', round: 0, rounds: 3, secs: 90, size: 4, strike: false, extra: true, teams: false, coop: false, sides: {}, lang, letters: [], res: {}, seats: [], names: {}, cats: {}, totals: {}, t0: Date.now(), ...Local.get('partyOpts', {}) };
  if (saved && h.phase !== 'lobby' && h.phase !== 'final') { if (!['results', 'reveal', 'tally'].includes(h.phase)) h.round--; h.phase = h.round ? 'results' : 'lobby'; }
  h.lang = h.phase === 'lobby' ? lang : langOf(h);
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
function sendHost() {
  const { h } = party;
  if (h.phase === 'count' || h.phase === 'play') h.rem = Math.max(h.phase === 'play' ? -60000 : 0, h.until - Date.now()); // below zero, only those who won extra time are still playing
  const { until, names, totals, log, cats = {}, base, past, awards, looks = {}, told, got, best, maps, facts, ...rest } = h; // log stays here: it is long, and it is a secret
  h.crowns = rest.crowns = h.seats.map(crownsOf);
  party.room?.set({ h: { ...rest, v: VERSION, big: !party.playing, letters: h.letters.join(','), cats: h.seats.map(p => cats[p] ?? 0), sides: h.seats.map(p => sideOf(h, p)), more: h.seats.map(p => h.more?.[p] || 0), best: h.seats.map(p => (h.best || []).includes(idOf(h, p)) ? 1 : 0), res: h.seats.map(p => [p, h.res[p]?.score || 0, totalOf(h, p), wordsOf(h, p), h.wore?.[p] || 0]), dup: `${(h.dup || []).join(',')},`.slice(0, party.playing ? 1100 : 2300).replace(/,[^,]*$/, '') } });
  Local.set('host', { saved: Date.now(), code: party.code, playing: party.playing, h, ref: party.ref });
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
  if (h.phase === 'count' && now >= h.until) { h.phase = 'play'; h.until = now + h.secs * 1000; sendHost(); if (Net.tv) setTimeout(() => gauge('play'), 3000); if (!party.playing) Sound.play('go'); }
  else if (h.phase === 'play' && now >= h.until + overtime(h)) { h.phase = 'collect'; h.until = now + 4000; sendHost(); if (!party.playing) Sound.play('over'); document.body.classList.remove('hurry'); cast.stop(); return hostRoom(); }
  else if (h.phase === 'collect' && now >= h.until) return hostScore();
  else if ((h.phase === 'play' || h.phase === 'count') && now - (party.sent || 0) > 1000) { party.sent = now; sendHost(); }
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
  Brag.add({ feat, pid, name: esc(h.names[pid]), cat: h.cats[pid], look: h.looks?.[pid], crown: crownsOf(pid), mood, seat: p => app.querySelector(`[data-pid="${p}"] .cat`) });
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
// The wool that comes off the ball as the time goes lies in loops under it.
// What will be played, in one line.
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
  const frame = JSON.stringify([h.phase, h.round, h.seats, h.names, h.cats, h.rounds, h.secs, h.size, h.strike, party.playing, h.lang, party.tune, party.more, h.extra, h.fight, h.teams, h.sides, h.phase === 'count' && (!!h.special || h.coop) && left > 4, h.coop, h.lives]);
  if (party.painted !== frame || view !== 'host') {
    Core.use(h.lang);
    const news = party.shown !== `${h.phase}:${h.round}`; party.shown = `${h.phase}:${h.round}`;
    party.painted = frame; view = 'host'; if (news && h.phase === 'lobby') Brag.reset();
    scene(...{ lobby: ['day', 'lobby'], count: ['night', 'none'], play: ['night', 'play'], collect: ['night', 'none'], results: ['party', 'lobby'], tally: ['night', 'play'], reveal: ['night', 'play'], final: ['party', 'results'] }[h.phase]);
    // During a round the players sit on both sides of the board; a team keeps its side.
    const all = lineUp(h), cut = h.teams && bothSides(h) ? all.filter(p => !sideOf(h, p)).length : Math.ceil(all.length / 2), wing = l => `<div class="wing w${l.length}">${l.map(p => seat(p)).join('')}</div>`;
    const couch = h.phase === 'play' ? `<div class="couch wings">${wing(all.slice(0, cut))}${wing(all.slice(cut))}</div>` : `<div class="couch">${lineUp(h).map((p, i, all) => (h.teams && i && sideOf(h, p) !== sideOf(h, all[i - 1]) ? '<div class="gap"></div>' : '') + seat(p)).join('')}${h.phase === 'lobby' && !h.seats.length ? Array.from({ length: 5 }, () => '<div class="seat empty"><div class="cushion"></div></div>').join('') : ''}</div>`;
    const words = () => [...new Set((party.valid || []).flat())].sort(byValue);
    if (h.phase === 'tally' && !show) startShow((duel(h) ? teamRows() : rows()).map(p => ({ ...p, got: p.got - (h.best.includes(p.pid) ? 1 : 0) })), (h.log || []).filter(x => x[3] === h.round), h.lang, hostNext, { maps: h.maps, kind: 'round', title: () => roundLine(h) });
    if (h.phase === 'reveal' && !show) { const all = duel(h) ? teamRows() : rows(), open = all.length < 2, told = h.told || []; startShow(all, (h.log || []).filter(x => !told.includes(x[3])), h.lang, hostNext, open ? { maps: h.maps } : { maps: h.maps, kind: 'last', title: () => told.length ? T('The big reveal') : T('The scores stay secret') }); }
    app.innerHTML = `<div class="tv at-${h.phase} ${party.tune ? party.more ? 'tuning full' : 'tuning' : ''}">${{
      lobby: () => party.tune ? options(h) : `<div class="lobbytop invite"><div class="ticket">${url ? `<div class="qr">${qr(url + '#join-' + party.code)}</div>` : ''}<div><h1>${T('Join the party')}</h1><p>${url ? T('Scan with your phone, or open Tangle and enter') : T('Open Tangle on your phone and enter')}</p><div class="big roomcode" style="--len:${codeWide(party.code)}">${[...party.code.toUpperCase()].map(c => `<span>${c}</span>`).join('')}</div><p class="soft">${Net.needsAccount ? T('Each phone needs a Claude sign-in and an invitation to this page.') : esc(url)}</p></div></div>
        <div class="panel plan"><h3>${T('This party')}</h3><ul>${plan(h).map(x => `<li>${x}</li>`).join('')}</ul><button class="btn line" data-act="tune">${T('Change')}</button></div></div>
        <div class="bar call"><button class="btn hot huge" data-act="next" ${h.seats.length ? '' : 'disabled'}>${!h.seats.length ? T('Waiting for players') : T('Start with {0}', plural(h.seats.length, 'player'))}</button><div class="row"><button class="btn line" data-act="full">${T('Full screen')}</button>${Net.site && window.Remote?.direct ? `<button class="btn line" data-act="direct">${T('A phone can’t connect?')}</button>` : ''}<button class="btn line" data-act="leave">${T('End party')}</button></div></div>${couch}`,
      count: () => h.coop && left > 4 ? `<div class="stack center announce"><h2>${roundLine(h)}</h2><h1 class="slam huge1 ${h.special ? 'sp-' + h.special : 'sp-coop'}">${T('{0} together', plural(h.goal, 'point'))}</h1><p>${h.special ? T(specials[h.special].long) : T('Each word counts once, whoever finds it.')}</p>${Coop.balls(h.lives)}</div>${couch}` : h.special && left > 4 ? `<div class="stack center announce"><h2>${roundLine(h)}</h2><h1 class="slam huge1 sp-${h.special}">${T(specials[h.special].name)}</h1><p>${T(specials[h.special].long)}</p>${h.special === 'fight' ? `<div class="powers" aria-hidden="true">${['spin', 'fog', 'shield', 'golden', 'time'].map((k, i) => `<i class="${i < 2 ? 'bad' : ''}">${Art.power(k)}</i>`).join('')}</div>` : ''}</div>${couch}` : `<div class="stack center"><div class="panel banner"><b>${roundLine(h)}</b><small>${T('{0}, words of 3 letters and more', lengths[h.secs] || mmss(h.secs))}</small></div><div class="countball"><svg viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg><div class="big count" id="tick"></div></div></div>${couch}`,
      play: () => `<div class="stage">${board(h.letters, h.size, [], news ? 'deal' : '', h.gold)}<div class="stagetime"><p>${h.special ? T(specials[h.special].name) : roundLine(h)}${h.coop || h.rounds < 2 ? '' : `<span class="pips" aria-hidden="true">${Array.from({ length: h.rounds }, (_, i) => `<i class="${i < h.round ? 'on' : ''}"></i>`).join('')}</span>`}</p><div class="timer giant" id="timer">${woolRing()}<div class="big clock" id="tick"></div></div>${h.special === 'fight' && !h.coop ? '<div class="fightsay" aria-live="polite"></div>' : ''}${h.coop ? `<div class="colevel hang ${h.seats.length > 4 ? 'slim' : ''}" id="colevel">${Coop.balls(h.lives)}<div class="cowrap" data-have="${h.have}">${Coop.tally(h.have, h.goal)}${coopScarf(h, 'down')}</div></div>` : ''}</div></div>${couch}`,
      collect: () => `<div class="stack center"><h1 class="slam huge1">${h.coop && h.have >= h.goal ? T('Goal reached!') : T('Time’s up!')}</h1><p>${T('Untangling everyone’s words')}</p></div>${couch}`,
      results: () => `<div class="wrapup ${h.coop ? 'coopend' : 'page'} ${(h.awards || []).length ? '' : 'bare'}"><div class="missedbox">${board(h.letters, h.size, [], '', h.gold)}<div class="missedword"></div></div><div class="stack">${h.coop ? '' : `<p>${roundLine(h)}</p>`}${h.coop ? coopResults(h) : `<h1 class="slam">${h.round >= h.rounds ? T('That was the last round') : T('{0} found around the table', plural(words().length, 'word'))}</h1>`}${(h.awards || []).length ? `<ul class="awards">${h.awards.map((a, i) => `<li style="--i:${i};--c:${Art.at(h.cats[a.pid]).scarf}">${Art.head(h.cats[a.pid], 'happy', h.looks?.[a.pid])}<span><b>${T(a.title)}</b>${esc(h.names[a.pid])}, ${T(a.text, a.n)}</span></li>`).join('')}</ul>` : ''}${h.coop ? '' : `<p class="soft hint">${T(h.seats.length < 2 ? 'Scores stay secret until the big reveal.' : h.round >= h.rounds ? h.rounds > 1 ? 'Who wins the party? Drum roll, please!' : 'This round’s points stay secret until the end.' : 'Who is ahead? That stays secret until the end.')}</p>`}<div class="row"><button class="btn hot huge" data-act="next">${h.coop ? goWord(h) : h.round >= h.rounds ? T(h.rounds > 1 && h.seats.length > 1 ? 'The big reveal' : 'Reveal the scores') : T('Next round')}</button>${h.coop && h.lives ? `<button class="btn line" data-act="co-stop">${T('Stop here')}</button>` : ''}<button class="btn line" data-act="leave">${T('End party')}</button></div></div></div>${couch}`,
      tally: () => show ? show.html() : '', reveal: () => show ? show.html() : '',
      final: () => { const r = rows(); return `<div class="stack center ${h.coop ? '' : 'finale'}">${h.coop ? coopFinal(h) : duel(h) ? teamFinal() : winner(r) + podium(r)}<div class="row"><button class="btn hot huge" data-act="next">${T('Play again')}</button><button class="btn line" data-go="stats">${T('Statistics')}</button><button class="btn line" data-act="leave">${T('End party')}</button></div></div>`; },
    }[h.phase]()}</div>`;
    sides(h.phase === 'count');
    if (news && h.phase === 'play') h.letters.forEach((_, i) => setTimeout(() => Sound.play('deal', i), i * 38));
    if (news && h.phase === 'collect') app.querySelectorAll('.cat').forEach(c => mood(c, 'shock', 1800));
    if (news && h.phase === 'final') { cheer(); if (h.coop) {} else if (duel(h)) duelCheer(); else passCrown(rows()); }
    if (h.phase === 'results') { const got = new Set(words()); missedShow($('.missedbox'), Core.suggest(h.letters, h.size).filter(w => !got.has(w)).sort(byValue).slice(0, 5), h.letters, h.size); if (news && h.coop) h.seats.forEach((p, i) => setTimeout(() => { if (app.querySelector('.coparts')) { Sound.play('join', h.cats[p]); mood($(`.seat[data-pid="${p}"] .cat`), 'love', 1400); } }, 900 + i * 450)); if (news) h.awards?.forEach((a, i) => setTimeout(() => { if (app.querySelector('.awards')) { Sound.play('join', h.cats[a.pid]); mood($(`.seat[data-pid="${a.pid}"] .cat`), 'love', 1600); } }, 900 + i * 900)); }
    if (news && h.phase === 'count' && h.special) { Sound.play('fanfare'); Fx.confetti(50); app.querySelectorAll('.seat .cat').forEach(c => mood(c, 'love', 2500)); }
  }
  const tick = $('#tick');
  if (tick) {
    const count = h.phase === 'count', t = count ? String(Math.min(3, left) || T('Go')) : clockText(left);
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

/* ---------- The parties open in the house ---------- */
// The front page and the page to join one ask the home server every few seconds, only while they are in view.
let openList = [], openTimer = null;
function openPaint() {
  const box = $('#open'); if (!box) return;
  const html = !openList.length ? '' : `<h2>${T(openList.length > 1 ? 'Parties you can join' : 'A party is open!')}</h2>${openList.map(p => {
    const mine = p.players.some(x => x.pid === me.pid), full = p.players.length > 7 && !mine, names = p.players.map(x => esc(clean(String(x.name || '')) || T('Player')));
    const now = p.phase === 'lobby' ? T('In the lobby') : p.phase === 'final' ? T('Just finished') : p.coop ? T('Playing together') : p.rounds > 1 ? T('Round {0} of {1}', p.round | 0, p.rounds | 0) : T('Playing now');
    return `<button type="button" class="openparty" data-open="${p.code}" ${full ? 'disabled' : ''}><span class="who">${p.players.slice(0, 3).map(x => Art.head(num(x.cat, 0, Art.cats.length - 1, 0), 'happy')).join('') || `<svg viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg>`}</span><span class="info"><b>${names.length ? names.slice(0, 4).join(', ') + (names.length > 4 ? ` +${names.length - 4}` : '') : T('Party {0}', p.code.toUpperCase())}</b><small>${full ? T('The party is full') : now}</small></span><em>${full ? '' : T(mine ? 'Come back' : 'Join')}</em></button>`;
  }).join('')}`;
  if (box.innerHTML.length && box.dataset.was === html) return; box.dataset.was = html; box.innerHTML = html; box.hidden = !html;
  const back = $('[data-act=rejoin]'); if (back) back.hidden = openList.some(p => p.code === Local.get('left', null)?.code);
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
  const list = myChoice(), known = /^[a-z]{4}$/i.test(code), arrow = (d, name) => `<button type="button" class="btn line arrow" data-act="cat-next" data-d="${d}" aria-label="${name}">${Art.icon(d < 0 ? 'left' : 'right')}</button>`;
  app.innerHTML = `<form id="joinform" class="joining"><h1>${T('Who’s coming?')}</h1>${known ? `<div class="big roomcode" aria-label="${T('Party code')} ${esc(code)}">${[...code.toUpperCase()].map(c => `<span>${c}</span>`).join('')}</div><input type="hidden" id="joincode" value="${esc(code)}">` : `<div id="open" hidden></div><label class="field codefield">${T('Party code')}<input class="code" type="text" id="joincode" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="····" value="${esc(code)}"></label>`}
    <div class="chooser"><div class="side" aria-hidden="true"></div>${arrow(-1, T('Previous companion'))}<div class="onspool ${spoolOf(me.look)}"><div class="bigcat"></div><div class="spool"><label class="named"><span>${T('Your name')}</span><input type="text" id="joinname" maxlength="14" autocomplete="nickname" placeholder="${T('Your name')}" value="${esc(name)}"></label></div></div>${arrow(1, T('Next companion'))}<div class="side r" aria-hidden="true"></div></div>
    ${pickCat()}<p id="joinsay" role="alert"></p><button class="btn hot huge">${T('Hop in!')}</button></form>`;
  showMe();
  if (!known && !openList.length) $('#joincode').focus(); else if (!name) $('#joinname').focus(); // otherwise the keyboard would hide the list and the companion
  openPaint(); openLook();
}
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
  return { v: String(h.v || ''), deal: num(h.deal, 0, 1e6, 0), coop: h.coop === true, level: num(h.level, 1, 999, 1), lives: num(h.lives, 0, 3, 0), goal: num(h.goal, 0, 1e5, 0), have: num(h.have, 0, 1e5, 0), share: shareOf(h), passed: h.passed === true, reached: { level: num(h.reached?.level, 0, 999, 0), record: h.reached?.record === true }, crowns: Array.isArray(h.crowns) ? h.crowns : [], best: Array.isArray(h.best) ? h.best.map(x => x ? 1 : 0) : [], strike: h.strike === true, teams: h.teams === true, duel: h.duel === true, sides: Array.isArray(h.sides) ? h.sides.map(x => x ? 1 : 0) : [], special: Object.hasOwn(specials, h.special) ? h.special : '', gold: num(h.gold, -1, size * size - 1, -1), big: h.big === true, lang: langOf(h), phase: String(h.phase), round: num(h.round, 0, 99, 0), rounds: num(h.rounds, 1, 99, 3), secs: num(h.secs, 10, 600, 90), size, letters: ok ? letters : [], rem: num(h.rem, -6e4, 6e5, 0), hits: (Array.isArray(h.hits) ? h.hits : []).filter(x => Array.isArray(x) && Fight.tricks.includes(x[3])).slice(0, 12), t0: num(h.t0, 0, 9e15, 0), seats: h.seats.slice(0, 8), cats: Array.isArray(h.cats) ? h.cats : [], res: Array.isArray(h.res) ? h.res : [], dup: String(h.dup || '').split(',').filter(Boolean) };
}
function phoneRoom() {
  const g = hostState();
  clearTimeout(party.alone);
  if (!g && ['results', 'tally', 'reveal', 'final'].includes(party.g?.phase)) { // the TV left: keep the scores on this phone, but do not wait for ever for a count
    const mine = party; if (['tally', 'reveal'].includes(party.g.phase)) mine.alone = setTimeout(() => { if (party === mine && !hostState()) { mine.g = null; phoneView(); } }, 15000);
    return;
  }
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
    const endAt = Date.now() + g.rem;
    if (!round) {
      const l = Local.get('live', null);
      startRound({ kind: 'party', lang: g.lang, letters: g.letters, size: g.size, secs: g.secs, tag, special: g.special, gold: g.gold, ...(g.coop ? { co: true } : {}), ...(same(l) ? { letters: l.letters, words: l.words, gold: l.gold ?? -1, ...Object.fromEntries(['run', 'owed', 'offer', 'before', 'pw', 'au', 'golden', 'shield', 'times', 'extra', 'hitAt'].filter(k => l[k] !== undefined).map(k => [k, l[k]])) } : {}), endAt: endAt + (same(l) && l.extra || 0) });
      return publishMine(false);
    }
    // The host sends the time left, never a clock time, because phones' clocks differ. The earliest estimate has the least delay.
    if (!round.over) round.endAt = Math.min(round.endAt, endAt + (round.extra || 0));
    if (!round.over && round.special === 'fight') g.hits.forEach(x => { if (x[1] === me.pid && x[0] > (round.hitAt || 0)) trickOn(x); });
    if (g.coop && $('#aim')) { $('#aim').classList.toggle('done', g.have >= g.goal); const t = `<b>${T('Together')}</b><i style="--p:${Math.min(1, g.have / Math.max(1, g.goal)).toFixed(3)}"></i><span>${g.have}/${g.goal}</span>`; if ($('#aim').dataset.t !== t) { $('#aim').dataset.t = t; $('#aim').innerHTML = t; } }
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
const lookOf = x => Array.isArray(x) ? x.slice(0, 5).map(v => Math.round(num(v, 0, 99, 0))) : [];
const spoolOf = look => look?.[3] ? 'sp' + look[3] : ''; // the player's own spool, in the count and on the podium
const myCat = () => { const i = party?.g?.seats.indexOf(me.pid) ?? -1; return i < 0 ? me.cat : Math.round(num(party.g.cats[i], 0, Art.cats.length - 1, me.cat)); };
function phoneView() {
  const g = party.g;
  if (view === 'over' && Date.now() < lateUntil - 20) return; // the "Too late!" tag is still up
  if (party.h && g && ['lobby', 'results', 'tally', 'reveal', 'final'].includes(g.phase)) return hostPaint();
  const key = JSON.stringify(g ? [g.phase, g.round, g.seats.length, myCat(), lang, g.seats.includes(me.pid), g.res, g.teams, g.sides, g.phase === 'count' && Math.min(g.special ? 4 : 9, Math.ceil(g.rem / 1000)), g.coop, g.lives] : 'none') + (party.go || '');
  if (view === 'phone' && party.seen === key) return;
  party.seen = key; view = 'phone'; if (!['lobby', 'results', 'final'].includes(g?.phase)) $('#brag').hidden = true; document.body.classList.remove('hurry');
  scene(...({ results: ['party', 'none'], tally: ['night', 'none'], reveal: ['night', 'none'], final: ['party', 'none'], count: ['night', 'none'], play: ['night', 'none'], collect: ['night', 'none'] }[g?.phase] || ['day', 'none']));
  if (!g) return seek(party.code);
  if (!g.seats.includes(me.pid)) return wait(g.seats.length >= 8 ? T('This party is full. Eight people can play.') : T('Joining…'));
  const asked = party.go === `${g.phase}:${g.round}:${g.t0}`;
  const go = t => `<button class="btn hot" data-act="go" ${asked ? 'disabled' : ''}>${t}</button>`;
  const mine = g.res.find(r => r[0] === me.pid) || [0, 0, 0], totals = g.res.map(r => num(r[2], 0, 1e5, 0)), my = num(mine[2], 0, 1e5, 0), rank = Core.place(totals, my);
  const bar = `<p class="reactname">${T('React on the TV')}</p><div class="react" role="group" aria-label="${T('React on the big screen')}">${myRx().map(m => `<button data-rx="${m}" aria-label="${T(Emote.all[m].name)}">${Emote.icon(m, myCat(), me.look)}</button>`).join('')}</div>`, crowns = num(g.crowns[g.seats.indexOf(me.pid)], 0, 999, 0), wore = num(mine[4], 0, 999, 0), mine1 = m => `<div class="bigcat">${Art.cat(myCat(), m, crowns || (g.phase === 'final' ? m === 'love' && !g.coop ? 1 : wore : 0), me.look)}</div>`;
  // The buttons tell how many words there were, so they wait for the count, as on the TV. The end of the party shows them all.
  const counted = g.coop || (g.rounds > 1 && g.seats.length > 1), earnedNow = g.phase === 'final' ? Store.all().filter(r => r.id?.startsWith(`p-${party.code}-${g.t0}-`)).reduce((s, r) => s + Shop.of(r, me.pid), 0) : 0;
  const side = g.sides[g.seats.indexOf(me.pid)] ? 1 : 0, flag = g.teams ? `<div class="myteam" style="--c:${teams[side].color}"><b>${T(teams[side].name)}</b>${g.phase === 'lobby' ? `<button class="btn line" data-act="team">${T('Change team')}</button>` : ''}</div>` : '';
  const aside = (act, icon, name, go) => `<button class="aside" data-${go ? 'go' : 'act'}="${act}"><i>${icon}</i>${name}</button>`, tray = `<div class="tray">${bar}</div>`;
  if (g.phase === 'lobby') app.innerHTML = `<div class="waitroom"><h1>${T('You’re in, {0}', esc(me.name || T('Player')))}</h1><p>${T('{0} around the table', plural(g.seats.length, 'player'))}${g.lang !== lang ? '. ' + T(g.lang === 'fr' ? 'This party plays in French.' : 'This party plays in English.') : ''}</p><div class="perchspot">${aside('closet', Art.icon('hat'), T('Dress up'))}<div class="onrug">${mine1('happy')}</div>${g.big ? aside('brag', Art.icon('star'), T('Show off')) : '<span class="aside"></span>'}</div>${flag}${go(T('Everyone’s here, start'))}${g.big ? tray : ''}<button class="btn line leave" data-act="leave">${T('Leave')}</button></div>`;
  else if (g.phase === 'count' && g.coop && g.rem > 3200) app.innerHTML = `<div class="stack center announce"><h2>${roundLine(g)}</h2><h1 class="slam ${g.special ? 'sp-' + g.special : 'sp-coop'}">${T('{0} together', plural(g.goal, 'point'))}</h1><p>${g.special ? T(specials[g.special].long) : T('Each word counts once, whoever finds it.')}</p>${Coop.balls(g.lives)}</div>`;
  else if (g.phase === 'count' && g.special && g.rem > 3200) app.innerHTML = `<div class="stack center announce"><h2>${roundLine(g)}</h2><h1 class="slam sp-${g.special}">${T(specials[g.special].name)}</h1><p>${T(specials[g.special].long)}</p></div>`;
  else if (g.phase === 'count') { const n = Math.min(3, Math.ceil(g.rem / 1000)) || T('Go'); app.innerHTML = `<div class="stack center"><h2>${roundLine(g)}</h2><div class="countball"><svg viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg><div class="big count">${n}</div></div></div>`; Fx.anim($('.countball'), [{ transform: 'scale(.5) rotate(-25deg)' }, { transform: 'none' }], { duration: 480 }); navigator.vibrate?.(15); }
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
    const won = g.coop ? false : rank === 1 && my > 0, n = num(mine[3], 0, 1e4, 0), brag = g.big, fig = (v, name, cls = '') => `<div class="${cls}"><b>${v}</b>${name}</div>`, unit = (v, k) => plural(v, k).replace(/^\S+\s/, '');
    const title = g.coop ? g.reached.level ? T('{0} done together!', plural(g.reached.level, 'level')) : T('Next time you’ll make it!') : g.duel ? (won ? (new Set(totals).size === 1 ? T('The two teams tie') : T('Your team wins!')) : T('The other team wins')) : won ? (totals.filter(t => t === my).length > 1 ? T('A tie for first') : T('You win')) : T('You came {0}', lang === 'fr' ? rank === 1 ? '1er' : rank + 'e' : rank + (['th', 'st', 'nd', 'rd'][rank] || 'th'));
    const under = g.coop ? g.reached.record ? T('A new record for the house!') : '' : won ? crownText(crowns || 1) : wore ? T('Your crown has a new owner. Win it back!') : '';
    app.innerHTML = `<div class="waitroom endpage"><h1 class="slam">${title}</h1>${under ? `<p>${under}</p>` : ''}${flag}
      <div class="perchspot">${aside('stats', Art.icon('bars'), T('My stats'), true)}<div class="onspool ${won ? 'crowning' : wore && !g.coop ? 'uncrowned' : ''} ${spoolOf(me.look)}" style="--c:${g.coop || rank > 3 || !my ? '#63c5b5' : ['', '#ffc02e', '#b9c4ea', '#f0915a'][rank]};--k:${Math.min(2, rank - 1)}">${mine1(won || g.coop ? 'love' : 'happy')}<div class="spool">${g.coop ? '' : `<span class="medal">${rank}</span>`}<div class="nums">${g.coop ? '' : figOf(my, 'point')}${figOf(n, 'word')}${earnedNow ? fig('+' + earnedNow, Art.button(), 'coin') : ''}</div></div></div>${brag ? aside('brag', Art.icon('star'), T('Show off')) : '<span></span>'}</div>
      ${go(T('Play again'))}${tray}</div>${party.last && !g.coop ? `<h2 class="lastround">${T('Your last round')}</h2><div class="two top">${boardAndWords(party.last.letters, party.last.size, party.last.w.map(w => w[0]), g.seats.length > 1 ? new Set(g.dup) : null, g.strike, false, party.last, othersOf(g))}</div>` : ''}`;
    if (won || g.coop) { Fx.confetti(90); if (won) navigator.vibrate?.([40, 60, 40, 60, 120]); }
  }
  else wait(g.phase === 'collect' || round?.over ? T('Time’s up. Look at the big screen.') : T('You’re in from the next round.'));
}

/* ---------- Showing off on the big screen ---------- */
function feats() {
  const now = party?.g && party.g.phase !== 'final' ? `p-${party.code}-${party.g.t0}-` : null, all = records().filter(r => r.kind !== 'table' && !r.players && !(now && r.id?.startsWith(now)));
  const days = all.filter(r => r.kind === 'daily').map(r => r.day);
  return Brag.pick({ records: all, crown: Core.winsInARow(tables(), me.name, me.pid), days: Core.streak(days, today()), stars: Quest.total(), wear: things().filter(x => x.got).length });
}
const bragButton = () => party?.g?.big ? `<button class="btn line bragbtn" data-act="brag">${T('Show off on the TV')}</button>` : '';
function openBrag() { const f = feats(); $('#brag').innerHTML = `<div class="bar"><h2 class="grow">${T('Show off on the TV')}</h2><button class="btn line" data-act="bragdone">${T('Done')}</button></div>${f.length ? `<div class="feats">${Brag.list(f)}</div>` : `<p>${T('Finish a round first, then you’ll have something to show off.')}</p>`}`; $('#brag').hidden = false; }
let bragAt = 0;
function showOff(kind) {
  const f = feats().find(x => x[0] === kind); if (!f || !party || Date.now() - bragAt < 3000) return;
  bragAt = Date.now(); party.bg1 = [Date.now() % 1e8, ...f]; publishMine(); $('#brag').hidden = true; navigator.vibrate?.([20, 40, 20]); Sound.play('love', me.cat);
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
// The thread is for the boards on this device; the TV keeps its own.
const dyed = () => { if (!Net.tv) Art.dye(me.look?.[4] || 0); };
function setLook(look) { me.look = look; Local.set('me', me); dyed(); }
// The wardrobe also holds what was bought. The shop's things are not counted with those that are won by playing.
const closetThings = () => [...things(), ...Shop.items.filter(x => x.slot !== undefined && owned(x.id)).map(x => ({ ...x, tier: 0, got: true, need: 1, how: 'From the shop' }))];
const iconOf = x => x.rx ? Emote.icon(x.rx, me.cat, me.look) : x.slot === 3 ? Art.spoolIcon(x.n, Art.at(me.cat).scarf) : x.slot === 4 ? Art.threadIcon(x.n) : Art.wearIcon(x.id);
const closetButton = () => { if (Net.tv) return ''; const all = things(); return `<button class="btn line closetbtn" data-act="closet">${T('Dress up {0}', T(Art.at(party?.g ? myCat() : me.cat).name))} <small>${all.filter(x => x.got).length}/${all.length}</small></button>`; };
// The wardrobe has a tab for each kind of thing. Spools and threads share one.
let rack = 0;
const racks = () => [['Hats', [0], () => Art.wearIcon('h1')], ['Glasses', [1], () => Art.wearIcon('g2')], ['Neck', [2], () => Art.wearIcon('n3')], ['Spools', [3, 4], () => Art.spoolIcon(1, Art.at(me.cat).scarf)], ['Reactions', null, () => Art.head(party?.g ? myCat() : me.cat, 'happy')]];
function drawCloset(m = 'idle') {
  const all = closetThings(), cat = party?.g ? myCat() : me.cat, tiers = ['', 'Rare', 'Legendary'], tabs = racks().map((r, i) => [...r, i]).filter(r => !r[1] || all.some(x => r[1].includes(x.slot)));
  if (!tabs.some(r => r[3] === rack)) rack = 0;
  const thing = (x, slot) => `<button class="tier${x.tier} ${x.got ? 'won' : ''}" data-wear="${x.id}" ${x.got ? `aria-pressed="${me.look?.[slot] === x.n}"` : 'disabled'} aria-label="${x.got ? T(x.name) : T('A surprise')}. ${T(x.how)}${!x.got && x.need > 1 ? `, ${x.now}/${x.need}` : ''}"><span class="onshelf">${iconOf(x)}${x.got ? '' : Art.lock(x.tier)}</span>${x.got ? `<b>${T(x.name)}</b>` : ''}${x.tier ? `<em>${T(tiers[x.tier])}</em>` : ''}<small>${T(x.how)}</small>${x.got || x.need < 2 ? '' : `<i style="--p:${(x.now / x.need).toFixed(2)}"></i><small>${x.now}/${x.need}</small>`}</button>`;
  $('#closet').innerHTML = `<div class="bar"><h2 class="grow">${T('Wardrobe')}</h2><button class="btn line" data-act="closetdone">${T('Done')}</button></div><div class="mirror">${Art.cat(cat, m, 0, me.look)}</div>
    <div class="drawer"><div class="racktabs" role="group" aria-label="${T('Wardrobe')}">${tabs.map(([name, , pic, i]) => `<button data-rack="${i}" aria-pressed="${i === rack}">${pic()}<span>${T(name)}</span></button>`).join('')}</div>
    <div class="racks">${rack === 0 && party?.g?.crowns?.[party.g.seats.indexOf(me.pid)] > 0 ? `<p class="soft">${T('Your crown takes the place of the hat for now.')}</p>` : ''}${rack === 4 ? rxRack() : racks()[rack][1].map(slot => all.some(x => x.slot === slot) ? `${slot === 4 ? `<h3>${T('Thread')}</h3>` : ''}<div class="wearables">${all.filter(x => x.slot === slot).map(x => thing(x, slot)).join('')}</div>` : '').join('')}</div></div>`;
}
// Which reactions the phone shows: touch one of the five places, then the reaction that goes there.
let rxSlot = 0;
function rxRack() {
  const five = myRx(), all = [...Emote.free, ...Shop.items.filter(x => x.rx && owned(x.id)).map(x => x.rx)], cat = party?.g ? myCat() : me.cat;
  return `<p class="soft rxhint">${T(all.length > 5 ? 'Your five for the TV. Touch a place, then the reaction you want there.' : 'Your five for the TV. The shop has more.')}</p><div class="myfive">${five.map((id, i) => `<button data-rxslot="${i}" aria-pressed="${i === rxSlot}" aria-label="${T('Spot {0}', i + 1)}: ${T(Emote.all[id].name)}">${Emote.icon(id, cat, me.look)}</button>`).join('')}</div>
    <div class="allrx">${all.map(id => `<button data-rxpick="${id}">${Emote.icon(id, cat, me.look)}<b>${T(Emote.all[id].name)}</b><span class="rxslot">${five.includes(id) ? T('Spot {0}', five.indexOf(id) + 1) : '&nbsp;'}</span></button>`).join('')}</div>`;
}
function closetAgain() { const at = $('.racks').scrollTop; drawCloset(); $('.racks').scrollTop = at; }
function rxPut(id) {
  const five = myRx(), from = five.indexOf(id); if (from >= 0) five[from] = five[rxSlot]; five[rxSlot] = id; me.rx = five; Local.set('me', me); rxSlot = (rxSlot + 1) % 5; closetAgain();
  const [x, y] = Fx.mid($('.mirror')); Emote.fly(id, x, y + 40, party?.g ? myCat() : me.cat, me.look, true); Sound.play(Emote.all[id].sound || id, me.cat);
}
function openCloset() { $('#earned').hidden = true; drawCloset(); $('#closet').hidden = false; document.body.classList.add('dressing'); paintTabs(); }
const shutCloset = () => { $('#closet').hidden = true; document.body.classList.remove('dressing'); };
function closeCloset() { shutCloset(); paintTabs(); if (view === 'home') home(); else if (view === 'phone') { party.seen = ''; phoneView(); } }
function putOn(id) {
  const x = closetThings().find(x => x.id === id); if (!x?.got) return;
  const look = wearing(me.look?.[x.slot] === x.n ? { ...x, n: 0 } : x); setLook(look); const at = $('.racks').scrollTop; drawCloset(look[x.slot] ? 'love' : 'idle'); $('.racks').scrollTop = at;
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
  const strip = view === 'quest-end' && $('#newwear'); // after a journey board there is a place for it in the page, under the buttons
  if (strip) { strip.innerHTML = `<button class="panel newwear" data-act="closet">${fresh.slice(0, 3).map(x => Art.wearIcon(x.id)).join('')}<span>${T('{0} new accessories', fresh.length)}</span></button>`; Sound.play('love', me.cat); return; }
  box.innerHTML = `${fresh.slice(0, 3).map(x => `<span class="unlock">${Art.wearIcon(x.id)}${Art.lock(x.tier)}</span>`).join('')}<span class="what"><b>${fresh.length > 1 ? T('{0} new accessories!', fresh.length) : T('New: {0}!', T(fresh[0].name))}</b>${T('Touch to dress up')}</span>`;
  box.hidden = false; Sound.play('tap', me.cat); clearTimeout(box.timer);
  setTimeout(() => { if (box.hidden) return; Sound.play('love', me.cat); box.querySelectorAll('.unlock').forEach(u => { const r = u.getBoundingClientRect(); Fx.burst(r.left + r.width / 2, r.top + r.height / 2, 12, ['#ffdf5e', '#fff6c4', '#ff8fc0'], ['star', 'pom'], .7); }); }, Fx.still.matches ? 0 : 900); box.timer = setTimeout(() => { box.hidden = true; }, 8000);
}

// The great moment: a padlock fills the screen, opens, and the companion wears what it hid.
let prizes = [];
const wearing = x => [0, 1, 2, 3, 4].map(i => i === x.slot ? x.n : me.look?.[i] || 0);
function showPrizes(list) { prizes = list; $('#closet').hidden || shutCloset(); prizeNow(); }
function prizeNow() {
  const x = prizes[0], tier = x?.price ? x.price < 6000 ? 1 : 2 : x?.tier, box = $('#prize'); if (!x) { box.hidden = true; box.innerHTML = ''; document.body.classList.remove('prizing'); return; }
  box.innerHTML = `<div class="rays" aria-hidden="true"></div><p class="kick">${T(x.price ? 'Bought!' : 'A surprise!')}</p><div class="hidden-thing"><div class="shown">${tryOn(x)}</div>${x.price ? `<span class="lock">${Art.button()}</span>` : Art.lock(x.tier)}</div>
    <div class="told"><h2>${T(x.name)}</h2>${x.tier ? `<em class="tag${x.tier}">${T(['', 'Rare', 'Legendary'][x.tier])}</em>` : ''}<p>✓ ${T(x.price ? 'From the shop' : x.how)}</p><div class="row"><button class="btn" data-act="prizeon">${T(!x.price ? 'Wear it' : x.slot < 3 ? 'Wear it now' : 'Use it now')}</button><button class="btn line" data-act="prizenext">${T(prizes.length > 1 ? 'Next one' : 'Later')}</button></div></div>`;
  box.className = 'tier' + tier; box.hidden = false; document.body.classList.add('prizing'); Sound.play(x.price ? 'buy' : 'unlock'); navigator.vibrate?.([30, 250, 30, 250, 30]); clearTimeout(box.timer);
  box.timer = setTimeout(() => {
    if (box.hidden || prizes[0] !== x) return; box.classList.add('open'); const [a, b] = Fx.mid($('.hidden-thing', box)); navigator.vibrate?.(80);
    Fx.burst(a, b, 30, ['#ffdf5e', '#fff6c4', '#ff8fc0', '#7ff0e2'], ['star', 'pom'], 1.2); if (tier) { Fx.cannon(-1, 20 * tier); Fx.cannon(1, 20 * tier); } setTimeout(() => { if (prizes[0] === x) { Sound.play('love', me.cat); $('[data-act=prizeon]', box)?.focus({ preventScroll: true }); } }, 700);
  }, Fx.still.matches ? 0 : 1350);
}
function nextPrize(wear) { const x = prizes.shift(); if (wear && x) { if (x.price) use(x, true); else { setLook(wearing(x)); Store.sync?.(); } if (view === 'home' && !prizes.length) home(); } prizeNow(); if (x?.price && view === 'shop') { shop(true); toItem(x.id); } }

/* ---------- The shop ----------
   Every word earns wool buttons (see shop.js), whatever the game, and they buy companions, accessories, spools and threads. */
const owned = id => Object.hasOwn(Store.balance().bought, id), much = n => n.toLocaleString(locale());
// The five reactions on this phone.
const myRx = () => Emote.five(me.rx, id => Shop.items.some(x => x.rx === id && owned(x.id)));
const inUse = x => x.rx ? myRx().includes(x.rx) : x.cat === undefined ? me.look?.[x.slot] === x.n : me.cat === x.cat;
const coins = n => n ? `<div class="coins">${Art.button()}<b>+${plural(n, 'button')}</b></div>` : '';
// What it looks like on this player's own companion.
const tryOn = x => x.rx ? Emote.pose(x.rx, me.cat, me.look) : x.cat !== undefined ? Art.cat(x.cat, 'love', 0, me.look) : x.slot === 3 ? `<div class="onspool">${Art.cat(me.cat, 'love', 0, me.look)}${Art.spoolIcon(x.n, Art.at(me.cat).scarf)}</div>` : x.slot === 4 ? Art.threadIcon(x.n) : Art.cat(me.cat, 'love', 0, wearing(x));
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
  const big = Shop.items.reduce((a, x) => x.price > a.price ? x : a);
  const card = x => {
    const mine = Object.hasOwn(b.bought, x.id), on = mine && inUse(x), can = !mine && x.price <= b.left, art = x.cat !== undefined ? Art.cat(x.cat, 'idle').replace('viewBox="0 0 120 140"', `viewBox="${Art.box(x.cat)}"`) : iconOf(x);
    const low = mine ? `<small>${T(x.rx ? on ? 'one of your five' : 'touch to use' : on ? x.cat !== undefined ? 'your companion' : ['worn now', 'worn now', 'worn now', 'under your companion', 'on your boards'][x.slot] : x.slot < 3 ? 'touch to wear' : 'touch to use')}</small>` : can ? '' : `<i style="--p:${(b.left / x.price).toFixed(3)}"></i><small>${T('{0} to go', much(x.price - b.left))}</small>`;
    return `<button data-item="${x.id}" class="${mine ? 'mine' : can ? 'can' : 'short'} ${x === big ? 'big' : ''}" ${mine ? `aria-pressed="${on}"` : can ? '' : 'disabled'}><span class="ware">${art}</span><span class="price">${mine ? `✓ ${T('Yours')}` : Art.button() + much(x.price)}</span>${x === big ? `<small class="kick">${T('The big one')}</small>` : ''}<b>${T(x.name)}</b><span class="low">${low}</span></button>`;
  };
  const rack = (title, list, cls = '') => `<h2>${T(title)}</h2><div class="wares ${cls}">${list.map(card).join('')}</div>`, slot = n => Shop.items.filter(x => x.slot === n);
  const html = `<div class="shop"><h1>${T('The shop')}</h1><div class="purse" role="img" aria-label="${plural(b.left, 'button').replace(/^\S+/, much(b.left))}">${Art.button()}<span>${much(b.left)}</span></div>
    <div class="awning" aria-hidden="true"></div>${card(big)}<div class="stock">${b.away ? `<p class="soft away">${T('The home server does not answer: this is what you had last time.')}</p>` : ''}${rack('Companions', Shop.items.filter(x => x.cat !== undefined && x !== big), 'three pets')}${rack('Accessories', Shop.items.filter(x => x.slot < 3), 'three')}${rack('Reactions', Shop.items.filter(x => x.rx), 'three')}${rack('Spools', slot(3), 'four')}${rack('Thread', slot(4), 'long')}
    <div class="earns panel">${Art.button()}<p><b>${T('Every word earns buttons.')}</b> ${T('The longer it is, the more it earns.')}</p><table><tr><th scope="row">${T('Letters')}</th>${Shop.table.map(([n], i) => `<td>${n}${i === Shop.table.length - 1 ? '+' : ''}</td>`).join('')}</tr><tr><th scope="row">${T('Buttons')}</th>${Shop.table.map(x => `<td>${x[1]}</td>`).join('')}</tr></table></div></div></div>`;
  if (keep === true && shop.html === html && $('.shop', app)) return;
  shop.html = html; app.innerHTML = html; if (had && $('#ask').hidden && $('#prize').hidden) toItem(had);
}
function pickItem(id) {
  const x = Shop.item(id); if (owned(id)) { use(x); shop(true); return toItem(id); }
  $('#ask').innerHTML = `<div class="panel stack center offer" data-id="${id}"><div class="try t${x.rx ? 'rx' : x.slot ?? 'c'}">${tryOn(x)}</div><h2 id="asked">${T(x.name)}</h2><p class="deal">${T('Buy it for {0}?', `<b>${Art.button()}${much(x.price)}</b>`)}</p><p class="oops" role="status" hidden></p><div class="row"><button class="btn hot" data-act="shop-buy" data-id="${id}">${T('Buy')}</button><button class="btn line" data-act="stay">${T('Not now')}</button></div></div>`;
  $('#ask').hidden = false; behind(true); $('#ask [data-act=shop-buy]').focus();
}
async function buyIt(b) {
  const id = b.dataset.id, x = Shop.item(id); b.disabled = true;
  const why = await Store.buy(id), box = $(`.offer[data-id="${id}"]`);
  if (!why) { closeAsk(); if (view === 'shop') { shop(true); showPrizes([x]); } return; }
  if (!box || $('#ask').hidden) return;
  $('.oops', box).textContent = T(why === 'away' ? 'The shop needs the home server. Try again on the home Wi-Fi.' : why === 'poor' ? 'You don’t have enough buttons yet.' : 'The shop has changed. Close the game and open it again.'); $('.oops', box).hidden = false; b.disabled = false; b.textContent = T('Try again'); b.focus();
}
// While something is offered, the page behind it can't be reached with the keyboard.
const behind = on => [app, $('#tabs'), $('header')].forEach(e => { e.inert = on; });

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
  app.innerHTML = `<div class="stack center"><div class="bigcat">${Art.cat(9, 'happy')}</div><p>${T('Gathering everyone’s results…')}</p></div>`;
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

/* ---------- Clicks and routes ---------- */
const routes = { home, shop, stats: () => stats(true) };
// While a round or a party runs there is no way out by accident: no page links, and leaving asks first.
const busyNow = () => !!round && !round.over || ['late', 'over'].includes(view) || !!party && (party.h?.phase || party.g?.phase) !== 'final';
let onYes = null;
function ask(yes) {
  onYes = yes; const [title, text] = party?.h ? [T('End the party?'), T('It ends for everyone.')] : party ? [T('Leave the party?'), T('The others carry on without you.')] : round?.day ? [T('Leave today’s puzzle?'), T('It is one try a day: this will count as your result.')] : [T('Leave this round?'), round?.words?.length > 1 ? T('Your {0} will be lost.', plural(round.words.length, 'word')) : T('Its words will be lost.')];
  $('#ask').innerHTML = `<div class="panel stack center leaving">${Net.tv ? '' : `<div class="bigask">${Art.cat(party && !party.h ? myCat() : me.cat, 'sad', 0, me.look)}</div>`}<h2 id="asked">${title}</h2><p>${text}</p><div class="row"><button class="btn hot" data-act="stay">${T('Keep playing')}</button><button class="btn line" data-act="quityes">${T('Leave')}</button></div></div>`;
  $('#ask').hidden = false; $('#ask [data-act=stay]').focus();
}
const closeAsk = () => { const id = $('#ask .offer')?.dataset.id; $('#ask').hidden = true; $('#ask').innerHTML = ''; onYes = null; if (id) { behind(false); toItem(id); } };
let tabsKey = '';
const stall = Art.icon('shop');
$('#sound').innerHTML = Art.icon('gear'); $('.brand').innerHTML = Art.icon('back');
function paintTabs() {
  document.body.classList.toggle('athome', view === 'home');
  const busy = busyNow(), on = !Net.tv && !busy && !party && !['lost', 'join', 'find'].includes(view) && !(view === 'finale' && !$('.finale.told')), worn = !$('#closet').hidden, key = [on, busy, view, worn, lang, Store.saves, shopDot].join(); if (key === tabsKey) return; tabsKey = key;
  document.body.classList.toggle('busy', busy); document.body.classList.toggle('tabbed', on); $('#tabs').hidden = !on; if (!on) return;
  const tab = (attr, icon, name, here) => `<button ${attr} ${here ? 'aria-current="page"' : ''}>${icon.startsWith('<') ? icon : Art.icon(icon)}<span>${name}</span></button>`;
  $('#tabs').innerHTML = tab('data-go="home"', 'play', T('Play'), !worn && !['stats', 'family', 'shop'].includes(view)) + tab('data-act="closet"', 'hat', T('Wardrobe'), worn) + tab(`data-go="shop" ${shopDot ? `class="dot" aria-label="${T('Shop')}, ${T('something you can buy')}"` : ''}`, stall, T('Shop'), !worn && view === 'shop') + (Store.saves ? tab('data-act="family"', 'house', T('House'), !worn && view === 'family') : '') + tab('data-go="stats"', 'bars', T('Stats'), !worn && view === 'stats');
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
  'solo-go': soloGo, 'to-board': () => $('.boardsum').scrollIntoView({ behavior: 'smooth', block: 'start' }), 'cat-next': b => nextMe(+b.dataset.d),
  spend: () => { $('#earned').hidden = true; $('#tabs [data-go=shop]')?.click(); },
  'daily-go': () => { Core.use(lang); startRound({ kind: 'daily', day: today(), letters: Core.board(4, Core.random('tangle-' + today() + (lang === 'fr' ? '-fr' : ''))), size: 4, secs: 180 }); },
  whose: b => { closeMeaning(); app.querySelector('.wholist').innerHTML = listOf(b.dataset.v); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  brag: () => openBrag(), mywords: () => $('.lastround')?.scrollIntoView({ behavior: Fx.still.matches ? 'auto' : 'smooth', block: 'start' }), bragdone: () => { $('#brag').hidden = true; }, 'co-stop': () => { if (party?.h?.coop) { party.h.lives = 0; if (party.h.passed) party.h.level++; hostNext(); } },
  journey: () => journey(), 'quest-go': b => questGo(b.dataset.id), 'use-place': b => { setPlace(b.dataset.id === place ? '' : b.dataset.id); journey(world); },
  meaningdone: () => closeMeaning(), wordbefore: () => nextWord(-1), wordafter: () => nextWord(1),
  closet: () => openCloset(), closetdone: () => closeCloset(), prizeon: () => nextPrize(true), prizenext: () => nextPrize(), 'shop-buy': b => { buyIt(b); },
  install: () => Install.go(), find: () => findMe(),
  'app-look': () => Remote.look(), 'app-update': () => Remote.update(), direct: () => Remote.direct(),
  skip: () => show?.skip(),
  finish: () => endRound(false), power: b => usePower(b.dataset.power),
  rotate: () => {
    const n = round.size, turn = i => (i % n) * n + (n - 1 - Math.floor(i / n)); // where cell i lands
    round.letters = Core.rotate(round.letters, n); if (round.gold >= 0) round.gold = turn(round.gold);
    round.words.forEach(w => { w[2] = w[2].map(turn); }); if (round.mal) round.mal.cells = round.mal.cells.map(turn); if (round.tip) round.tip.cell = turn(round.tip.cell);
    round.sel = []; Local.set('live', live()); const left = turning(); drawRound(); spin(-90 - left);
  },
  host: () => host(), resume: () => host(Local.get('host', null)), join: () => joinForm(), recode: () => { Local.del('joined'); joinForm(); },
  next: () => hostNext(), tune: () => { party.tune = !party.tune; party.more = false; hostPaint(); }, more: () => { party.more = !party.more; hostPaint(); },
  leave: () => { const out = () => { const was = party?.h; if (!was && party?.g && party.g.phase !== 'final') Local.set('left', { code: party.code, at: Date.now() }); go('home', true); if (was) { Local.del('host'); home(); } }; if (!Net.tv && busyNow()) ask(out); else out(); },
  quit: () => { closeMixer(); if (party) acts.leave(); else go('home'); }, stay: () => closeAsk(), quityes: () => { const f = onYes; closeAsk(); f?.(); }, rejoin: () => { const l = Local.get('left', null); Local.del('left'); if (l && me.name) join(l.code); else joinForm(l?.code || ''); },
  go: () => { party.go = `${party.g.phase}:${party.g.round}:${party.g.t0}`; publishMine(); phoneView(); },
  team: () => { const g = party.g; party.tm = g.sides[g.seats.indexOf(me.pid)] ? 0 : 1; publishMine(); },
  full: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}),
  lang: () => setLang(lang === 'fr' ? 'en' : 'fr'),
  sound: () => $('#mixer').hidden ? openMixer() : closeMixer(),
  mixed: () => closeMixer(),
  quieter: b => setVolume(b.dataset.kind, Sound.volume[b.dataset.kind] - 1), louder: b => setVolume(b.dataset.kind, Sound.volume[b.dataset.kind] + 1),
  music: () => { Sound.setMusic(!Sound.musicOn); paintSound(); }, amb: () => { Sound.setAmb(!Sound.ambOn); paintSound(); },
  sfx: () => { Sound.setSfx(!Sound.sfxOn); paintSound(); Sound.play('word', 1); },
  copy: async e => {
    const r = shown, text = T('Tangle, {0}: {1}, {2}, {3} of {4} everyday words', dateOf(r.t), plural(r.score, 'point'), plural(r.w.length, 'word'), r.common[0], r.common[1]);
    try { await navigator.clipboard.writeText(text); e.textContent = T('Copied'); } catch { e.textContent = T('Copy blocked here'); }
  },
};
function choose(key, v) {
  if (key === 'lang') return setLang(v);
  if (party?.h) {
    if (key === 'playing') { party.playing = v === 'true'; if (party.playing) publishMine(); else party.room.set({ p: null }); }
    else { party.h[key] = ['strike', 'extra', 'teams', 'fight'].includes(key) ? v === 'true' : +v; if (key === 'teams') party.h.coop = v === 'coop'; const { rounds, secs, size, strike, extra, teams, coop, fight } = party.h; Local.set('partyOpts', { rounds, secs, size, strike, extra, teams, coop, fight }); }
    sendHost(); return hostRoom();
  }
  opts[key] = +v; Local.set('opts', opts);
  app.querySelectorAll(`[data-seg=${key}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
}
addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { const c = e.target.closest('.home .cat, .bigcat .cat, .buddy .cat'); if (c) { const m = ['love', 'laugh', 'shock'][Math.floor(Math.random() * 3)]; mood(c, m); Sound.play(m, me.cat); } return; }
  if (!b.dataset.rx && b.dataset.kind !== 'sfx') Sound.play('tap');
  if (b.dataset.open) { Local.del('left'); return me.name ? join(b.dataset.open) : joinForm(b.dataset.open); }
  if (b.dataset.cat) { mood($('.cat', b), 'happy'); return chooseMe(+b.dataset.cat); }
  if (b.dataset.rx) {
    const now = Date.now(); if (!party || now - (party.rxAt || 0) < 350) return;
    party.rxAt = now; party.sent1 = [b.dataset.rx, (party.sent1?.[1] || 0) + 1]; publishMine();
    const r = Emote.all[b.dataset.rx]; Fx.shake($('.cat', b), 4); mood($('.bigcat .cat'), r.mood, 2000); navigator.vibrate?.(12);
    const [x, y] = Fx.mid(b); return Emote.fly(b.dataset.rx, x, y - 20, myCat(), me.look, true);
  }
  if (b.dataset.go) return go(b.dataset.go);
  if (b.dataset.kitty) return becomeMe(b);
  if (b.dataset.feat) return showOff(b.dataset.feat);
  if (b.dataset.world) return journey(+b.dataset.world);
  if (b.dataset.knot) return journey(world, b.dataset.knot);
  if (b.dataset.place !== undefined) return setPlace(b.dataset.place);
  if (b.dataset.light) return setLight(b.dataset.light);
  if (b.dataset.rack) { rack = +b.dataset.rack; Sound.play('tap', me.cat); drawCloset(); return $(`[data-rack="${rack}"]`).focus({ preventScroll: true }); }
  if (b.dataset.rxslot) { rxSlot = +b.dataset.rxslot; return closetAgain(); }
  if (b.dataset.rxpick) return rxPut(b.dataset.rxpick);
  if (b.dataset.wear) return putOn(b.dataset.wear);
  if (b.dataset.item) return pickItem(b.dataset.item);
  if (b.dataset.act) { acts[b.dataset.act](b); return nav(); }
  if (b.closest('[data-seg]')) return choose(b.closest('[data-seg]').dataset.seg, b.dataset.v);
  if (b.dataset.mean) return openMeaning(b);
  if (b.dataset.word) {
    openMeaning(b);
    const box = $('[data-reveal]'), { letters, size } = JSON.parse(box.dataset.reveal);
    app.querySelectorAll('[data-word]').forEach(x => x.setAttribute('aria-pressed', x === b));
    trace($('.board', box), Core.pathFor(letters, size, b.dataset.word) || [], size);
    if (box.getBoundingClientRect().bottom < innerHeight * .3) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ask').hidden) return closeAsk(); if (e.key === 'Escape' && !$('#meaning').hidden) closeMeaning(); });
addEventListener('change', e => {
  if (e.target.id !== 'hostname') return;
  me.name = clean(e.target.value); Local.set('me', me); publishMine();
});
addEventListener('submit', e => {
  e.preventDefault();
  const code = $('#joincode').value.trim().toLowerCase(), name = clean($('#joinname').value);
  if (!/^[a-z]{4}$/.test(code)) { $('#joinsay').textContent = T('The code is the four letters on the big screen.'); return; }
  if (!name) { $('#joinsay').textContent = T('Enter a name for the scoreboard.'); return; }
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
addEventListener('pointerdown', e => { if (!$('#mixer').hidden && !e.target.closest('#mixer, #sound')) { $('#mixer').hidden = true; $('#sound').setAttribute('aria-expanded', false); } });
 addEventListener('scroll', () => { tip.hidden = true; });
addEventListener('hashchange', route);
function route() {
  const m = location.hash.match(/^#join-([a-z]{4})$/i);
  if (m && party?.code !== m[1].toLowerCase()) { joinForm(m[1].toLowerCase()); return true; }
  if (location.hash === '#stats') { go('stats'); return true; }
  // The TV app opened the page again, from the other place, to start a party there.
  if (Net.tv && /^#(host|resume)$/.test(location.hash)) { const again = location.hash === '#resume' ? Local.get('host', null) : undefined; history.replaceState(null, '', location.pathname + location.search); host(again, true); return true; }
  return false;
}
setInterval(() => { paintTabs(); Back.sync(); if (party?.h && party.room) hostTick(); tickRound(); if (party?.h && party.playing && party.room) phoneRoom(); }, 200);

/* ---------- Start ---------- */
async function start() {
  // Browsers allow sound only after a touch or a key.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, Sound.unlock, { capture: true });
  scene('day', 'lobby');
  paintSound();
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
  if (busy || ready === false) { box.hidden = true; return; }
  if (!box.hidden && box.dataset.ready === String(!!ready)) return;
  box.dataset.ready = String(!!ready); box.innerHTML = `${Art.icon('star')}<span><b>${ready ? T('A new version is ready') : T('Tangle is up to date')}</b>${ready ? T(Net.tv ? 'It installs when this party ends.' : 'Touch to install it') : T('You have the newest version.')}</span>`;
  box.disabled = !ready || Net.tv; box.hidden = false; clearTimeout(box.timer); if (!ready) box.timer = setTimeout(() => { box.hidden = true; }, 6000);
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
// The companions take turns to wag their tail, nod and blink (see style.css).
document.body.classList.add('easy');
setInterval(() => { if (document.hidden || document.body.matches('.counting,.dozing') || (!Net.tv && (view === 'round' || Math.random() < .6))) return; // on a phone, not while someone looks for words: a found word makes the companion move anyway
  const list = [...app.querySelectorAll('.cat:not(.awake)')], c = list[Math.floor(Math.random() * list.length)]; if (c) { c.classList.add('awake'); setTimeout(() => c.classList.remove('awake'), 4500); } }, 2400);
// On a TV: how long each picture took for ten seconds, in the home server's own log, since a computer can't tell how smooth a TV is.
function gauge(what) {
  if (!Net.tv || gauge.on) return; gauge.on = true; const all = []; let was = 0;
  const step = t => { if (was) all.push(t - was); was = t; if (all.length < 1200 && t - gauge.t0 < 11000) return requestAnimationFrame(step); gauge.on = false; if (all.length < 9) return; all.sort((a, b) => a - b);
    const mean = all.reduce((a, b) => a + b, 0) / all.length; gauge[what] = Math.round(1000 / mean); if (what === 'play') document.body.classList.toggle('calm', mean > 45);
    if (Store.saves) fetch(`health?fps=${what}_${gauge[what]}_slow-${Math.round(all[Math.floor(all.length * .95)])}_${innerWidth}x${innerHeight}x${devicePixelRatio}`).catch(() => {}); };
  requestAnimationFrame(t => { gauge.t0 = t; step(t); });
}
// Everything written on a spool is sewn again as soon as it changes.
new MutationObserver(() => app.querySelectorAll('.tower .block > :is(.sum,.sewn,.count-w):not(:has(> canvas))').forEach(el => el.textContent && Sew.on(el, getComputedStyle(el).getPropertyValue('--c'), true))).observe(app, { childList: true, subtree: true });
// Watch the first seconds: if pictures are drawn slower than about 25 a second, stop the idle movements.
Art.ready.then(() => setTimeout(() => {
  let n = 0, t0 = 0;
  const step = t => { t0 ||= t; if (document.hidden) return; if (++n < 60 && t - t0 < 4000) return requestAnimationFrame(step); document.body.classList.toggle('calm', (t - t0) / n > 40); };
  requestAnimationFrame(step);
}, 1500));
}
