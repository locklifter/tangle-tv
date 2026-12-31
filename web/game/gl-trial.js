// A trial, only on the TV: the count's scene drawn by the graphics chip (WebGL) instead of the page, to see how many
// images a second this TV can really show. Settings → the smoothness test. It is loaded when asked for, never in a party.
// Every figure goes to /health?fps=gl-…, beside the ones the game sends (gauge, in start.js).
(() => {
  const U = 1280, V = 720, secs = Number(window.GL_SECS) || 7; // the scene is laid out in these units, whatever its real size
  // name, height in pixels, how many pom-poms, with the scene or not
  const stages = [['empty', 1440, 0, false], ['1440', 1440, 200, true], ['1440-heavy', 1440, 2000, true], ['1080', 1080, 200, true], ['1080-heavy', 1080, 2000, true], ['720', 720, 200, true]];
  const box = document.createElement('div'), rule = document.createElement('style'), canvas = document.createElement('canvas'), said = document.createElement('p');
  box.id = 'gl'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#24414d;color:#fff'; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  said.style.cssText = 'position:absolute;left:28px;bottom:22px;margin:0;padding:8px 16px;border-radius:14px;background:#24414d;font:700 20px/1.3 Nunito,sans-serif';
  rule.textContent = 'body>*:not(#gl){display:none!important}'; // nothing of the page may cost anything meanwhile
  const key = Remote.key, tell = q => fetch('health?fps=gl-' + encodeURIComponent(q)).catch(() => {});
  let over = false, gl = null;
  function close() { if (over) return; over = true; Remote.key = key; gl?.getExtension('WEBGL_lose_context')?.loseContext(); box.remove(); rule.remove(); document.querySelector('#mixer [data-act=gltrial]')?.focus({ preventScroll: true }); }
  Remote.key = k => { if (k === 'back' || k === 'ok' && said.dataset.end) close(); return 'closed'; };
  document.head.append(rule); box.append(canvas, said); document.body.append(box); said.textContent = T('Preparing…');

  const vs = `#version 300 es
  layout(location=0) in vec2 q; layout(location=1) in vec4 at; layout(location=2) in vec4 uv; layout(location=3) in vec4 tint; layout(location=4) in vec3 turn;
  uniform vec2 atlas; out vec2 p; out vec4 c; flat out vec4 r; flat out vec2 t;
  void main(){ float s=sin(turn.x),k=cos(turn.x); vec2 d=(q-.5)*at.zw; d=vec2(d.x*k-d.y*s,d.x*s+d.y*k)+at.xy; p=q; c=tint; r=uv/atlas.xyxy; t=turn.yz; gl_Position=vec4(d.x/${U / 2}.-1.,1.-d.y/${V / 2}.,0,1); }`;
  // t.x = 1: the picture is wrapped around a spool, turned by t.y; only the half that faces us is seen.
  const fs = `#version 300 es
  precision highp float; in vec2 p; in vec4 c; flat in vec4 r; flat in vec2 t; uniform sampler2D pic; out vec4 o;
  void main(){ vec2 u=p; float on=1.; if(t.x>.5){ float a=asin(clamp(p.x*2.-1.,-.999,.999))+t.y; a=mod(a+3.14159265,6.2831853)-3.14159265; u.x=a/3.14159265+.5; on=step(0.,u.x)*step(u.x,1.); u.x=clamp(u.x,0.,1.); }
  o=textureGrad(pic,r.xy+u*r.zw,dFdx(p)*r.zw,dFdy(p)*r.zw)*c*on; }`;

  const picture = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('picture ' + f)); i.src = f + '.webp'; });
  const cats = [17, 13, 5, 0], wool = [[.37, .62, .9], [.94, .45, .42], [.3, .72, .5], [.65, .5, .92]], letters = 'TANGLEWOOLSCATSO', names = ['Slinky', 'Toast', 'Mochi', 'Biscuit'], words = ['LAINE', 'CHAT', 'BOBINE', 'FIL', 'TRICOT', 'NOEUD', 'PELOTE', 'MAILLE'];

  async function start() {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no WebGL 2');
    const info = gl.getExtension('WEBGL_debug_renderer_info'), chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); tell('chip_' + chip);
    const round = getComputedStyle(document.body).getPropertyValue('--round') || 'sans-serif';
    const room = await picture('room-day-wide'), files = ['tray4d', 'cord-d', 'tiles-day', 'spool', 'tag', 'foot', 'rim', 'yarn', 'bits', ...cats.map(i => 'cat' + i)], pics = await Promise.all(files.map(picture));
    if (over) return;
    // Everything but the room in one big picture, so that one order draws the whole scene.
    const W = 4096, H = 2048, big = document.createElement('canvas'), g = big.getContext('2d'), spot = {}; big.width = W; big.height = H;
    let x = 8, y = 8, tall = 0; const put = (name, w, h, draw) => { if (x + w + 8 > W) { x = 8; y += tall + 8; tall = 0; } if (y + h > H) throw Error('the big picture is full'); draw(x, y); spot[name] = [x, y, w, h]; x += w + 8; tall = Math.max(tall, h); };
    files.map((f, i) => [f, pics[i]]).sort((a, b) => b[1].height - a[1].height).forEach(([f, i]) => put(f, i.width, i.height, (x, y) => g.drawImage(i, x, y)));
    const text = (name, s, size, color, wide = 0) => { g.font = `400 ${size}px ${round}`; const own = Math.ceil(g.measureText(s).width) + 8, w = Math.max(own, wide), h = Math.ceil(size * 1.2); put(name, w, h, (x, y) => { g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(s, x + 4 + (w - own) / 2, y + h / 2); }); };
    names.forEach((n, i) => text('name' + i, n, 60, '#5a4632', 690)); words.forEach((n, i) => text('word' + i, n, 60, '#24515c')); for (let i = 0; i < 10; i++) text('n' + i, String(i), 76, '#5a4632');
    put('dot', 8, 8, (x, y) => { g.fillStyle = '#fff'; g.fillRect(x, y, 8, 8); });
    const part = (sheet, name) => { const s = Sprites[sheet][2][name], o = spot[sheet]; return { at: s.slice(0, 4), uv: [o[0] + s[4], o[1] + s[5], s[6], s[7]] }; };

    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
    const size = gl.getUniformLocation(prog, 'atlas');
    const texture = from => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); return t; };
    const roomPic = texture(room), all = texture(big); big.width = big.height = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const N = 15, most = 3000, data = new Float32Array(N * most), buffer = gl.createBuffer(); let n = 0; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [[1, 4, 0], [2, 4, 4], [3, 4, 8], [4, 3, 12]].forEach(([i, k, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, N * 4, o * 4); gl.vertexAttribDivisor(i, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const white = [1, 1, 1];
    // One piece: its middle, its size, which picture, its colour, how much it shows, its turn, and how far around a spool.
    const piece = (cx, cy, w, h, uv, c = white, a = 1, turn = 0, around = null) => { if (n >= most) return; const o = n++ * N; data[o] = cx; data[o + 1] = cy; data[o + 2] = w; data[o + 3] = h; data[o + 4] = uv[0]; data[o + 5] = uv[1]; data[o + 6] = uv[2]; data[o + 7] = uv[3]; data[o + 8] = c[0] * a; data[o + 9] = c[1] * a; data[o + 10] = c[2] * a; data[o + 11] = a; data[o + 12] = turn; data[o + 13] = around === null ? 0 : 1; data[o + 14] = around ?? 0; };
    const flush = (pic, w, h) => { if (!n) return; gl.bindTexture(gl.TEXTURE_2D, pic); gl.uniform2f(size, w, h); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * N); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); n = 0; };
    const roomAt = [0, 0, room.width, room.height];

    const tiles = Sprites['tiles-day'][2], tile = part('tiles-day', 'a').uv, signs = [...letters].map(l => part('tiles-day', l).uv);
    const poms = Object.keys(Sprites.bits[2]).filter(k => /^p\d$/.test(k)).map(k => part('bits', k).uv), bodies = cats.map(i => ['tail', 'body', 'head', 'tuft', 'nose', 'eyes'].filter(k => Sprites['cat' + i][2][k]).map(k => [k, part('cat' + i, k)]));
    const path = [0, 1, 5, 6, 10, 11, 15], at = i => [92 + (i % 4) * 72, 232 + (i >> 2) * 72], ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3, beat = .75;
    const seed = Float32Array.from({ length: 4000 * 3 }, () => Math.random());

    function scene(t, count) {
      piece(U / 2, V / 2, U, V, roomAt); flush(roomPic, room.width, room.height);
      // the board, its letters and the thread through a word
      piece(200, 340, 340, 340, spot.tray4d); const step = Math.floor(t / beat), since = t / beat - step;
      for (let i = 0; i < 16; i++) { const [x, y] = at(i), lit = path.includes(i) && since * 7 > path.indexOf(i), up = lit ? 1 + .12 * Math.sin(Math.min(1, since * 7 - path.indexOf(i)) * Math.PI) : 1; piece(x, y, 66 * up, 66 * up, tile, lit ? [1, .88, .5] : white); if (signs[i]) { const h = 40 * up; piece(x, y, h * signs[i][2] / signs[i][3], h, signs[i]); } }
      for (let i = 0; i + 1 < path.length; i++) { const a = at(path[i]), b = at(path[i + 1]), k = Math.min(1, Math.max(0, since * 7 - i)); if (k) piece(a[0] + (b[0] - a[0]) * k / 2, a[1] + (b[1] - a[1]) * k / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) * k, 9, spot.dot, [.95, .42, .35], .9, Math.atan2(b[1] - a[1], b[0] - a[0])); }
      // the words found, in their cord frame
      piece(1100, 340, 300, 340, spot.dot, [1, .98, .93], .92); piece(1100, 340, 330, 370, spot['cord-d']);
      for (let i = 0; i < 6; i++) { const w = step - i; if (w < 0) break; const o = spot['word' + w % words.length], k = i ? 1 : ease(since * 3); piece(1100, 215 + (i - 1 + k) * 50, 32 * o[2] / o[3] * (2 - k), 32 * (2 - k), o, white, i === 5 ? 1 - ease(since * 3) : k); }
      // four spools that grow, each with its label turning around it and its companion on top
      for (let i = 0; i < 4; i++) {
        const cx = 470 + i * 142, w = 122, low = 590, mine = k => 50 + ((Math.floor((k + 3 - i) / 4) * 26) % 250), hop = step % 4 === i ? since : 1, h = mine(step - 1) + (mine(step) - mine(step - 1)) * ease(hop * 2), top = low - h, spin = hop < 1 ? ease(hop) * Math.PI * 2 : 0;
        const rows = w * .8, wound = spot.spool; for (let y = 0; y < h; y += rows) { const k = Math.min(rows, h - y); piece(cx, low - y - k / 2, w, k + .6, [wound[0], wound[1] + wound[3] * (1 - k / rows), wound[2], wound[3] * k / rows], wool[i]); }
        piece(cx, low + 2, w * 1.12, w * .32, spot.foot); piece(cx, low - 30, w, 62, spot.tag);
        const o = spot['name' + i]; piece(cx, low - 42, w, 20, o, white, 1, 0, spin); const score = String(step * 3 + i * 7); [...score].forEach((d, j) => piece(cx + (j - (score.length - 1) / 2) * 17 * Math.cos(spin), low - 17, 19 * Math.abs(Math.cos(spin)), 30, spot['n' + d], white, Math.cos(spin) > 0 ? 1 : 0));
        piece(cx, top, w * 1.12, w * .32, spot.rim);
        const jump = hop < .5 ? Math.sin(hop * 2 * Math.PI) * 34 : 0, breath = 1 + .015 * Math.sin(t * 3 + i), s = .98, left = cx - 60 * s, up = top - 141 * s - jump;
        for (const [k, p] of bodies[i]) { const [px, py, pw, ph] = p.at, sway = k === 'tail' ? .12 * Math.sin(t * 2.4 + i) : k === 'head' || k === 'eyes' || k === 'tuft' || k === 'nose' ? .03 * Math.sin(t * 1.7 + i) : 0, blink = k === 'eyes' && (t + i) % 3 < .12 ? .15 : 1; piece(left + (px + pw / 2) * s, up + (py + ph / 2) * s * breath, pw * s, ph * s * blink, p.uv, white, 1, sway); }
      }
      // fireworks of pom-poms: 25 to a burst, each with its own moment
      for (let i = 0; i < count; i++) {
        const b = Math.floor(i / 25), life = (t / 1.7 + b * .377) % 1, round = Math.floor(t / 1.7 + b * .377), r = (b * 31 + round * 17) % 3900 * 3, a = i % 25 / 25 * Math.PI * 2, far = (70 + 90 * seed[(i * 3) % 12000]) * ease(life), pom = 12 + 8 * seed[(i * 3 + 1) % 12000];
        piece(80 + seed[r] * 1120 + Math.cos(a) * far, 60 + seed[r + 1] * 330 + Math.sin(a) * far + life * life * 90, pom, pom, poms[(b + i % 2) % poms.length], white, life > .7 ? (1 - life) / .3 : 1, a + life * 3);
      }
      flush(all, W, H);
    }

    const results = [];
    for (const [name, tall, count, full] of stages) {
      if (over) return; canvas.height = tall; canvas.width = tall * 16 / 9; gl.viewport(0, 0, canvas.width, canvas.height); said.textContent = T('Smoothness test: {0} of {1}', results.length + 1, stages.length);
      const gaps = [], work = []; await new Promise(done => { let first = 0, was = 0; requestAnimationFrame(function frame(now) {
        if (over) return done(); first ||= now; const t = (now - first) / 1000; if (t > 1) { gaps.push(now - was); } was = now; // the first second only warms up
        const a = performance.now(); if (full) scene(t + 3, count); else { gl.clearColor(.56, .83, .71, 1); gl.clear(gl.COLOR_BUFFER_BIT); } if (t > 1) work.push(performance.now() - a);
        t < secs + 1 ? requestAnimationFrame(frame) : done(); }); });
      if (over || !gaps.length) return; const mean = l => l.reduce((a, b) => a + b, 0) / l.length, fps = Math.round(1000 / mean(gaps)), slow = Math.round(gaps.sort((a, b) => a - b)[Math.floor(gaps.length * .95)]), cpu = mean(work).toFixed(1);
      if (gl.isContextLost()) throw Error('the graphics chip gave up at ' + name);
      if (gl.getError()) throw Error('drawing error at ' + name);
      results.push([name, fps, slow, cpu]); tell(`${name}_${fps}_slow-${slow}_${innerWidth}x${innerHeight}x${devicePixelRatio}_js-${cpu}`);
    }
    said.dataset.end = 1; said.style.cssText = 'position:absolute;inset:0;margin:auto;width:max-content;height:max-content;padding:28px 44px;border-radius:26px;background:#24414d;font:700 25px/1.5 Nunito,sans-serif;white-space:pre-line';
    said.textContent = [T('Test finished, thank you!'), ...results.map(([n, f, s]) => T('{0}: {1} images a second', n, f) + ` (${s} ms)`), T('Press Back to return')].join('\n');
  }
  start().catch(e => { tell('failed_' + e.message); said.dataset.end = 1; said.textContent = T('The test could not run: {0}', e.message) + ' · ' + T('Press Back to return'); });
})();
