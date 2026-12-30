// The music and the effects are recordings of real instruments (see make_sound.py). Playing them back costs very little,
// so they stay clean on a slow device such as a TV box. Music and effects share one scale, so a swiped word is in tune.
const Sound = (() => {
  let ctx, musicBus, sfxBus, ambBus, duck, calmer;
  let musicOn = Local.get('music', true), sfxOn = Local.get('sfx', true), ambOn = Local.get('amb', true);
  // How loud, from 0 to 10. 8 is how loud everything was recorded to be.
  const step = v => Number.isFinite(+v) ? Math.max(0, Math.min(10, Math.round(+v))) : 8, volume = { music: step(Local.get('musicVol', 8)), sfx: step(Local.get('sfxVol', 8)), amb: step(Local.get('ambVol', 6)) };
  const level = kind => ({ music: musicOn, sfx: sfxOn, amb: ambOn })[kind] ? LEVEL[kind] * (volume[kind] / 8) ** 1.5 : 0;
  let wanted = null, heat = 0, now = null, asleep = false;
  // What each song is made of. The layers of "play" run together and come in as the clock runs down.
  const songs = { lobby: ['lobby'], play: ['play-a', 'play-b', 'play-c'], results: ['results'] };
  // Each place has its own music, but for the results. A place whose music doesn't load gets the living room's.
  let place = '', night = false; const without = {};
  const where = song => place && !without[place] && Sounds.songs['lobby-' + place] && song !== 'results' ? place : '';
  const files = (song, w) => songs[song].map(p => w ? p.replace(/^(lobby|play)/, '$1-' + w) : p);
  const after = { lobby: 'play', play: 'results' }; // the song to have ready next
  const LEVEL = { music: .85, sfx: .95, amb: 1 };

  /* ---------- Files ---------- */
  const bytes = {}, decoded = {};
  const get = file => bytes[file] ||= fetch(file).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(e => { delete bytes[file]; throw e; });
  // Decoding empties the bytes it is given, so they are only kept until then.
  const load = file => decoded[file] ||= get(file).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(e => { delete bytes[file]; delete decoded[file]; throw e; });
  const parts = (song, w = where(song)) => Promise.all(files(song, w).map(p => load(`music-${p}.mp3`)));
  let effects = null, airs = null, fires = null, shouts = null, drums = null;
  get('effects.mp3').catch(() => {});

  // How late a sound is heard differs a lot from one TV box to the next, and with the kind of output that is asked for. So the
  // first time, a TV tries each kind for a moment, in silence, and keeps the quickest. Between equals, the first in the list is
  // the least likely to break up on a slow device.
  const onTV = !!window.TANGLE_SERVER?.tv, KINDS = [.06, 'balanced', 'interactive', 'playback'], TRIAL = 1;
  let tuned = Local.get('tvSound', null), tuning = null, tried = false; if (tuned?.trial !== TRIAL) tuned = null;
  const delay = c => Math.round((c.baseLatency + (c.outputLatency || 0)) * 1000), nap = ms => new Promise(ok => setTimeout(ok, ms));
  async function tune() {
    const found = [];
    for (const kind of KINDS) {
      let c = null;
      try {
        c = new AudioContext({ latencyHint: kind }); const hum = c.createConstantSource(), g = c.createGain(); g.gain.value = 0; hum.connect(g).connect(c.destination); hum.start(); c.resume().catch(() => {});
        await nap(1300); if (c.state !== 'running') break; // not allowed to play yet: try again later
        const seen = []; for (let i = 0; i < 5; i++) { seen.push(delay(c)); await nap(80); } seen.sort((a, b) => a - b);
        if (c.outputLatency) found.push({ kind, ms: seen[2], rate: c.sampleRate, base: Math.round(c.baseLatency * 1000) });
      } catch {} finally { await c?.close().catch(() => {}); }
    }
    if (!found.length) return;
    const least = Math.min(...found.map(f => f.ms)), pick = found.find(f => f.ms <= least + 40).kind;
    tuned = { trial: TRIAL, pick, found }; Local.set('tvSound', tuned);
    fetch('health?sound=' + found.map(f => `${f.kind}-${f.ms}-${f.base}-${f.rate}`).join('_')).catch(() => {}); // leaves the numbers in the home server's own log
  }
  const limiter = c => { const l = c.createDynamicsCompressor(); l.threshold.value = -8; l.knee.value = 6; l.ratio.value = 12; l.attack.value = .003; l.release.value = .2; return l; };
  function build() {
    ctx = new AudioContext({ latencyHint: onTV ? tuned?.pick ?? .06 : 'interactive' });
    const limit = limiter(ctx); limit.connect(ctx.destination);
    const bus = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    musicBus = bus(level('music')); duck = bus(1); musicBus.connect(duck).connect(limit);
    sfxBus = bus(level('sfx')); sfxBus.connect(limit);
    ambBus = bus(level('amb')); calmer = bus(1); ambBus.connect(calmer).connect(limit);
    load('effects.mp3').then(b => { effects = b; return load('fires.mp3'); }).then(b => { fires = b; return hand('fx', effects); }).then(() => hand('fires', fires)).then(() => load('shouts.mp3')).then(b => { shouts = b; return hand('shouts', b); }).then(() => load('drums.mp3')).then(b => { drums = b; return hand('drums', b); }).catch(() => {}); around();
  }
  // The airs of the companions, the drum roll of the winner and the clapping paws: wanted at the end of a game only.
  const finery = () => airs || load('airs.mp3').then(b => { airs = b; return hand('airs', b); }, () => {});

  /* ---------- Music ---------- */
  const loudness = i => i <= heat ? 1 : 0;
  function stop() {
    endRush(); if (!now) return;
    const old = now; now = null;
    old.gain.gain.setTargetAtTime(0, ctx.currentTime, .12); old.layers.forEach(l => l.source.stop(ctx.currentTime + .8));
  }
  async function start(name) {
    stop();
    if (!songs[name]) return;
    const w = where(name); let buffers; try { buffers = await parts(name, w); } catch { if (w) { without[w] = true; if (wanted === name && !now) start(name); } return; }
    if (wanted !== name || now || where(name) !== w) return; // another song was asked for meanwhile
    const late = quiet - performance.now(); if (late > 30) { clearTimeout(waiting); waiting = setTimeout(() => { if (wanted === name && !now) start(name); }, late); return; }
    const gain = ctx.createGain(), at = ctx.currentTime + .06; gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + .15); gain.connect(musicBus);
    const layers = buffers.map((buffer, i) => {
      const source = ctx.createBufferSource(), g = ctx.createGain(), long = Sounds.songs[files(name, w)[i]];
      source.buffer = buffer; source.loop = true; source.loopStart = Sounds.pad; source.loopEnd = Sounds.pad + long;
      g.gain.value = loudness(i); source.connect(g).connect(gain); source.start(at, Sounds.pad); return { source, gain: g };
    });
    now = { name, gain, layers, place: w }; paint(); if (name !== 'lobby') finery();
    if (after[name]) parts(after[name]).catch(() => {});
    if (name !== 'results') load('music-rush.mp3').catch(() => {});
  }
  // No music for a while: a big moment has the room to itself.
  let quiet = 0, waiting = 0;
  function hold(secs) { quiet = performance.now() + secs * 1000; }
  // The last seconds bring in every layer, a little faster and a little higher.
  function paint() {
    if (!now) return;
    const t = ctx.currentTime + .05;
    now.layers.forEach((l, i) => { l.gain.gain.setTargetAtTime(loudness(i), t, .25); l.source.playbackRate.setValueAtTime(now.name === 'play' && heat >= 2 ? 1.06 : 1, t); });
  }
  // The last seconds of a round have their own tense piece. It ends exactly when the time is up, so it starts partway in
  // when it is called late, and starts again at the right place if the device slept.
  let hurry = null;
  const RUSH = 15, song = v => now && now.gain.gain.setTargetAtTime(v, ctx.currentTime, .2);
  function endRush() { if (!hurry) return; const old = hurry; hurry = null; if (old.source) { old.gain.gain.setTargetAtTime(0, ctx.currentTime, .06); old.source.stop(ctx.currentTime + .4); } }
  function rush(secs) {
    if (!ctx || ctx.state !== 'running' || wanted !== 'play' || !(secs > .3) || secs > RUSH) return;
    if (hurry && (!hurry.source || Math.abs(hurry.end - ctx.currentTime - secs) < .4)) return;
    endRush(); const mine = hurry = {}, until = performance.now() + secs * 1000;
    load('music-rush.mp3').then(buffer => {
      const left = (until - performance.now()) / 1000; if (hurry !== mine || left < .3) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain(), at = ctx.currentTime, late = Math.min(left - .2, onTV ? delay(ctx) / 1000 : 0); source.buffer = buffer; // on a slow TV it is started further in, so that it is heard on time
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + .25); source.connect(gain).connect(musicBus); source.start(at, Sounds.pad + RUSH - left + late);
      Object.assign(mine, { source, gain, end: at + left }); song(0);
    }, () => { if (hurry === mine) { hurry = null; } });
  }
  function music(name) {
    if (wanted === name) return;
    wanted = name; heat = 0; clearTimeout(waiting); if (name !== 'results' && name !== 'none') quiet = 0;
    if (ctx) { start(name); around(); }
  }

  /* ---------- The sound of the place ---------- */
  // Waves, birds, the fire: soft, under everything, and only on the device that also has the music.
  let nature = null;
  function around() {
    if (!ctx) return;
    const name = wanted === null ? '' : 'amb-' + (place || 'room') + (night && !['chalet', 'space'].includes(place) ? '-night' : '');
    if ((nature?.name || '') === name) return;
    const old = nature, mine = nature = name ? { name } : null;
    if (old?.source) { old.gain.gain.setTargetAtTime(0, ctx.currentTime, .5); old.source.stop(ctx.currentTime + 2.5); }
    if (mine) load(name + '.mp3').then(buffer => {
      if (nature !== mine) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain(), t = ctx.currentTime; source.buffer = buffer; source.loop = true; source.loopStart = Sounds.pad; source.loopEnd = Sounds.pad + Sounds.ambLong;
      gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 1.5); source.connect(gain).connect(ambBus); source.start(t, Sounds.pad); Object.assign(mine, { source, gain });
    }, () => { if (nature === mine) nature = null; });
  }
  function goTo(p, dark) {
    const moved = p !== place; if (!moved && dark === night) return;
    place = p; night = dark; if (!ctx) return;
    around(); if (moved && songs[wanted] && now && now.place !== where(wanted)) start(wanted);
  }

  /* ---------- Sounds the TV app plays itself ---------- */
  // On a TV, what the page plays can be heard up to a second late. The app has a quicker way out for short sounds: each is
  // handed over once, as it would have sounded here, and kept there. Until a sound is there, the page plays it.
  const App = onTV && window.TangleApp?.soundPlay ? window.TangleApp : null;
  let handed = false, quickest = null;
  const native = (group, name, vol, rate = 1) => {
    if (!handed) return 0;
    if (quickest === null) { const known = App.soundDelays(); if (known) quickest = Math.min(...known.split('_').map(x => +x.split('-')[1]).filter(n => n >= 0)); } // Infinity when the device can't tell
    if (quickest !== null && quickest < Infinity && ctx.outputLatency && quickest > delay(ctx) - 60) return 0; // no quicker than the page
    try { return App.soundPlay(`${group}-${name}`, Math.min(1, vol * level('sfx')), rate); } catch { handed = false; return 0; }
  };
  async function wav(buffer, from, long) {
    const rate = long > 5 ? 32000 : ctx.sampleRate, n = Math.ceil(long * rate); // the app takes up to 1 MB for each
    const off = new OfflineAudioContext(2, n, rate), s = off.createBufferSource(); s.buffer = buffer; s.connect(limiter(off)).connect(off.destination); s.start(0, from, long);
    const out = await off.startRendering(), l = out.getChannelData(0), r = out.getChannelData(1), v = new DataView(new ArrayBuffer(44 + n * 4)), text = (at, t) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true); }
    const b = new Uint8Array(v.buffer); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(t);
  }
  // Once for each TV, the numbers go to the home server's own log.
  async function tell() {
    for (let i = 0; i < 25 && !App.soundDelays(); i++) await nap(1000);
    const d = App.soundDelays() || 'none'; if (Local.get('tvApp', '') !== d) { Local.set('tvApp', d); fetch(`health?sound=app_${d}_page-${delay(ctx)}`).catch(() => {}); }
  }
  async function hand(group, buffer) {
    if (!App || !buffer) return;
    try {
      if (!handed) { let h = 5381; for (const c of JSON.stringify(Sounds) + buffer.length + ctx.sampleRate) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; if (!App.soundsOpen('v1-' + h.toString(36))) return; handed = true; tell(); }
      for (const [name, [from, long]] of Object.entries(Sounds[group])) if (!App.soundHave(`${group}-${name}`)) { App.soundTake(`${group}-${name}`, await wav(buffer, from, long)); await nap(30); }
    } catch (e) { console.warn('sounds stay in the page', e); }
  }

  /* ---------- Effects ---------- */
  function hit(name, { vol = 1, rate = 1, wait = 0 } = {}) {
    if (handed && wait) return void setTimeout(() => { if (sfxOn && ctx.state === 'running') hit(name, { vol, rate }); }, wait * 1000);
    if (native('fx', name, vol, rate)) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), [from, long] = Sounds.fx[name];
    s.buffer = effects; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(ctx.currentTime + wait, from, long);
  }
  // The music steps back for a big moment.
  const lull = (secs, to) => { const t = ctx.currentTime; calmer.gain.cancelScheduledValues(t); calmer.gain.setTargetAtTime(to, t, .12); calmer.gain.setTargetAtTime(1, t + secs, .8); };
  function lead(secs, to = .4) { lull(secs, .5); const t = ctx.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(to, t, .05); duck.gain.setTargetAtTime(1, t + secs, .35); }
  const cap = (n, top) => Math.max(0, Math.min(top, Math.floor(n)));
  const isDog = c => c === 17 || c > 7 && c < 16 || c === 18 || c === 21; // the fox and the dragon yap and growl as the dogs do
  const cat = (sound, c, o = {}) => hit((isDog(c) ? 'dog-' : 'cat-') + sound, { ...o, rate: [1, .78, 1.24, .86, 1.1, 1.34, .93, 1.05, .82, 1.12, 1, .9, 1.06, 1.36, .94, .76, .9, .88, 1.2, 1.42, .7, .72][c] ?? 1 });
  // Each animal says a word its own way. Longer words are said louder.
  const voice = (c, p = 1, o = {}) => hit('voice' + (Sounds.fx['voice' + c] ? c : 0), { vol: Math.min(1.25, .85 + p * .06), ...o });
  const fx = {
    letter: n => hit('letter' + cap(n, 15)), back: n => hit('letter' + cap(n, 15), { rate: .5, vol: .7 }), score: n => hit('score' + cap(n, 13)),
    word: p => { hit('word' + (p >= 11 ? 3 : p >= 5 ? 2 : p >= 2 ? 1 : 0)); if (p >= 5) lead(.9, .55); },
    buy: () => { hit('buy'); lead(.9, .5); },
    deal: i => hit('deal' + i % 4), tick: left => hit('tick' + left % 2), roll: (secs = 1.4) => { hit(secs > 2 ? 'roll-long' : 'roll'); lead(secs, .3); },
    over: () => { hit('over'); lead(1.3); }, fanfare: () => { hit('fanfare'); lead(2.4, .25); }, crown: () => { hit('crown'); lead(2.4); },
    join: c => { hit('chime'); voice(c, 1, { wait: .25 }); }, pounce: (c, p) => { voice(c, p); hit('hop'); }, says: (c, p) => voice(c, p, { wait: .22, vol: .8 }),
    love: c => { cat('love', c); hit('sparkle'); }, laugh: c => cat('laugh', c), shock: c => cat('shock', c), angry: c => cat('angry', c), sad: c => cat('sad', c),
  };
  // One of the pieces that come with the end of a game. Without them the fanfare does.
  function piece(name, { vol = 1, wait = 0 } = {}) {
    if (!airs) { finery(); return false; }
    if (!wait && native('airs', name, vol)) return true;
    const s = ctx.createBufferSource(), g = ctx.createGain(), [from, long] = Sounds.airs[name]; s.buffer = airs; g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(ctx.currentTime + wait, from, long); return true;
  }
  Object.assign(fx, {
    // The breath before the winner. The great chord comes two seconds after the call.
    drums: () => { // the roll before the winner's name: 4.6 seconds, up to the great chord
      lead(5.2, 0); lull(5.2, 0); if (!drums) return hit('roll-long'); if (native('drums', 'roll', 1)) return;
      const s = ctx.createBufferSource(), [from, long] = Sounds.drums.roll; s.buffer = drums; s.connect(sfxBus); s.start(ctx.currentTime, from, long);
    },
    tutti: () => { lead(5, 0); lull(5, 0); if (!piece('tutti')) hit('roll'); },
    air: c => { const n = 'air' + (Sounds.airs['air' + c] ? c : 0); lead(Sounds.airs[n][1] - .6, .12); if (!piece(n)) fx.fanfare(); },
    swish: () => hit('deal0', { rate: .45, vol: .9 }),
    applause: () => { piece('paws', { vol: .8 }); },
  });
  function call(name, vol, rate = 1) {
    if (!shouts) return hit('deal0', { rate: .45, vol: .9 }); if (native('shouts', name, vol, rate)) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), [from, long] = Sounds.shouts[name]; s.buffer = shouts; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(ctx.currentTime, from, long);
  }
  // Fireworks for a word of n letters, and the padlock of the wardrobe. Only the newest fireworks are heard: the last ones fade.
  let blast = null;
  function burst(name, vol) {
    if (!fires) return false;
    const now = native('fires', name, vol); if (now) { if (blast?.app) App.soundVolume(blast.app, .12); blast = { app: now }; return true; }
    const s = ctx.createBufferSource(), g = ctx.createGain(), [from, long] = Sounds.fires[name], t = ctx.currentTime; s.buffer = fires; g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(t, from, long);
    if (blast?.gain) { blast.gain.cancelScheduledValues(t); blast.gain.setTargetAtTime(0, t, .18); } blast = g; return true;
  }
  Object.assign(fx, {
    fire: (n, vol = 1) => { n = cap(n, 8); if (n > 3 && burst(n, vol) && n > 6) lead(1.6, .5); },
    // What an attacker calls out in Combat, "Take that!" and others, and the answer of a shield. n picks one, c is the companion who speaks.
    shout: (l, n, c, no) => { const all = Object.keys(Sounds.shouts).filter(k => k.replace(/\d+$/, '') === l + (no ? '-no' : '')); lead(1, .35); call(all[n % all.length], 1, isDog(c) ? .93 : 1 + (c % 4) * .04); },
    bonk: () => call('bonk', .9),
    unlock: () => { lead(3, .3); if (!burst('lock', 1)) hit('chime'); },
  });
  // A phone whose sound comes from the TV plays only short effects: between them its sound is switched off, which spares the battery.
  let lastFx = performance.now(), idle = false;
  function play(name, ...args) {
    if (!effects || !sfxOn || !ctx) return; lastFx = performance.now(); const go = () => fx[name] ? fx[name](...args) : hit(name);
    if (idle && !asleep && !document.hidden) { idle = false; return void ctx.resume().then(() => { if (ctx.state === 'running' && performance.now() - lastFx < 400) go(); }).catch(() => {}); }
    if (ctx.state === 'running') go();
  }
  setInterval(() => { if (ctx && !onTV && !idle && wanted === null && !now && !nature?.source && !hurry?.source && ctx.state === 'running' && performance.now() - lastFx > 15000) { idle = true; ctx.suspend().catch(() => {}); } }, 3000);

  function unlock() {
    if (!ctx && onTV && !tuned && !tried) { tried = true; tuning = tune().finally(() => { tuning = null; unlock(); }); }
    if (tuning) return;
    if (!ctx) { try { build(); } catch { ctx = null; return; } if (wanted) start(wanted); }
    rest();
  }
  // No sound while the game is out of sight: another app or tab is in front, or the screen is off.
  function rest() {
    if (!ctx || ctx.state === 'closed') return; idle = false; lastFx = performance.now();
    (asleep || document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  }
  document.addEventListener('visibilitychange', rest); addEventListener('pagehide', () => ctx?.suspend().catch(() => {})); addEventListener('pageshow', rest);
  const fade = (bus, v) => ctx && bus.gain.setTargetAtTime(v, ctx.currentTime, .08);
  return {
    unlock, play, music, hold, place: goTo, finery: () => { if (ctx) finery(); },
    // Nothing at all to be heard, for so many seconds.
    hush(secs) { if (ctx) { lead(secs, 0); lull(secs, 0); } },
    // The TV app goes quiet when another app takes the screen.
    sleep(quiet) { asleep = quiet; rest(); },
    heat(v) { if (v !== heat) { heat = v; if (ctx) paint(); } },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; }, get ambOn() { return ambOn; },
    setAmb(v) { ambOn = v; Local.set('amb', v); fade(ambBus, level('amb')); },
    setMusic(v) { musicOn = v; Local.set('music', v); fade(musicBus, level('music')); },
    setSfx(v) { sfxOn = v; Local.set('sfx', v); fade(sfxBus, level('sfx')); },
    rush, get volume() { return { ...volume }; },
    // Choosing a volume also turns the sound back on.
    setVolume(kind, v) { volume[kind] = step(v); Local.set(kind + 'Vol', volume[kind]); if (kind === 'music') musicOn = true; else if (kind === 'amb') ambOn = true; else sfxOn = true; Local.set(kind, true); fade({ music: musicBus, sfx: sfxBus, amb: ambBus }[kind], level(kind)); },
    // How long a sound waits before it is heard, in ms, as far as this device knows. A sound bar or the TV itself can add more.
    get lag() { return ctx?.state === 'running' ? delay(ctx) : null; }, get tried() { return tuned?.found || []; },
    // For tests: what is playing now.
    get state() { return { ctx: ctx?.state, song: now?.name || null, heat, effects: !!effects, airs: !!airs, fires: !!fires, shouts: !!shouts, drums: !!drums, place: now?.place, nature: nature?.source ? nature.name : null, quiet: Math.max(0, quiet - performance.now()), rush: hurry?.source ? +(hurry.end - ctx.currentTime).toFixed(2) : null, gains: ctx && [musicBus.gain.value, sfxBus.gain.value, ambBus.gain.value], names: Object.keys(fx) }; },
  };
})();
