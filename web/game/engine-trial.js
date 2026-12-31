// A trial, from the settings: the same scene of the count drawn by two game engines, Phaser and PixiJS, to choose the one the whole game
// will use. It says how many images a second this screen really shows (/health?fps=eng-…). Loaded when asked for, never in a party.
(() => {
  const tallScreen = innerHeight > innerWidth, U = tallScreen ? 720 : 1280, V = tallScreen ? Math.round(720 * innerHeight / innerWidth) : 720, secs = Number(window.ENG_SECS) || 6, full = Math.min(devicePixelRatio || 1, 3) * innerWidth / U;
  const loads = [['full', full, 200], ['full-heavy', full, 2000], ['soft', full * .75, 200]], engines = ['phaser', 'pixi']; // name, pixels to the unit, how many pom-poms
  const box = document.createElement('div'), rule = document.createElement('style'), view = document.createElement('div'), said = document.createElement('p'), had = window.Remote?.key;
  box.id = 'eng'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#24414d;color:#fff;overflow:hidden'; view.style.cssText = 'position:absolute;inset:0';
  said.style.cssText = 'position:absolute;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));margin:0;padding:8px 16px;border-radius:14px;background:#24414d;font:700 18px/1.3 Nunito,sans-serif'; rule.textContent = 'body>*:not(#eng){display:none!important}#eng canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}';
  const tell = q => Store.saves && fetch('health?fps=eng-' + encodeURIComponent(q)).catch(() => {}); let over = false, live = null, wake = null;
  function close() { if (over) return; over = true; if (window.Remote) Remote.key = had; try { live?.end(); } catch {} wake?.release?.().catch(() => {}); removeEventListener('visibilitychange', hidden); box.remove(); rule.remove(); document.querySelector('#mixer [data-act=engines]')?.focus({ preventScroll: true }); }
  const hidden = () => { if (document.hidden) close(); }; // figures taken behind another app would be worth nothing
  if (window.Remote) Remote.key = k => { if (k === 'back' || k === 'ok' && said.dataset.end) close(); return 'closed'; }; box.addEventListener('click', () => { if (said.dataset.end) close(); }); addEventListener('visibilitychange', hidden); navigator.wakeLock?.request('screen').then(w => { wake = w; }).catch(() => {});
  document.head.append(rule); box.append(view, said); document.body.append(box); said.textContent = T('Preparing…');
  const script = f => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: f, onload: ok, onerror: () => no(Error(f)) })));
  const picture = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('picture ' + f)); i.src = f + '.webp'; });

  /* ---------- The scene, the same for both ---------- */
  const cats = [17, 13, 5, 0], wool = [0x5e9ee6, 0xf0736b, 0x4db880, 0xa680eb], letters = [...'TANGLEWOOLSCATSO'], names = ['Slinky', 'Toast', 'Mochi', 'Biscuit'], words = ['LAINE', 'CHAT', 'BOBINE', 'FIL', 'TRICOT', 'NOEUD', 'PELOTE', 'MAILLE'], path = [0, 1, 5, 6, 10, 11, 15];
  const L = tallScreen ? { bx: 360, by: 330, bs: 440, wx: 360, wy: 650, sx: 105, gap: 170, w: 146, low: V - 170 } : { bx: 200, by: 340, bs: 340, wx: 1100, wy: 340, sx: 470, gap: 142, w: 122, low: 590 };
  const cellAt = i => [L.bx + (i % 4 - 1.5) * L.bs * .212, L.by + ((i >> 2) - 1.5) * L.bs * .212], cell = L.bs * .194, beat = .75, ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3, seed = Float32Array.from({ length: 12000 }, () => Math.random());
  // Everything that moves in one picture at its real size, and everything that does not in another.
  function paint(k, pics) {
    const W = 2048, big = document.createElement('canvas'), g = big.getContext('2d'), spots = {}; big.width = W; big.height = 2048; let x = 2, y = 2, tall = 0; const round = getComputedStyle(document.body).getPropertyValue('--round');
    const add = (name, w, h, draw) => { const p = Math.max(1, Math.round(w * k)), q = Math.max(1, Math.round(h * k)); if (x + p + 4 > W) { x = 2; y += tall + 4; tall = 0; } if (y + q > 2048) throw Error('the picture is full'); g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, p, q); g.clip(); g.scale(p / w, q / h); draw(g); g.restore(); spots[name] = { x, y, w: p, h: q }; x += p + 4; tall = Math.max(tall, q); };
    const part = (sheet, name) => { const [, , , , a, b, c, d] = Sprites[sheet][2][name]; return (g, w, h) => g.drawImage(pics[sheet], a, b, c, d, 0, 0, w, h); };
    const w = L.w, kk = w / 122; cats.forEach((c, i) => { for (const n of ['head', 'body', 'tail', 'tuft', 'eyes', 'nose']) { const s = Sprites['cat' + c][2][n]; if (s) add(`c${i}${n}`, s[2] * kk, s[3] * kk, g => part('cat' + c, n)(g, s[2] * kk, s[3] * kk)); } });
    add('wool', w, w * .8, g => g.drawImage(pics.spool, 0, 0, w, w * .8)); add('rim', w * 1.12, w * .32, g => g.drawImage(pics.rim, 0, 0, w * 1.12, w * .32)); add('foot', w * 1.12, w * .32, g => g.drawImage(pics.foot, 0, 0, w * 1.12, w * .32)); add('tag', w, w * .5, g => g.drawImage(pics.tag, 0, 0, w, w * .5));
    add('lit', cell, cell, g => part('tiles-day', 'on')(g, cell, cell)); [...new Set(letters)].forEach(l => { const s = Sprites['tiles-day'][2][l], h = cell * .62, n = h * s[6] / s[7]; add('l' + l, n, h, g => part('tiles-day', l)(g, n, h)); });
    for (let i = 0; i < 7; i++) add('p' + i, 18, 18, g => part('bits', 'p' + i)(g, 18, 18)); add('dot', 8, 8, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); });
    const text = (name, s, size, color) => { g.font = `400 ${size}px ${round}`; const n = g.measureText(s).width + 6; add(name, n, size * 1.2, g => { g.font = `400 ${size}px ${round}`; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(s, 3, size * .62); }); }; names.forEach((n, i) => text('n' + i, n, w * .16, '#5a4632')); words.forEach((n, i) => text('w' + i, n, 32, '#24515c'));
    const still = document.createElement('canvas'), s = still.getContext('2d'); still.width = Math.round(U * k); still.height = Math.round(V * k); s.scale(still.width / U, still.height / V); const r = pics.room, z = Math.max(U / r.width, V / r.height); s.drawImage(r, (U - r.width * z) / 2, V - r.height * z, r.width * z, r.height * z);
    s.drawImage(pics.tray4d, L.bx - L.bs / 2, L.by - L.bs / 2, L.bs, L.bs); letters.forEach((l, i) => { const [x, y] = cellAt(i), q = Sprites['tiles-day'][2][l], h = cell * .62, n = h * q[6] / q[7]; s.save(); s.translate(x - cell / 2, y - cell / 2); part('tiles-day', 'a')(s, cell, cell); s.restore(); s.save(); s.translate(x - n / 2, y - h / 2); part('tiles-day', l)(s, n, h); s.restore(); });
    if (!tallScreen) { s.fillStyle = '#fffaedea'; s.fillRect(950, 170, 300, 340); s.drawImage(pics['cord-d'], 935, 155, 330, 370); } return { big, spots, still, round };
  }
  // put(layer, name, x, y, width or nothing, height or nothing, turn, alpha, colour); score(i, text, x, y)
  function play(t, count, k, spots, put, score) {
    const step = Math.floor(t / beat), since = t / beat - step, size = n => [spots[n].w / k, spots[n].h / k];
    path.forEach((c, j) => { const on = since * 7 - j; if (on <= 0) return; const [x, y] = cellAt(c), s = 1 + .12 * Math.sin(Math.min(1, on) * Math.PI), l = 'l' + letters[c]; put(0, 'lit', x, y, cell * s, cell * s); put(0, l, x, y, size(l)[0] * s, size(l)[1] * s); });
    for (let i = 0; i + 1 < path.length; i++) { const a = cellAt(path[i]), b = cellAt(path[i + 1]), f = Math.min(1, Math.max(0, since * 7 - i)); if (f) put(0, 'dot', a[0] + (b[0] - a[0]) * f / 2, a[1] + (b[1] - a[1]) * f / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) * f, 9, Math.atan2(b[1] - a[1], b[0] - a[0]), .9, 0xf26b59); }
    for (let i = 0; i < (tallScreen ? 1 : 6); i++) { const w = step - i; if (w < 0) break; const n = 'w' + w % words.length, f = i ? 1 : ease(since * 3), z = tallScreen ? 1.7 : 1; put(0, n, L.wx, tallScreen ? L.wy : 215 + (i - 1 + f) * 50, size(n)[0] * z * (2 - f), size(n)[1] * z * (2 - f), 0, i === 5 ? 1 - ease(since * 3) : f); }
    for (let i = 0; i < 4; i++) {
      const cx = L.sx + i * L.gap, w = L.w, kk = w / 122, mine = n => 50 * kk + ((Math.floor((n + 3 - i) / 4) * 26) % 250) * kk, hop = step % 4 === i ? since : 1, h = mine(step - 1) + (mine(step) - mine(step - 1)) * ease(hop * 2), top = L.low - h, row = w * .8;
      for (let y = 0; y < h; y += row) put(1, 'wool', cx, L.low - y - Math.min(row, h - y) / 2, w, Math.min(row, h - y) + .6, 0, 1, wool[i]); put(1, 'foot', cx, L.low + 2); put(1, 'tag', cx, L.low - 30 * kk); put(1, 'n' + i, cx, L.low - 43 * kk); score(i, String(step * 3 + i * 7), cx, L.low - 20 * kk, hop < .4 ? 1.4 - hop : 1); put(1, 'rim', cx, top);
      const jump = hop < .5 ? Math.sin(hop * 2 * Math.PI) * 34 * kk : 0, up = top - 138 * kk - jump, left = cx - 60 * kk;
      for (const n of ['tail', 'body', 'head', 'tuft', 'nose', 'eyes']) { const s = Sprites['cat' + cats[i]][2][n]; if (!s) continue; const sway = n === 'tail' ? .12 * Math.sin(t * 2.4 + i) : n === 'body' ? 0 : .03 * Math.sin(t * 1.7 + i), blink = n === 'eyes' && (t + i) % 3 < .12 ? .15 : 1; put(1, `c${i}${n}`, left + (s[0] + s[2] / 2) * kk, up + (s[1] + s[3] / 2) * kk, s[2] * kk, s[3] * kk * blink, sway); }
    }
    for (let i = 0; i < count; i++) { const b = Math.floor(i / 25), v = t / 1.7 + b * .377, life = v % 1, r = (b * 31 + Math.floor(v) * 17) % 3900 * 3, a = i % 25 / 25 * 6.283, far = (70 + 90 * seed[i * 3 % 12000]) * ease(life), pom = 12 + 8 * seed[(i * 3 + 1) % 12000]; put(2, 'p' + (b + i % 2) % 7, U * (.06 + .88 * seed[r]) + Math.cos(a) * far, V * (.06 + .5 * seed[r + 1]) + Math.sin(a) * far + life * life * 90, pom, pom, a + life * 3, life > .7 ? (1 - life) / .3 : 1); }
  }

  /* ---------- The two engines ---------- */
  // A layer keeps its pieces from one image to the next and only changes what is different.
  const pool = (make, set, hide) => { const layers = [[], [], []], used = [0, 0, 0]; return { put(l, name, x, y, w, h, turn = 0, a = 1, c = 0xffffff) { const n = used[l]++, o = layers[l][n] ||= make(l); set(o, name, x, y, w, h, turn, a, c); }, done() { layers.forEach((all, l) => { for (let i = used[l]; i < all.length && all[i].visible; i++) hide(all[i]); used[l] = 0; }); } }; };
  const start = {
    phaser: (k, art, frame) => new Promise((ok, no) => {
      const P = window.Phaser; let game; const scene = {
        create() { try {
          const S = this, tex = this.textures.addCanvas('art', art.big); for (const [n, s] of Object.entries(art.spots)) tex.add(n, 0, s.x, s.y, s.w, s.h); this.textures.addCanvas('still', art.still); this.add.image(0, 0, 'still').setOrigin(0, 0);
          const layers = [this.add.container(0, 0), this.add.container(0, 0)], texts = [0, 1, 2, 3].map(() => this.add.text(0, 0, '0', { fontFamily: art.round, fontSize: Math.round(L.w * .24 * k) + 'px', color: '#5a4632' }).setOrigin(.5, .5)); layers.push(this.add.container(0, 0));
          const p = pool(l => { const o = S.add.image(0, 0, 'art', 'dot'); layers[l].add(o); return o; }, (o, name, x, y, w, h, turn, a, c) => { if (o.frame.name !== name) o.setFrame(name); o.visible = true; o.x = x * k; o.y = y * k; o.scaleX = w === undefined ? 1 : w * k / o.frame.width; o.scaleY = h === undefined ? 1 : h * k / o.frame.height; o.rotation = turn; o.alpha = a; if (o.was !== c) { o.was = c; o.setTint(c); } }, o => { o.visible = false; });
          this.go = () => { frame(p.put, (i, s, x, y, z) => { const o = texts[i]; if (o.text !== s) o.setText(s); o.x = x * k; o.y = y * k; o.setScale(z); }); p.done(); };
          ok({ name: P.VERSION, end: () => game.destroy(true), hook: (a, b) => { game.events.on('prestep', a); game.events.on('postrender', b); } }); } catch (e) { no(e); } },
        update() { this.go?.(); } };
      try { game = new P.Game({ type: P.WEBGL, parent: view, width: art.still.width, height: art.still.height, scale: { mode: P.Scale.NONE }, banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false }, render: { antialias: true, antialiasGL: false, powerPreference: 'high-performance' }, scene }); } catch (e) { no(e); }
    }),
    pixi: async (k, art, frame) => {
      const P = window.PIXI, app = new P.Application(); await app.init({ width: art.still.width, height: art.still.height, resolution: 1, antialias: false, preference: 'webgl', powerPreference: 'high-performance', autoStart: false }); view.append(app.canvas);
      const source = P.Texture.from(art.big).source, tex = {}; for (const [n, s] of Object.entries(art.spots)) tex[n] = new P.Texture({ source, frame: new P.Rectangle(s.x, s.y, s.w, s.h) }); app.stage.addChild(new P.Sprite(P.Texture.from(art.still)));
      const layers = [0, 1].map(() => app.stage.addChild(new P.Container())), texts = [0, 1, 2, 3].map(() => { const t = new P.Text({ text: '0', style: { fontFamily: art.round.split(',')[0].replaceAll('"', ''), fontSize: Math.round(L.w * .24 * k), fill: '#5a4632' } }); t.anchor.set(.5); return app.stage.addChild(t); }); layers.push(app.stage.addChild(new P.Container()));
      const p = pool(l => { const o = new P.Sprite(tex.dot); o.anchor.set(.5); layers[l].addChild(o); return o; }, (o, name, x, y, w, h, turn, a, c) => { if (o.texture !== tex[name]) o.texture = tex[name]; o.visible = true; o.position.set(x * k, y * k); o.scale.set(w === undefined ? 1 : w * k / o.texture.width, h === undefined ? 1 : h * k / o.texture.height); o.rotation = turn; o.alpha = a; if (o.was !== c) { o.was = c; o.tint = c; } }, o => { o.visible = false; });
      let first, last, on = true; requestAnimationFrame(function go() { if (!on) return; first?.(); frame(p.put, (i, s, x, y, z) => { const o = texts[i]; if (o.text !== s) o.text = s; o.position.set(x * k, y * k); o.scale.set(z); }); p.done(); app.render(); last?.(); requestAnimationFrame(go); });
      return { name: P.VERSION, end: () => { on = false; app.destroy({ removeView: true }, { children: true }); }, hook: (a, b) => { first = a; last = b; } };
    },
  };

  async function run() {
    const need = ['tray4d', 'cord-d', 'tiles-day', 'spool', 'tag', 'foot', 'rim', 'bits', ...cats.map(i => 'cat' + i)], list = await Promise.all([picture(tallScreen ? 'room-day-tall' : 'room-day-wide'), ...need.map(picture), document.fonts.ready]), pics = { room: list[0] }; need.forEach((n, i) => { pics[n] = list[i + 1]; });
    const results = [], total = engines.length * loads.length; let at = 0;
    for (const e of engines) {
      const t0 = performance.now(); try { await script(e + '.min.js'); } catch (x) { tell(`${e}_failed_${x.message}`); results.push([e, 'load', '–', 0]); at += loads.length; continue; } const loaded = Math.round(performance.now() - t0);
      for (const [name, k, count] of loads) {
        if (over) return; said.textContent = T('Smoothness test: {0} of {1}', ++at, total) + ` · ${e === 'phaser' ? 'Phaser' : 'PixiJS'}`; said.dataset.at = at;
        try {
          const art = paint(k, pics), s0 = performance.now(); let begin = 0, was = 0, a = 0; const gaps = [], work = [];
          live = await start[e](k, art, (put, score) => play((performance.now() - (begin ||= performance.now())) / 1000 + 3, count, k, art.spots, put, score)); const ready = Math.round(performance.now() - s0); if (over) return live.end();
          await new Promise(done => { live.hook(() => { a = performance.now(); }, () => { if (begin && performance.now() - begin > 1000) work.push(performance.now() - a); }); requestAnimationFrame(function step(now) { if (over) return done(); if (begin && performance.now() - begin > 1000) { if (was) gaps.push(now - was); was = now; } !begin || performance.now() - begin < (secs + 1) * 1000 ? requestAnimationFrame(step) : done(); }); });
          if (over) return; const version = live.name; live.end(); live = null; const mean = l => l.reduce((x, y) => x + y, 0) / (l.length || 1), fps = Math.round(1000 / mean(gaps)), js = mean(work).toFixed(1); gaps.sort((x, y) => x - y); const slow = Math.round(gaps[Math.floor(gaps.length * .95)]), onTime = Math.round(gaps.filter(g => g < 20).length / gaps.length * 100);
          results.push([e, name, fps, onTime]); tell(`${e}-${version}-${name}_${fps}_slow-${slow}_ontime-${onTime}_js-${js}_load-${loaded}_start-${ready}_${innerWidth}x${innerHeight}x${devicePixelRatio}`); await new Promise(r => setTimeout(r, 250));
        } catch (x) { try { live?.end(); } catch {} live = null; view.replaceChildren(); tell(`${e}-${name}_failed_${x.message}`); results.push([e, name, '–', 0]); }
      }
    }
    const nice = { full: T('Full sharpness'), 'full-heavy': T('Full sharpness, many fireworks'), soft: T('Softer picture'), load: '' }; said.dataset.end = 1; said.style.cssText = 'position:absolute;inset:0;margin:auto;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;height:max-content;padding:22px 28px;border-radius:26px;background:#24414d;font:700 18px/1.5 Nunito,sans-serif;white-space:pre-line';
    said.textContent = [T('Test finished, thank you!'), ...engines.flatMap(e => ['', e === 'phaser' ? 'Phaser' : 'PixiJS', ...results.filter(r => r[0] === e).map(([, n, f, o]) => `${T('{0}: {1} images a second', nice[n], f)} (${o} %)`)]), '', T(window.Remote ? 'Press Back to return' : 'Touch the screen to return')].join('\n');
  }
  run().catch(e => { tell('failed_' + e.message); said.dataset.end = 1; said.textContent = T('The test could not run: {0}', e.message) + ' · ' + T(window.Remote ? 'Press Back to return' : 'Touch the screen to return'); });
})();
