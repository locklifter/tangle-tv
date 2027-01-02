// The settings: the sound, the light, the place. They open over any screen, a round too. This file has the real buttons and what they say; settings.js draws them on a
// small stage of its own, which goes a minute after they are closed.
const mixer = { d: null, sure: '', turn: 0, rest: 0 };
function mixerNow() {
  const won = placesWon(), all = ['', ...Quest.worlds.map(w => w.id)], lag = Net.tv && Sound.lag !== null ? T('Sound delay measured by the game: {0} ms', Sound.lag) + (Sound.tried.length ? ` (${Sound.tried.map(t => t.ms).join(' · ')})` : '') : '';
  return {
    sheet: innerWidth <= 760, title: T('Settings'), sound: T('Sound'), light: T('Light'), place: T('Place'), done: T('Done'), lag, hint: won.length < 4 ? T('Win more places on the journey') : '',
    sounds: [['music', 'Music'], ['sfx', 'Sound effects'], ['amb', 'Background sounds']].map(([kind, name]) => ({ kind, name: T(name), v: Sound[kind + 'On'] ? Sound.volume[kind] : 0 })),
    lights: [['day', 'Day', 'sunny'], ['night', 'Night', 'moon'], ['auto', 'Auto', 'clock']].map(([v, name, icon]) => ({ v, name: T(name), icon, on: light === v })),
    places: all.map((id, i) => ({ id, i, name: placeName(id), locked: !(!id || id === place || won.includes(id)), on: id === place })),
    quit: Net.tv || !busyNow() ? '' : party ? T('Leave the party') : T('Leave this round'), pieces: party || busyNow() ? '' : T('New look of the pieces'), fps: T(Meter.on ? 'FPS: on' : 'FPS: off'), // pieces: the page of examples (pieces.js), never offered in a party or a round
  };
}
const mixerPage = m => `<h2>${m.title}</h2>${m.sounds.map(s => `<button data-act="${s.kind}" id="${s.kind}" data-at="${s.kind}" aria-label="${s.name}"></button><button data-act="quieter" data-kind="${s.kind}" data-at="${s.kind}-" aria-label="${s.name}: ${T('Quieter')}"></button><input type="range" min="0" max="10" step="1" data-kind="${s.kind}" data-at="${s.kind}=" tabindex="-1" aria-label="${s.name}"><button data-act="louder" data-kind="${s.kind}" data-at="${s.kind}+" aria-label="${s.name}: ${T('Louder')}"></button>`).join('')}
  <div role="group" aria-label="${m.light}">${m.lights.map(l => `<button data-light="${l.v}" data-at="light-${l.v}">${l.name}</button>`).join('')}</div>
  <div id="places" role="group" aria-label="${m.place}">${m.places.map(p => `<button data-place="${p.id}" data-at="place${p.i}" ${p.locked ? 'disabled' : ''} aria-label="${p.name}${p.locked ? ', ' + T('locked') : ''}"></button>`).join('')}</div>
  <p id="lag">${m.lag}</p><p>${m.hint}</p>${m.quit ? `<button data-act="quit" id="quit" data-at="quit">${m.quit}</button>` : ''}${m.pieces ? `<button data-act="pieces" data-at="pieces">${m.pieces}</button>` : ''}<button data-act="fps" data-at="fps"></button><button data-act="mixed" data-at="done">${m.done}</button>`;
// Brings the settings up to date, at any moment: only what has changed moves. They are made again when there is something else in them.
function paintMixer() {
  const box = $('#mixer'); if (box.hidden) return; const m = mixerNow(), sure = JSON.stringify([m.sheet, m.title, m.lag, m.hint, m.quit, m.pieces, m.places.map(p => [p.name, p.locked]), document.body.dataset.scene, innerWidth, innerHeight]), fresh = sure !== mixer.sure;
  if (fresh) { const had = box.contains(document.activeElement) && document.activeElement.dataset.at; mixer.sure = sure; for (const e of [...box.children]) if (!e.matches('.mixdraw')) e.remove(); box.insertAdjacentHTML('beforeend', mixerPage(m)); if (had) box.querySelector(`[data-at="${had}"]`)?.focus({ preventScroll: true }); }
  for (const s of m.sounds) { $('#' + s.kind).setAttribute('aria-pressed', !!s.v); box.querySelector(`input[data-kind=${s.kind}]`).value = s.v; box.querySelector(`[data-at="${s.kind}-"]`).disabled = s.v <= 0; box.querySelector(`[data-at="${s.kind}+"]`).disabled = s.v >= 10; }
  for (const l of m.lights) box.querySelector(`[data-light=${l.v}]`).setAttribute('aria-pressed', l.on); for (const p of m.places) box.querySelector(`[data-place="${p.id}"]`).setAttribute('aria-pressed', p.on); const fps = box.querySelector('[data-act=fps]'); fps.textContent = m.fps; fps.setAttribute('aria-pressed', Meter.on);
  if (fresh || !mixer.d) drawMixer(); else mixer.d.set(m);
}
async function drawMixer(tries = 0) {
  const box = $('#mixer'), mine = ++mixer.turn, still = () => mine === mixer.turn && !box.hidden; if (!mixer.d) box.classList.add('getting');
  try {
    await part('knit.js'); await part('settings.js'); let d = null; d = await Settings.open(box, mixerNow(), { had: mixer.d, still, lost: () => { if (mixer.d !== d) return; mixer.d = null; d.end(); mixer.sure = ''; paintMixer(); } });
    if (!d) return; mixer.d = d; d.page(box); d.set(mixerNow()); box.classList.remove('getting', 'bare');
  } catch (e) { console.warn('settings', e); if (!still()) return; if (tries < 3) return setTimeout(() => still() && drawMixer(tries + 1), 400); box.classList.remove('getting'); box.classList.add('bare'); } // the buttons of the page, as they are
}
function setVolume(kind, v) {
  if (!Sound[kind + 'On']) v = Math.max(1, v > Sound.volume[kind] ? Sound.volume[kind] : v); // turned off: the first press brings it back
  Sound.setVolume(kind, v); paintMixer(); if (kind === 'sfx') Sound.play('word', 1);
}
function openMixer() { clearTimeout(mixer.rest); $('#mixer').hidden = false; $('#sound').setAttribute('aria-expanded', true); paintMixer(); }
function hideMixer() { if ($('#mixer').hidden) return; $('#mixer').hidden = true; $('#sound').setAttribute('aria-expanded', false); clearTimeout(mixer.rest); mixer.rest = setTimeout(() => { mixer.d?.end(); mixer.d = null; mixer.sure = ''; }, 60000); }
function closeMixer() { hideMixer(); $('#sound').focus({ preventScroll: true }); }
addEventListener('resize', () => { clearTimeout(mixer.sized); mixer.sized = setTimeout(paintMixer, 120); });
