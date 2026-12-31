// A trial, from the settings: the same scene of the count drawn by two game engines, Phaser and PixiJS, to choose the one the whole game
// will use. It says how many images a second this screen really shows (/health?fps=eng-…). Loaded when asked for, never in a party.
(() => {
  const tallScreen = innerHeight > innerWidth, U = tallScreen ? 720 : 1280, V = tallScreen ? Math.round(720 * innerHeight / innerWidth) : 720, secs = Number(window.ENG_SECS) || 5, full = Math.min(devicePixelRatio || 1, 3) * innerWidth / U;
  const loads = [['full', full, 200], ['full-heavy', full, 2000], ['soft', full * .75, 200]], engines = ['phaser', 'pixi']; // name, pixels to the unit, how many pom-poms
  const box = document.createElement('div'), rule = document.createElement('style'), view = document.createElement('div'), said = document.createElement('p'), had = window.Remote?.key;
  box.id = 'eng'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#24414d;color:#fff;overflow:hidden'; view.style.cssText = 'position:absolute;inset:0';
  said.style.cssText = 'position:absolute;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));margin:0;padding:8px 16px;border-radius:14px;background:#24414d;font:700 18px/1.3 Nunito,sans-serif'; rule.textContent = 'body>*:not(#eng){display:none!important}#eng canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}';
  const tell = q => Store.saves && fetch('health?fps=eng5-' + encodeURIComponent(q)).catch(() => {}); let over = false, live = null, wake = null;
  function close() { if (over) return; over = true; if (window.Remote) Remote.key = had; try { live?.end(); } catch {} wake?.release?.().catch(() => {}); removeEventListener('visibilitychange', hidden); box.remove(); rule.remove(); document.querySelector('#mixer [data-act=engines]')?.focus({ preventScroll: true }); }
  const hidden = () => { if (document.hidden) close(); }; // figures taken behind another app would be worth nothing
  if (window.Remote) Remote.key = k => { if (k === 'back' || k === 'ok' && said.dataset.end) close(); return 'closed'; }; box.addEventListener('click', () => { if (said.dataset.end) close(); }); addEventListener('visibilitychange', hidden); navigator.wakeLock?.request('screen').then(w => { wake = w; }).catch(() => {});
  document.head.append(rule); box.append(view, said); document.body.append(box); said.textContent = T('Preparing…');
  const script = f => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: f, onload: ok, onerror: () => no(Error(f)) })));
  const picture = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('picture ' + f)); i.src = f + '.webp'; });

  /* ---------- The scene, the same for both ---------- */
  const cats = [17, 13, 5, 0], wool = [0x5e9ee6, 0xf0736b, 0x4db880, 0xa680eb], letters = [...'TANGLEWOOLSCATSO'], names = ['Slinky', 'Toast', 'Mochi', 'Biscuit'], words = ['LAINE', 'CHAT', 'BOBINE', 'FIL', 'TRICOT', 'NOEUD', 'PELOTE', 'MAILLE'], path = [0, 1, 5, 6, 10, 11, 15];
  const L = tallScreen ? { bx: 360, by: 330, bs: 440, wx: 360, wy: 650, sx: 105, gap: 170, w: 146, low: V - 170 } : { bx: 200, by: 340, bs: 340, wx: 1100, wy: 340, sx: 470, gap: 142, w: 122, low: 590 };
  const cellAt = i => [L.bx + (i % 4 - 1.5) * L.bs * .212, L.by + ((i >> 2) - 1.5) * L.bs * .212], cell = L.bs * .194, beat = .75, seed = Float32Array.from({ length: 12000 }, () => Math.random());
  // Everything that moves in one picture at its real size, and everything that does not in another.
  function paint(k, pics) {
    const W = 2048, big = document.createElement('canvas'), g = big.getContext('2d'), spots = {}; big.width = W; big.height = 2048; let x = 2, y = 2, tall = 0; const round = getComputedStyle(document.body).getPropertyValue('--round');
    const add = (name, w, h, draw) => { const p = Math.max(1, Math.round(w * k)), q = Math.max(1, Math.round(h * k)); if (x + p + 4 > W) { x = 2; y += tall + 4; tall = 0; } if (y + q > 2048) throw Error('the picture is full'); g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, p, q); g.clip(); g.scale(p / w, q / h); draw(g); g.restore(); spots[name] = { x, y, w: p, h: q }; x += p + 4; tall = Math.max(tall, q); };
    const part = (sheet, name) => { const [, , , , a, b, c, d] = Sprites[sheet][2][name]; return (g, w, h) => g.drawImage(pics[sheet], a, b, c, d, 0, 0, w, h); };
    const w = L.w, kk = w / 122; cats.forEach((c, i) => { for (const n of ['head', 'body', 'tail', 'tuft', 'eyes', 'nose']) { const s = Sprites['cat' + c][2][n]; if (s) add(`c${i}${n}`, s[2] * kk, s[3] * kk, g => part('cat' + c, n)(g, s[2] * kk, s[3] * kk)); } });
    add('wool', w, w * .8, g => g.drawImage(pics.spool, 0, 0, w, w * .8)); add('rim', w * 1.12, w * .32, g => g.drawImage(pics.rim, 0, 0, w * 1.12, w * .32)); add('foot', w * 1.12, w * .32, g => g.drawImage(pics.foot, 0, 0, w * 1.12, w * .32)); add('tag', w, w * .5, g => g.drawImage(pics.tag, 0, 0, w, w * .5));
    add('lit', cell, cell, g => part('tiles-day', 'on')(g, cell, cell)); [...new Set(letters)].forEach(l => { const s = Sprites['tiles-day'][2][l], h = cell * .62, n = h * s[6] / s[7]; add('l' + l, n, h, g => part('tiles-day', l)(g, n, h)); });
    for (let i = 0; i < 7; i++) add('p' + i, 18, 18, g => part('bits', 'p' + i)(g, 18, 18)); add('dot', 8, 8, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); });
    const text = (name, s, size, color) => { g.font = `400 ${size}px ${round}`; const n = g.measureText(s).width + 6; add(name, n, size * 1.2, g => { g.font = `400 ${size}px ${round}`; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(s, 3, size * .62); }); }; names.forEach((n, i) => text('n' + i, n, w * .16, '#5a4632')); words.forEach((n, i) => text('w' + i, n, 32, '#24515c')); for (let i = 0; i < 10; i++) text('d' + i, String(i), w * .24, '#5a4632');
    const still = document.createElement('canvas'), s = still.getContext('2d'); still.width = Math.round(U * k); still.height = Math.round(V * k); s.scale(still.width / U, still.height / V); const r = pics.room, z = Math.max(U / r.width, V / r.height); s.drawImage(r, (U - r.width * z) / 2, V - r.height * z, r.width * z, r.height * z);
    s.drawImage(pics.tray4d, L.bx - L.bs / 2, L.by - L.bs / 2, L.bs, L.bs); letters.forEach((l, i) => { const [x, y] = cellAt(i), q = Sprites['tiles-day'][2][l], h = cell * .62, n = h * q[6] / q[7]; s.save(); s.translate(x - cell / 2, y - cell / 2); part('tiles-day', 'a')(s, cell, cell); s.restore(); s.save(); s.translate(x - n / 2, y - h / 2); part('tiles-day', l)(s, n, h); s.restore(); });
    if (!tallScreen) { s.fillStyle = '#fffaedea'; s.fillRect(950, 170, 300, 340); s.drawImage(pics['cord-d'], 935, 155, 330, 370); } return { big, spots, still, round };
  }
  // The scene is told once, with the few things any engine has: a picture, a group, a movement, a delay. Each engine does them its own way below.
  // E.pic(parent, name, x, y, colour), E.group(parent, x, y), E.face(picture, name), E.to(thing, {…}, ms, ease, { delay, loop, back, each }), E.wait(ms, do), E.poms(list)
  function scene(E, k, spots, count) {
    const X = v => v * k, board = E.group(null, 0, 0), wall = E.group(null, 0, 0), row = L.w * .8, kk = L.w / 122; let step = 0;
    const threads = path.slice(1).map((c, i) => { const a = cellAt(path[i]), b = cellAt(c), o = E.pic(board, 'dot', X((a[0] + b[0]) / 2), X((a[1] + b[1]) / 2), 0xf26b59); o.rotation = Math.atan2(b[1] - a[1], b[0] - a[0]); o.alpha = .9; E.size(o, X(Math.hypot(b[0] - a[0], b[1] - a[1])), X(9)); return o; });
    const lit = path.map(c => [E.pic(board, 'lit', ...cellAt(c).map(X)), E.pic(board, 'l' + letters[c], ...cellAt(c).map(X))]), lines = Array.from({ length: tallScreen ? 1 : 6 }, () => { const o = E.pic(wall, 'w0', X(L.wx), X(L.wy)); o.visible = false; return o; });
    const spools = [0, 1, 2, 3].map(i => {
      const cx = L.sx + i * L.gap, all = E.group(null, X(cx), 0), rows = Array.from({ length: Math.ceil(300 * kk / row) }, () => E.pic(all, 'wool', 0, 0, wool[i])); E.pic(all, 'foot', 0, X(L.low + 2)); E.pic(all, 'tag', 0, X(L.low - 30 * kk)); E.pic(all, 'n' + i, 0, X(L.low - 43 * kk));
      const score = E.group(all, 0, X(L.low - 20 * kk)), digits = [0, 1, 2].map(() => E.pic(score, 'd0', 0, 0)), rim = E.pic(all, 'rim', 0, 0), seat = E.group(all, 0, 0), cat = E.group(seat, 0, 0), tall = { h: 50 * kk };
      const place = () => { const h = tall.h; rows.forEach((o, n) => { const part = Math.min(row, h - n * row); o.visible = part > 0; if (part > 0) { o.y = X(L.low - n * row - part / 2); E.size(o, spots.wool.w, X(part + .6)); } }); rim.y = seat.y = X(L.low - h); };
      const say = n => { const t = String(n); let x = 0; const w = [...t].map(c => spots['d' + c].w - 6 * k), sum = w.reduce((a, b) => a + b, 0); digits.forEach((o, j) => { o.visible = j < t.length; if (o.visible) { E.face(o, 'd' + t[j]); o.x = x + w[j] / 2 - sum / 2; x += w[j]; } }); };
      for (const n of ['tail', 'body', 'head', 'tuft', 'nose', 'eyes']) { const s = Sprites['cat' + cats[i]][2][n]; if (!s) continue; const o = E.pic(cat, `c${i}${n}`, X((s[0] + s[2] / 2 - 60) * kk), X((s[1] + s[3] / 2 - 138) * kk)), sway = n === 'tail' ? [.12, 1309] : n === 'body' ? null : [.03, 1848]; if (sway) { o.rotation = -sway[0]; E.to(o, { rotation: sway[0] }, sway[1], 'sine', { loop: true, back: true }); } if (n === 'eyes') E.wait(3000 - i * 700, function blink() { E.squash(o, .15); E.wait(120, () => E.squash(o, 1)); E.wait(3000, blink); }); }
      place(); say(i * 7); return { tall, place, say, score, cat, mine: 0, at: i * 7 };
    });
    const list = []; for (let i = 0; i < count; i++) { const b = Math.floor(i / 25), a = i % 25 / 25 * 6.283, v = 45 + 60 * seed[i * 3 % 12000], r = b * 31 % 3900 * 3; list.push({ name: 'p' + (b + i % 2) % 7, x: X(U * (.06 + .88 * seed[r])), y: X(V * (.06 + .5 * seed[r + 1])), vx: X(Math.cos(a) * v), vy: Math.round(X(Math.sin(a) * v)), turn: a, size: (12 + 8 * seed[(i * 3 + 1) % 12000]) / 18, at: b * .377 % 1 }); } E.poms(list, 1700, X(62)); // Every pom-pom flies the same way: straight out, pulled down, turning, fading at the end.
    (function next() {
      for (const o of [...threads, ...lit.flat()]) o.visible = false;
      lit.forEach((two, j) => E.wait(j * 100, () => { for (const o of two) { o.visible = true; E.pop(o, 1); E.to(o, { scale: 1.12 }, 60, 'line', { back: true }); } if (j) threads[j - 1].visible = true; }));
      const o = lines[step % lines.length], big = tallScreen ? 1.7 : 1; lines.forEach(l => { if (l !== o && l.visible) E.to(l, { y: l.spot += X(50) }, 250, 'out'); }); if (!tallScreen) { const old = lines[(step + 1) % lines.length]; if (old.visible) E.to(old, { alpha: 0 }, 250, 'out'); }
      E.face(o, 'w' + step % words.length); o.visible = true; o.alpha = 0; o.spot = X(tallScreen ? L.wy : 215); o.y = o.spot - (tallScreen ? 0 : X(50)); E.pop(o, big * 2); E.to(o, { alpha: 1, y: o.spot, scale: big }, 250, 'out');
      const s = spools[step % 4]; s.mine = (s.mine + 26) % 250; s.say(s.at += 12); E.to(s.tall, { h: (50 + s.mine) * kk }, 375, 'out', { each: s.place }); E.to(s.cat, { y: -X(34 * kk) }, 187, 'sineOut', { back: true }); E.pop(s.score, 1.4); E.to(s.score, { scale: 1 }, 300, 'line');
      step++; E.wait(beat * 1000, next);
    })();
  }

  /* ---------- The two engines, each used the way its own guide advises for speed ---------- */
  // The picture behind everything covers the whole screen: it is copied as it is, with nothing to mix. The same few lines for the graphics chip in both.
  const copy = (image, spot) => `precision mediump float; uniform sampler2D ${image}; varying highp vec2 ${spot}; void main() { gl_FragColor = vec4(texture2D(${image}, ${spot}).rgb, 1.0); }`;
  const start = {
    // Phaser: its own tweens, timers and containers; the pom-poms are plain images. Its SpriteGPULayer, moved by the graphics chip alone, was there when the TV dropped its graphics, three runs in a row.
    phaser: (k, art, count) => new Promise((ok, no) => {
      const P = window.Phaser, eases = { line: 'Linear', out: 'Cubic.easeOut', sine: 'Sine.easeInOut', sineOut: 'Sine.easeOut' }; let game;
      const build = { create() { try {
        const S = this, W = art.still.width, H = art.still.height, tex = this.textures.addCanvas('art', art.big); for (const [n, s] of Object.entries(art.spots)) tex.add(n, 0, s.x, s.y, s.w, s.h); this.textures.addCanvas('still', art.still); this.renderer.renderNodes.setMaxParallelTextureUnits(1);
        const plain = this.renderer.addBlendMode([1, 0], this.renderer.gl.FUNC_ADD); this.renderer.blendModes[plain].enabled = false; this.add.shader({ name: 'Still', fragmentSource: '#pragma phaserTemplate(shaderName)\n' + copy('uImage', 'outTexCoord'), initialUniforms: { uImage: 0 } }, W / 2, H / 2, W, H, ['still']).setBlendMode(plain);
        scene({
          group(p, x, y) { const o = S.add.container(x, y); p?.add(o); return o; }, pic(p, name, x, y, c) { const o = S.add.image(x, y, 'art', name); if (c) o.setTint(c); p?.add(o); return o; }, face: (o, name) => o.setFrame(name), size: (o, w, h) => o.setDisplaySize(w, h), pop: (o, z) => o.setScale(z), squash: (o, z) => { o.scaleY = z; },
          to: (o, props, ms, ease, { loop, back, each } = {}) => S.tweens.add({ targets: o, ...props, duration: ms, ease: eases[ease], yoyo: !!back, repeat: loop ? -1 : 0, onUpdate: each }), wait: (ms, f) => S.time.delayedCall(ms, f),
          poms(list, ms, pull) { const all = list.map(o => S.add.image(o.x, o.y, 'art', o.name).setScale(o.size)), sec = ms / 1000; let t = 0; S.events.on('update', (_, step) => { t += step; const n = t / ms; for (let i = 0; i < all.length; i++) { const p = all[i], o = list[i], life = (n + o.at) % 1, s = life * sec, f = life * life; p.x = o.x + o.vx * s; p.y = o.y + o.vy * s + pull * s * s / 2; p.rotation = o.turn + life * 3; p.alpha = 1 - f * f; } }); },
        }, k, art.spots, count);
        let ahead = 0; ok({ name: P.VERSION, gl: this.renderer.gl, draw: () => { ahead += 1000 / 60; game.step(performance.now() + ahead, 1000 / 60); }, end: () => game.destroy(true), hook: (a, b) => { game.events.on('prestep', a); game.events.on('postrender', b); } }); } catch (e) { no(e); } } };
      try { game = new P.Game({ type: P.WEBGL, parent: view, width: art.still.width, height: art.still.height, scale: { mode: P.Scale.NONE }, banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false }, render: { antialiasGL: false, stencil: false, powerPreference: 'high-performance' }, scene: build }); } catch (e) { no(e); }
    }),
    // PixiJS: the pom-poms are a ParticleContainer, its fast road. It has no movements of its own, so a short list of them is kept here.
    pixi: async (k, art, count) => {
      const P = window.PIXI, W = art.still.width, H = art.still.height, app = new P.Application(); await app.init({ width: W, height: H, resolution: 1, antialias: false, preference: 'webgl', powerPreference: 'high-performance', autoStart: false, eventMode: 'none' }); app.renderer.limits.maxBatchableTextures = 1; view.append(app.canvas);
      const source = P.Texture.from(art.big).source, tex = {}, stage = app.stage, eases = { line: t => t, out: t => 1 - (1 - t) ** 3, sine: t => (1 - Math.cos(Math.PI * t)) / 2, sineOut: t => Math.sin(t * Math.PI / 2) }; for (const [n, s] of Object.entries(art.spots)) tex[n] = new P.Texture({ source, frame: new P.Rectangle(s.x, s.y, s.w, s.h) });
      const still = new P.Mesh({ geometry: new P.MeshGeometry({ positions: new Float32Array([0, 0, W, 0, W, H, 0, H]), uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) }), shader: P.Shader.from({ gl: { vertex: 'attribute vec2 aPosition; attribute vec2 aUV; varying highp vec2 vUV; uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix; void main() { gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); vUV = aUV; }', fragment: copy('uTexture', 'vUV') }, resources: { uTexture: P.Texture.from(art.still).source } }) }); still.blendMode = 'none'; stage.addChild(still);
      let now = 0, moves = [], waits = [], fly = null; const read = (o, p) => p === 'scale' ? o.scale.x : o[p], write = (o, p, v) => { if (p === 'scale') o.scale.set(v); else o[p] = v; };
      const tick = t => { now = t; const due = waits.filter(w => w.at <= t); if (due.length) { waits = waits.filter(w => w.at > t); for (const w of due) w.f(); } for (const m of moves) { let v = (t - m.at) / m.ms; if (m.back) { v = m.loop ? v % 2 : Math.min(2, v); m.over = !m.loop && v === 2; if (v > 1) v = 2 - v; } else { v = Math.min(1, v); m.over = v === 1; } const e = m.ease(Math.max(0, v)); for (const [p, a, b] of m.list) write(m.o, p, a + (b - a) * e); m.each?.(); } if (moves.some(m => m.over)) moves = moves.filter(m => !m.over); fly?.(t); };
      scene({
        group(p, x, y) { const o = new P.Container({ x, y }); return (p || stage).addChild(o); }, pic(p, name, x, y, c) { const o = new P.Sprite({ texture: tex[name], anchor: .5, x, y }); if (c) o.tint = c; return (p || stage).addChild(o); }, face: (o, name) => { o.texture = tex[name]; }, size: (o, w, h) => o.setSize(w, h), pop: (o, z) => o.scale.set(z), squash: (o, z) => { o.scale.y = z; },
        to: (o, props, ms, ease, { loop, back, each } = {}) => moves.push({ o, ms, at: now, ease: eases[ease], loop, back, each, list: Object.entries(props).map(([p, v]) => [p, read(o, p), v]) }), wait: (ms, f) => waits.push({ at: now + ms, f }),
        poms(list, ms, pull) { const all = list.map(o => new P.Particle({ texture: tex[o.name], anchorX: .5, anchorY: .5, scaleX: o.size, scaleY: o.size })), sec = ms / 1000; stage.addChild(new P.ParticleContainer({ texture: tex.p0, boundsArea: new P.Rectangle(0, 0, W, H), dynamicProperties: { position: true, rotation: true, color: true, vertex: false, uvs: false } })).addParticle(...all); fly = t => { const n = t / ms; for (let i = 0; i < all.length; i++) { const p = all[i], o = list[i], life = (n + o.at) % 1, s = life * sec, f = life * life; p.x = o.x + o.vx * s; p.y = o.y + o.vy * s + pull * s * s / 2; p.rotation = o.turn + life * 3; p.alpha = 1 - f * f; } }; },
      }, k, art.spots, count);
      let first, last, on = true, zero = 0; requestAnimationFrame(function go(t) { if (!on) return; first?.(); tick(t - (zero ||= t)); app.render(); last?.(); requestAnimationFrame(go); });
      return { name: P.VERSION, gl: app.renderer.gl, draw: () => { zero -= 1000 / 60; tick(now + 1000 / 60); app.render(); }, end: () => { on = false; app.destroy({ removeView: true }, { children: true }); }, hook: (a, b) => { first = a; last = b; } };
    },
  };

  async function run() {
    const need = ['tray4d', 'cord-d', 'tiles-day', 'spool', 'tag', 'foot', 'rim', 'bits', ...cats.map(i => 'cat' + i)], list = await Promise.all([picture(tallScreen ? 'room-day-tall' : 'room-day-wide'), ...need.map(picture), document.fonts.ready]), pics = { room: list[0] }; need.forEach((n, i) => { pics[n] = list[i + 1]; });
    // Neither engine always goes first: they take turns, and the one that begins changes from one run to the next. Each has a turn that is not counted.
    let turn = 0; try { turn = +localStorage.engTurn || 0; localStorage.engTurn = 1 - turn; } catch {} const a = engines[turn], b = engines[1 - turn], [sharp, heavy, soft] = loads, rounds = [[a, sharp], [b, sharp], [b, heavy], [a, heavy], [a, soft], [b, soft], [b, sharp], [a, sharp]], results = [], out = {}, warm = 1500;
    for (const e of [a, b]) try { const t0 = performance.now(); await script(e + '.min.js'); await one(e, sharp, 300); live?.end(); live = null; if (over) return; tell(`${e}_load-${Math.round(performance.now() - t0)}`); } catch (x) { out[e] = 1; try { live?.end(); } catch {} live = null; view.replaceChildren(); tell(`${e}_failed_${x.message}`); }
    // Shows the scene in one engine and says how it went once it has been running for a while.
    async function one(e, [, k, count], ms) {
      const art = paint(k, pics), s0 = performance.now(), gaps = [], work = []; live = await start[e](k, art, count); const ready = Math.round(performance.now() - s0), name = live.name; let from = 0, was = 0, t = 0;
      await new Promise(done => { live.hook(() => { t = performance.now(); }, () => { if (was) work.push(performance.now() - t); }); requestAnimationFrame(function look(now) { if (over) return done(); from ||= now; if (now - from > warm) { if (was) gaps.push(now - was); was = now; } now - from < warm + ms ? requestAnimationFrame(look) : done(); }); }); if (over) { live?.end(); live = null; return null; }
      const mean = l => l.reduce((x, y) => x + y, 0) / (l.length || 1); gaps.sort((x, y) => x - y); const said = { name, ready, fps: Math.round(1000 / mean(gaps)), js: mean(work).toFixed(1), slow: Math.round(gaps[Math.floor(gaps.length * .95)]), onTime: Math.round(gaps.filter(g => g < 20).length / gaps.length * 100) };
      if (live.gl.isContextLost()) throw Error('the screen lost its graphics'); return said; // it would go on saying 60 with nothing to draw
    }
    // The screen shows no more than 60: this times whole images, from the first order to the last dot, to know how many the engine could make. One in every two images only: going flat out made the TV drop its graphics.
    async function most({ gl, draw }) {
      const took = [], dot = new Uint8Array(4), finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); for (let i = 0; i < 45 && !over; i++) { await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); finish(); const t = performance.now(); draw(); finish(); if (gl.isContextLost()) throw Error('the screen lost its graphics'); if (i > 4) took.push(performance.now() - t); }
      took.sort((x, y) => x - y); return Math.round(1000 / took[took.length >> 1]) || 0;
    }
    for (const [i, [e, load]] of rounds.entries()) {
      if (over) return; if (out[e]) continue; said.textContent = T('Smoothness test: {0} of {1}', i + 1, rounds.length) + ` · ${e === 'phaser' ? 'Phaser' : 'PixiJS'}`; said.dataset.at = i + 1; said.dataset.what = e + '-' + load[0];
      try { const r = await one(e, load, secs * 1000); if (over || !r) return; live.end(); live = null; results.push([e, load[0], r.fps, r.onTime]); tell(`${e}-${r.name}-${load[0]}_${r.fps}_slow-${r.slow}_ontime-${r.onTime}_js-${r.js}_start-${r.ready}_turn-${i + 1}_${innerWidth}x${innerHeight}x${devicePixelRatio}`); await new Promise(r => setTimeout(r, 250)); }
      catch (x) { try { live?.end(); } catch {} live = null; view.replaceChildren(); tell(`${e}-${load[0]}_failed_${x.message}`); results.push([e, load[0], '–', 0]); }
    }
    const could = {}; for (const e of [a, b]) if (!out[e] && !over) try { await one(e, sharp, 300); if (over) return; could[e] = await most(live); tell(`${e}_most-${could[e]}_${innerWidth}x${innerHeight}x${devicePixelRatio}`); live.end(); live = null; } catch (x) { try { live?.end(); } catch {} live = null; view.replaceChildren(); tell(`${e}-most_failed_${x.message}`); } if (over) return;
    const nice = { full: T('Full sharpness'), 'full-heavy': T('Full sharpness, many fireworks'), soft: T('Softer picture') }; said.dataset.end = 1; said.style.cssText = 'position:absolute;inset:0;margin:auto;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;height:max-content;padding:22px 28px;border-radius:26px;background:#24414d;font:700 18px/1.5 Nunito,sans-serif;white-space:pre-line';
    said.textContent = [T('Test finished, thank you!'), ...engines.flatMap(e => ['', e === 'phaser' ? 'Phaser' : 'PixiJS', ...(out[e] ? ['–'] : loads.map(([n]) => { const all = results.filter(r => r[0] === e && r[1] === n); return `${T('{0}: {1} images a second', nice[n], all.map(r => r[2]).join(' / '))} (${all.map(r => r[3] + ' %').join(' / ')})`; })), ...(could[e] ? [T('{0}: {1} images a second', nice.full, T('could make {0}', could[e]))] : [])]), '', T(window.Remote ? 'Press Back to return' : 'Touch the screen to return')].join('\n');
  }
  run().catch(e => { tell('failed_' + e.message); said.dataset.end = 1; said.textContent = T('The test could not run: {0}', e.message) + ' · ' + T(window.Remote ? 'Press Back to return' : 'Touch the screen to return'); });
})();
