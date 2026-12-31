// A trial, only on the TV: the count's scene drawn by the graphics chip (WebGL) instead of the page, to see how many
// images a second this TV can really show. Settings → the smoothness test. It is loaded when asked for, never in a party.
// Second try (the first gave 33 at 1440, 55 at 1080, 60 at 720): what does not move is painted once and copied, and only the names use the costly drawing.
// Every figure goes to /health?fps=gl-…, beside the ones the game sends (gauge, in start.js).
(() => {
  const U = 1280, V = 720, secs = Number(window.GL_SECS) || 7; // the scene is laid out in these units, whatever its real size
  // name, height in pixels, how many pom-poms
  const stages = [['2-1440', 1440, 200], ['2-1080', 1080, 200], ['2-1080-600', 1080, 600], ['2-1080-heavy', 1080, 2000], ['2-900', 900, 200], ['2-900-600', 900, 600]];
  const box = document.createElement('div'), rule = document.createElement('style'), canvas = document.createElement('canvas'), said = document.createElement('p');
  box.id = 'gl'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#24414d;color:#fff'; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  said.style.cssText = 'position:absolute;left:28px;bottom:22px;margin:0;padding:8px 16px;border-radius:14px;background:#24414d;font:700 20px/1.3 Nunito,sans-serif';
  rule.textContent = 'body>*:not(#gl){display:none!important}'; // nothing of the page may cost anything meanwhile
  const key = Remote.key, tell = q => fetch('health?fps=gl-' + encodeURIComponent(q)).catch(() => {});
  let over = false, gl = null;
  function close() { if (over) return; over = true; Remote.key = key; gl?.getExtension('WEBGL_lose_context')?.loseContext(); box.remove(); rule.remove(); document.querySelector('#mixer [data-act=gltrial]')?.focus({ preventScroll: true }); }
  Remote.key = k => { if (k === 'back' || k === 'ok' && said.dataset.end) close(); return 'closed'; };
  document.head.append(rule); box.append(canvas, said); document.body.append(box); said.textContent = T('Preparing…');

  // The chip counts every pixel it paints, so the plain drawing does the least possible for each. The names go around their spool.
  const vs = around => `#version 300 es
  layout(location=0) in vec2 q; layout(location=1) in vec4 at; layout(location=2) in vec4 uv; layout(location=3) in vec4 tint; layout(location=4) in vec2 turn;
  uniform vec2 atlas; out highp vec2 p; out mediump vec4 c; ${around ? 'flat out highp vec4 r; flat out highp float t;' : ''}
  void main(){ float s=sin(turn.x),k=cos(turn.x); vec2 d=(q-.5)*at.zw; d=vec2(d.x*k-d.y*s,d.x*s+d.y*k)+at.xy; c=tint; ${around ? 'p=q; r=uv/atlas.xyxy; t=turn.y;' : 'p=(uv.xy+q*uv.zw)/atlas;'} gl_Position=vec4(d.x/${U / 2}.-1.,1.-d.y/${V / 2}.,0,1); }`;
  const plainFs = `#version 300 es
  precision mediump float; in highp vec2 p; in vec4 c; uniform sampler2D pic; out vec4 o; void main(){ o=texture(pic,p)*c; }`;
  const copyFs = `#version 300 es
  precision mediump float; in highp vec2 p; uniform sampler2D pic; out vec4 o; void main(){ o=texture(pic,p); }`;
  const nameFs = `#version 300 es
  precision highp float; in vec2 p; in mediump vec4 c; flat in vec4 r; flat in float t; uniform sampler2D pic; out vec4 o;
  void main(){ float a=asin(clamp(p.x*2.-1.,-.999,.999))+t; a=mod(a+3.14159265,6.2831853)-3.14159265; float x=a/3.14159265+.5; if(x<0.||x>1.) discard; o=textureGrad(pic,r.xy+vec2(x,p.y)*r.zw,dFdx(p)*r.zw,dFdy(p)*r.zw)*c; }`;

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
    const program = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return { p, size: gl.getUniformLocation(p, 'atlas') }; };
    const plain = program(vs(false), plainFs), copy = program(vs(false), copyFs), around = program(vs(true), nameFs);
    const texture = from => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); return t; };
    const roomPic = texture(room), all = texture(big); big.width = big.height = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const N = 14, most = 3000, data = new Float32Array(N * most), buffer = gl.createBuffer(); let n = 0; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [[1, 4, 0], [2, 4, 4], [3, 4, 8], [4, 2, 12]].forEach(([i, k, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, N * 4, o * 4); gl.vertexAttribDivisor(i, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const white = [1, 1, 1];
    // One piece: its middle, its size, which picture, its colour, how much it shows, its turn, and how far around a spool.
    const piece = (cx, cy, w, h, uv, c = white, a = 1, turn = 0, spin = 0) => { if (n >= most) return; const o = n++ * N; data[o] = cx; data[o + 1] = cy; data[o + 2] = w; data[o + 3] = h; data[o + 4] = uv[0]; data[o + 5] = uv[1]; data[o + 6] = uv[2]; data[o + 7] = uv[3]; data[o + 8] = c[0] * a; data[o + 9] = c[1] * a; data[o + 10] = c[2] * a; data[o + 11] = a; data[o + 12] = turn; data[o + 13] = spin; };
    const flush = (how, pic, w, h) => { if (!n) return; gl.useProgram(how.p); gl.bindTexture(gl.TEXTURE_2D, pic); gl.uniform2f(how.size, w, h); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * N); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); n = 0; };
    const roomAt = [0, 0, room.width, room.height];

    const tiles = Sprites['tiles-day'][2], tile = part('tiles-day', 'a').uv, signs = [...letters].map(l => part('tiles-day', l).uv);
    const poms = Object.keys(Sprites.bits[2]).filter(k => /^p\d$/.test(k)).map(k => part('bits', k).uv), bodies = cats.map(i => ['tail', 'body', 'head', 'tuft', 'nose', 'eyes'].filter(k => Sprites['cat' + i][2][k]).map(k => [k, part('cat' + i, k)]));
    const path = [0, 1, 5, 6, 10, 11, 15], at = i => [92 + (i % 4) * 72, 232 + (i >> 2) * 72], ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3, beat = .75;
    const seed = Float32Array.from({ length: 4000 * 3 }, () => Math.random());

    // The room, the board at rest and the empty frame: painted once for each size, then copied as they are.
    let still = null; const frame = gl.createFramebuffer();
    function paintStill(w, h) {
      if (still) gl.deleteTexture(still); still = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, still); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const s of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, s, gl.NEAREST); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, still, 0); gl.viewport(0, 0, w, h);
      piece(U / 2, V / 2, U, V, roomAt); flush(plain, roomPic, room.width, room.height); piece(200, 340, 340, 340, spot.tray4d);
      for (let i = 0; i < 16; i++) { const [x, y] = at(i); piece(x, y, 66, 66, tile); piece(x, y, 40 * signs[i][2] / signs[i][3], 40, signs[i]); }
      piece(1100, 340, 300, 340, spot.dot, [1, .98, .93], .92); piece(1100, 340, 330, 370, spot['cord-d']); flush(plain, all, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function scene(t, count) {
      gl.disable(gl.BLEND); piece(U / 2, V / 2, U, V, [0, canvas.height, canvas.width, -canvas.height]); flush(copy, still, canvas.width, canvas.height); gl.enable(gl.BLEND);
      // the board, its letters and the thread through a word
      const step = Math.floor(t / beat), since = t / beat - step;
      path.forEach((i, k) => { const p = since * 7 - k; if (p <= 0) return; const [x, y] = at(i), up = 1 + .12 * Math.sin(Math.min(1, p) * Math.PI), h = 40 * up; piece(x, y, 66 * up, 66 * up, tile, [1, .88, .5]); piece(x, y, h * signs[i][2] / signs[i][3], h, signs[i]); });
      for (let i = 0; i + 1 < path.length; i++) { const a = at(path[i]), b = at(path[i + 1]), k = Math.min(1, Math.max(0, since * 7 - i)); if (k) piece(a[0] + (b[0] - a[0]) * k / 2, a[1] + (b[1] - a[1]) * k / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) * k, 9, spot.dot, [.95, .42, .35], .9, Math.atan2(b[1] - a[1], b[0] - a[0])); }
      // the words found, in their cord frame
      for (let i = 0; i < 6; i++) { const w = step - i; if (w < 0) break; const o = spot['word' + w % words.length], k = i ? 1 : ease(since * 3); piece(1100, 215 + (i - 1 + k) * 50, 32 * o[2] / o[3] * (2 - k), 32 * (2 - k), o, white, i === 5 ? 1 - ease(since * 3) : k); }
      // four spools that grow, each with its label turning around it and its companion on top
      const later = [], tags = [];
      for (let i = 0; i < 4; i++) {
        const cx = 470 + i * 142, w = 122, low = 590, mine = k => 50 + ((Math.floor((k + 3 - i) / 4) * 26) % 250), hop = step % 4 === i ? since : 1, h = mine(step - 1) + (mine(step) - mine(step - 1)) * ease(hop * 2), top = low - h, spin = hop < 1 ? ease(hop) * Math.PI * 2 : 0;
        const rows = w * .8, wound = spot.spool; for (let y = 0; y < h; y += rows) { const k = Math.min(rows, h - y); piece(cx, low - y - k / 2, w, k + .6, [wound[0], wound[1] + wound[3] * (1 - k / rows), wound[2], wound[3] * k / rows], wool[i]); }
        piece(cx, low + 2, w * 1.12, w * .32, spot.foot); piece(cx, low - 30, w, 62, spot.tag);
        const o = spot['name' + i]; tags.push(() => piece(cx, low - 42, w, 20, o, white, 1, 0, spin)); const score = String(step * 3 + i * 7); [...score].forEach((d, j) => piece(cx + (j - (score.length - 1) / 2) * 17 * Math.cos(spin), low - 17, 19 * Math.abs(Math.cos(spin)), 30, spot['n' + d], white, Math.cos(spin) > 0 ? 1 : 0));
        later.push(() => {
        piece(cx, top, w * 1.12, w * .32, spot.rim);
        const jump = hop < .5 ? Math.sin(hop * 2 * Math.PI) * 34 : 0, breath = 1 + .015 * Math.sin(t * 3 + i), s = .98, left = cx - 60 * s, up = top - 141 * s - jump;
        for (const [k, p] of bodies[i]) { const [px, py, pw, ph] = p.at, sway = k === 'tail' ? .12 * Math.sin(t * 2.4 + i) : k === 'head' || k === 'eyes' || k === 'tuft' || k === 'nose' ? .03 * Math.sin(t * 1.7 + i) : 0, blink = k === 'eyes' && (t + i) % 3 < .12 ? .15 : 1; piece(left + (px + pw / 2) * s, up + (py + ph / 2) * s * breath, pw * s, ph * s * blink, p.uv, white, 1, sway); } });
      }
      flush(plain, all, W, H); tags.forEach(f => f()); flush(around, all, W, H); later.forEach(f => f());
      // fireworks of pom-poms: 25 to a burst, each with its own moment
      for (let i = 0; i < count; i++) {
        const b = Math.floor(i / 25), life = (t / 1.7 + b * .377) % 1, round = Math.floor(t / 1.7 + b * .377), r = (b * 31 + round * 17) % 3900 * 3, a = i % 25 / 25 * Math.PI * 2, far = (70 + 90 * seed[(i * 3) % 12000]) * ease(life), pom = 12 + 8 * seed[(i * 3 + 1) % 12000];
        piece(80 + seed[r] * 1120 + Math.cos(a) * far, 60 + seed[r + 1] * 330 + Math.sin(a) * far + life * life * 90, pom, pom, poms[(b + i % 2) % poms.length], white, life > .7 ? (1 - life) / .3 : 1, a + life * 3);
      }
      flush(plain, all, W, H);
    }

    const results = [];
    for (const [name, tall, count] of stages) {
      if (over) return; canvas.height = tall; canvas.width = tall * 16 / 9; paintStill(canvas.width, canvas.height); gl.viewport(0, 0, canvas.width, canvas.height); said.textContent = T('Smoothness test: {0} of {1}', results.length + 1, stages.length);
      const gaps = [], work = []; await new Promise(done => { let first = 0, was = 0; requestAnimationFrame(function frame(now) {
        if (over) return done(); first ||= now; const t = (now - first) / 1000; if (t > 1) { gaps.push(now - was); } was = now; // the first second only warms up
        const a = performance.now(); scene(t + 3, count); if (t > 1) work.push(performance.now() - a);
        t < secs + 1 ? requestAnimationFrame(frame) : done(); }); });
      if (over || !gaps.length) return; const mean = l => l.reduce((a, b) => a + b, 0) / l.length, fps = Math.round(1000 / mean(gaps)), slow = Math.round(gaps.sort((a, b) => a - b)[Math.floor(gaps.length * .95)]), cpu = mean(work).toFixed(1), good = Math.round(gaps.filter(g => g < 20).length / gaps.length * 100);
      if (gl.isContextLost()) throw Error('the graphics chip gave up at ' + name);
      if (gl.getError()) throw Error('drawing error at ' + name);
      results.push([name, fps, slow, cpu]); tell(`${name}_${fps}_slow-${slow}_${innerWidth}x${innerHeight}x${devicePixelRatio}_js-${cpu}_ontime-${good}`);
    }
    said.dataset.end = 1; said.style.cssText = 'position:absolute;inset:0;margin:auto;width:max-content;height:max-content;padding:28px 44px;border-radius:26px;background:#24414d;font:700 25px/1.5 Nunito,sans-serif;white-space:pre-line';
    said.textContent = [T('Test finished, thank you!'), ...results.map(([n, f, s]) => T('{0}: {1} images a second', n, f) + ` (${s} ms)`), T('Press Back to return')].join('\n');
  }
  start().catch(e => { tell('failed_' + e.message); said.dataset.end = 1; said.textContent = T('The test could not run: {0}', e.message) + ' · ' + T('Press Back to return'); });
})();
