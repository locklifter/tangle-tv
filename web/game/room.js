// The place behind the game, its light and curtain, the settings of the sound, and the companions' moods.
/* ---------- The room, the music and the cats ---------- */
const bg = document.getElementById('room');
// The place behind the game: the living room, or one of those won on the journey. A new picture shows once it has loaded.
const known = p => Sprites.live[p] ? p : ''; // an unknown place is the living room
let place = known(Local.get('place', '')), placeNow = place, roomKey = '';
const again = () => bg.dispatchEvent(new Event('changed')); // a drawn screen is made again when its light or its place changes
const drawRoom = () => {
  const tall = innerHeight > innerWidth, key = tall + placeNow; if (roomKey === key) return;
  roomKey = key; const show = () => { if (roomKey === key) { bg.innerHTML = Art.room(tall, placeNow); document.body.dataset.place = placeNow; again(); } };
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
  document.body.dataset.scene = now; again(); Sound.place(placeNow, now !== 'day');
  app.querySelectorAll('image').forEach(i => { const h = i.getAttribute('href'); if (h.startsWith('tiles-')) i.setAttribute('href', h.replace(from, to)); else if (h.startsWith('tray')) i.setAttribute('href', h.replace(/[dn]\.webp/, to[0] + '.webp')); });
  document.querySelectorAll('#mixer [data-light]').forEach(b => b.setAttribute('aria-pressed', b.dataset.light === light));
}
setInterval(() => { if (light === 'auto' && document.body.dataset.scene !== lightOf(document.body.dataset.stage)) paintLight(); }, 60000);
// A wool curtain closes and opens between two big moments. Turning the pages of a menu needs no curtain.
const pages = ['', 'home', 'solo', 'daily', 'join', 'find', 'family', 'stats', 'shop', 'journey', 'lost'];
let sceneOf = '', drapes = null;
const needsCurtain = (name, to) => document.body.dataset.stage && document.body.dataset.stage !== name && to !== 'finale' && !document.body.dataset.lights && !(pages.includes(to) && pages.includes(sceneOf)) && !(Fx.still.matches || document.hidden || document.body.classList.contains('calm') || !app.firstElementChild);
// behind: what to do once the two halves have met. Nothing else is done while they move: making a screen takes a TV up to a second, during which nothing moves.
function curtain(name, behind) {
  drapes?.end(); const box = document.createElement('div'), slide = (from, to, ms, easing) => box.querySelectorAll('.half').forEach(el => el.animate([{ transform: from }, { transform: to }], { duration: ms, easing, fill: 'both' })), away = 'translateX(-104%)', none = 'none';
  box.id = 'drapes'; box.className = lightOf(name); box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i class="half"></i><i class="half r"></i>'; document.body.append(box); app.inert = true;
  let met; const mine = drapes = { shut: new Promise(ok => { met = ok; }), closing: true, until: null, end() { app.inert = false; mine.closing = false; met(); clearTimeout(mine.t); box.remove(); if (drapes === mine) drapes = null; } }, frames = (n, f) => requestAnimationFrame(() => n > 1 ? frames(n - 1, f) : f());
  let closed, opened, begun; const shut = async () => {
    const shutting = closed(), t0 = performance.now(); mine.closing = false; app.inert = false; met(); try { behind(); } catch (e) { mine.end(); throw e; } await mine.until; await new Promise(ok => { frames(3, ok); setTimeout(ok, 1500); }); if (drapes !== mine) return;
    const made = Math.round(performance.now() - t0); opened = smooth(); slide(none, away, 420, 'cubic-bezier(.5,0,.3,1)');
    mine.t = setTimeout(() => { mine.end(); if (Store.saves) fetch(`health?fps=curtain_shut-${shutting}_made-${made}_open-${opened()}_${innerWidth}x${innerHeight}x${devicePixelRatio}`).catch(() => {}); }, 430);
  }, start = () => { if (begun || drapes !== mine) return; begun = true; closed = smooth(); slide(away, none, 300, 'cubic-bezier(.4,0,.7,1)'); Sound.play('swish'); clearTimeout(mine.t); mine.t = setTimeout(shut, 320); };
  frames(3, start); mine.t = setTimeout(start, 200); // the cloth is painted out of sight before it moves
}
// The longest time without a picture, until it is asked for.
function smooth() { let was = performance.now(), worst = 0, on = true; const f = t => { worst = Math.max(worst, t - was); was = t; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = false; return Math.round(Math.max(worst, performance.now() - was)); }; }
// A screen that can be painted at any moment asks here first. True: the curtain is closing, and paint will be called behind it.
function veiled(name, to, paint) { if (drapes?.closing) return true; if (drapes || !needsCurtain(name, to)) return false; curtain(name, paint); return true; }
// A drawn screen takes a moment to get ready. Until then the curtain stays closed or, without one, what was there stays in sight.
function holdScreen(ready) {
  if (drapes) { drapes.until = ready.catch(() => {}); return; } if (!app.firstElementChild) return;
  const box = document.createElement('div'), old = app.cloneNode(true), at = app.getBoundingClientRect(); box.id = 'holding'; box.setAttribute('aria-hidden', 'true'); box.inert = true; old.removeAttribute('id'); old.className = 'before'; old.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); Object.assign(old.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' }); box.append(old); document.body.append(box); const gone = () => box.remove(); ready.then(gone, gone);
}
// The same curtain waits on both sides while a round counts down, then opens on the board.
function sides(on) {
  let box = $('#sides'); if (on && !box) { box = document.createElement('div'); box.id = 'sides'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i></i><i class="r"></i><u></u>'; app.before(box); }
  if (box && !on && !box.className) { box.className = 'open'; setTimeout(() => box.remove(), 800); if (view === 'host') Sound.play('swish'); }
}
function scene(name, song) { if (view !== 'host' || name !== 'night') sides(false); if (drapes?.closing) drapes.end(); if (name !== 'party' && view !== 'finale') lights(''); sceneOf = view; if (name !== 'day' && !$('#closet').hidden) { $('#closet').hidden = true; document.body.classList.remove('dressing'); } document.body.dataset.stage = name; document.body.dataset.scene = lightOf(name); document.body.classList.toggle('hosting', !!party?.h && view === 'host'); if (name !== 'night') cast.stop(); Sound.music(party && !party.h ? null : song); }
const paintSound = () => {
  // The page of examples of the drawn pieces (pieces.js), never offered in a party or a round.
  let more = $('#mixer .more'); if (!more) { more = Object.assign(document.createElement('div'), { className: 'more', innerHTML: '<button class="btn line" data-act="pieces"></button><button class="btn line" data-act="fps"></button>' }); $('#mixer [data-act=mixed]').before(more); }
  const [test, fps] = more.children; test.textContent = T('New look of the pieces'); test.hidden = !!party || busyNow(); fps.textContent = T(Meter.on ? 'FPS: on' : 'FPS: off'); fps.setAttribute('aria-pressed', Meter.on);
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
  if (!cat) return; if (cat.closest('.perch')) return show?.draw?.feel?.(cat.parentNode.dataset.pid, m, ms); if (cat.closest('.play')) return pen?.feel(m, ms, hop); // drawn: play.js
  cat.dataset.rest ||= cat.dataset.mood; cat.dataset.mood = m; cat.drawn?.feel(m); // drawn: troupe.js
  clearTimeout(cat.timer); cat.timer = setTimeout(() => { cat.dataset.mood = cat.dataset.rest; cat.drawn?.feel(cat.dataset.rest); }, ms);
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
