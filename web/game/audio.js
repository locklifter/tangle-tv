// The music and the effects are recordings of real instruments (see make_sound.py). Playing them back costs very little,
// so they stay clean on a slow device such as a TV box. Music and effects share one scale, so a swiped word is in tune.
const Sound = (() => {
  let ctx, musicBus, sfxBus, duck;
  let musicOn = Local.get('music', true), sfxOn = Local.get('sfx', true);
  // How loud, from 0 to 10. 8 is how loud everything was recorded to be.
  const step = v => Number.isFinite(+v) ? Math.max(0, Math.min(10, Math.round(+v))) : 8, volume = { music: step(Local.get('musicVol', 8)), sfx: step(Local.get('sfxVol', 8)) };
  const level = kind => (kind === 'music' ? musicOn : sfxOn) ? LEVEL[kind] * (volume[kind] / 8) ** 1.5 : 0;
  let wanted = null, heat = 0, now = null, asleep = false;
  // What each song is made of. The layers of "play" run together and come in as the clock runs down.
  const songs = { lobby: ['lobby'], play: ['play-a', 'play-b', 'play-c'], results: ['results'] };
  const after = { lobby: 'play', play: 'results' }; // the song to have ready next
  const LEVEL = { music: .85, sfx: .95 };

  /* ---------- Files ---------- */
  const bytes = {}, decoded = {};
  const get = file => bytes[file] ||= fetch(file).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(e => { delete bytes[file]; throw e; });
  // Decoding empties the bytes it is given, so they are only kept until then.
  const load = file => decoded[file] ||= get(file).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(e => { delete bytes[file]; delete decoded[file]; throw e; });
  const parts = song => Promise.all(songs[song].map(p => load(`music-${p}.mp3`)));
  let effects = null;
  get('effects.mp3').catch(() => {});

  function build() {
    // A TV needs no quick answer to a finger, so it gets the large buffer that keeps sound from breaking up.
    ctx = new AudioContext({ latencyHint: window.TANGLE_SERVER?.tv ? 'playback' : 'interactive' });
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .2; limit.connect(ctx.destination);
    const bus = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    musicBus = bus(level('music')); duck = bus(1); musicBus.connect(duck).connect(limit);
    sfxBus = bus(level('sfx')); sfxBus.connect(limit);
    load('effects.mp3').then(b => { effects = b; }, () => {});
  }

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
    let buffers; try { buffers = await parts(name); } catch { return; }
    if (wanted !== name || now) return; // another song was asked for meanwhile
    const gain = ctx.createGain(), at = ctx.currentTime + .06; gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + .15); gain.connect(musicBus);
    const layers = buffers.map((buffer, i) => {
      const source = ctx.createBufferSource(), g = ctx.createGain(), long = Sounds.songs[songs[name][i]];
      source.buffer = buffer; source.loop = true; source.loopStart = Sounds.pad; source.loopEnd = Sounds.pad + long;
      g.gain.value = loudness(i); source.connect(g).connect(gain); source.start(at, Sounds.pad); return { source, gain: g };
    });
    now = { name, gain, layers }; paint();
    if (after[name]) parts(after[name]).catch(() => {});
    if (name !== 'results') load('music-rush.mp3').catch(() => {});
  }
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
      const source = ctx.createBufferSource(), gain = ctx.createGain(), at = ctx.currentTime; source.buffer = buffer;
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + .25); source.connect(gain).connect(musicBus); source.start(at, Sounds.pad + RUSH - left);
      Object.assign(mine, { source, gain, end: at + left }); song(0);
    }, () => { if (hurry === mine) { hurry = null; } });
  }
  function music(name) {
    if (wanted === name) return;
    wanted = name; heat = 0;
    if (ctx) start(name);
  }

  /* ---------- Effects ---------- */
  function hit(name, { vol = 1, rate = 1, wait = 0 } = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), [from, long] = Sounds.fx[name];
    s.buffer = effects; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(ctx.currentTime + wait, from, long);
  }
  // The music steps back for a big moment.
  function lead(secs, to = .4) { const t = ctx.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(to, t, .05); duck.gain.setTargetAtTime(1, t + secs, .35); }
  const cap = (n, top) => Math.max(0, Math.min(top, Math.floor(n)));
  const isDog = c => c === 17 || c > 7 && c < 16;
  const cat = (sound, c, o = {}) => hit((isDog(c) ? 'dog-' : 'cat-') + sound, { ...o, rate: [1, .78, 1.24, .86, 1.1, 1.34, .93, 1.05, .82, 1.12, 1, .9, 1.06, 1.36, .94, .76, .9, .88][c] ?? 1 });
  // Each animal says a word its own way. Longer words are said louder.
  const voice = (c, p = 1, o = {}) => hit('voice' + (Sounds.fx['voice' + c] ? c : 0), { vol: Math.min(1.25, .85 + p * .06), ...o });
  const fx = {
    letter: n => hit('letter' + cap(n, 15)), back: n => hit('letter' + cap(n, 15), { rate: .5, vol: .7 }), score: n => hit('score' + cap(n, 13)),
    word: p => { hit('word' + (p >= 11 ? 3 : p >= 5 ? 2 : p >= 2 ? 1 : 0)); if (p >= 5) lead(.9, .55); },
    deal: i => hit('deal' + i % 4), tick: left => hit('tick' + left % 2), roll: (secs = 1.4) => { hit(secs > 2 ? 'roll-long' : 'roll'); lead(secs, .3); },
    over: () => { hit('over'); lead(1.3); }, fanfare: () => { hit('fanfare'); lead(2.4, .25); }, crown: () => { hit('crown'); lead(2.4); },
    join: c => { hit('chime'); voice(c, 1, { wait: .25 }); }, pounce: (c, p) => { voice(c, p); hit('hop'); }, says: (c, p) => voice(c, p, { wait: .22, vol: .8 }),
    love: c => { cat('love', c); hit('sparkle'); }, laugh: c => cat('laugh', c), shock: c => cat('shock', c), angry: c => cat('angry', c), sad: c => cat('sad', c),
  };
  function play(name, ...args) { if (effects && sfxOn && ctx.state === 'running') fx[name] ? fx[name](...args) : hit(name); }

  function unlock() {
    if (!ctx) { try { build(); } catch { ctx = null; return; } if (wanted) start(wanted); }
    rest();
  }
  // No sound while the game is out of sight: another app or tab is in front, or the screen is off.
  function rest() {
    if (!ctx || ctx.state === 'closed') return;
    (asleep || document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  }
  document.addEventListener('visibilitychange', rest); addEventListener('pagehide', () => ctx?.suspend().catch(() => {})); addEventListener('pageshow', rest);
  const fade = (bus, v) => ctx && bus.gain.setTargetAtTime(v, ctx.currentTime, .08);
  return {
    unlock, play, music,
    // The TV app goes quiet when another app takes the screen.
    sleep(quiet) { asleep = quiet; rest(); },
    heat(v) { if (v !== heat) { heat = v; if (ctx) paint(); } },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; },
    setMusic(v) { musicOn = v; Local.set('music', v); fade(musicBus, level('music')); },
    setSfx(v) { sfxOn = v; Local.set('sfx', v); fade(sfxBus, level('sfx')); },
    rush, get volume() { return { ...volume }; },
    // Choosing a volume also turns the sound back on.
    setVolume(kind, v) { volume[kind] = step(v); Local.set(kind + 'Vol', volume[kind]); if (kind === 'music') { musicOn = true; Local.set('music', true); } else { sfxOn = true; Local.set('sfx', true); } fade(kind === 'music' ? musicBus : sfxBus, level(kind)); },
    // For tests: what is playing now.
    get state() { return { ctx: ctx?.state, song: now?.name || null, heat, effects: !!effects, rush: hurry?.source ? +(hurry.end - ctx.currentTime).toFixed(2) : null, gains: ctx && [musicBus.gain.value, sfxBus.gain.value], names: Object.keys(fx) }; },
  };
})();
