// Moving bits that sit above the page: pom-poms, wool scraps, hearts, stars and floating labels.
const Fx = (() => {
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true');
  let bits = [], last = 0, on = false, dpr = 1;
  document.body.append(cv);
  const fit = () => { dpr = window.TANGLE_SERVER?.tv ? 1 : Math.min(2, devicePixelRatio || 1); /* a TV box has better things to do than fine edges */ cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  addEventListener('resize', fit); fit();
  const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  const sprites = {};
  function sprite(kind, color) {
    const k = kind + color; if (sprites[k]) return sprites[k];
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; x.translate(32, 32); x.fillStyle = x.strokeStyle = color; x.lineCap = 'round';
    if (kind === 'pom') { x.lineWidth = 3; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * rnd(22, 28), Math.sin(a) * rnd(22, 28)); x.stroke(); } x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); x.fillStyle = '#ffffff55'; x.beginPath(); x.arc(-7, -8, 7, 0, 7); x.fill(); }
    if (kind === 'scrap') { x.lineWidth = 8; x.beginPath(); x.moveTo(-24, 8); x.bezierCurveTo(-12, -22, 8, 24, 24, -8); x.stroke(); x.strokeStyle = '#ffffff66'; x.lineWidth = 2.5; x.setLineDash([3, 6]); x.stroke(); }
    if (kind === 'ball') { x.beginPath(); x.arc(0, 0, 27, 0, 7); x.fill(); x.save(); x.clip(); x.lineWidth = 3; for (const [c, dx, dy] of [['#00000030', 1.5, 1.5], ['#ffffff70', 0, 0]]) { x.strokeStyle = c; for (let i = -3; i < 4; i++) { x.beginPath(); x.arc(-34 + dx, i * 10 + dy, 40, -.9, .9); x.stroke(); x.beginPath(); x.arc(i * 10 + dx, 38 + dy, 34, 3.6, 5.8); x.stroke(); } } x.restore(); }
    if (kind === 'heart') { x.beginPath(); x.moveTo(0, 24); x.bezierCurveTo(-44, -6, -20, -36, 0, -12); x.bezierCurveTo(20, -36, 44, -6, 0, 24); x.fill(); }
    if (kind === 'star') { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 11 : 27; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
    return sprites[k] = c;
  }
  // A ball of wool on its way: thrown in an arc or rolled along the floor, with its thread behind it.
  let balls = [];
  const go = b => { if (still.matches) return b.done?.(); balls.push(b); if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } };
  const toss = (x, y, a, b, color, size, done) => go({ x, y, a, b, color, size, done, t: 0, ms: 620, up: 120 + Math.abs(b - y) * .25 });
  const roll = (x, y, a, b, color, size, done) => go({ x, y, a, b, color, size, done, t: 0, ms: 900, up: 0 });
  function drawBalls(dt) {
    balls = balls.filter(o => {
      o.t += dt * 1000 / o.ms; const t = Math.min(1, o.t), at = t => [o.x + (o.a - o.x) * t, o.y + (o.b - o.y) * t - Math.sin(Math.PI * t) * o.up];
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.strokeStyle = o.color; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (let i = 0, from = Math.max(0, t - .45); i <= 8; i++) g.lineTo(...at(from + (t - from) * i / 8)); g.stroke();
      const [x, y] = at(t), s = o.size * dpr / 64, r = t * 9 * Math.sign(o.a - o.x || 1);
      g.setTransform(Math.cos(r) * s, Math.sin(r) * s, -Math.sin(r) * s, Math.cos(r) * s, x * dpr, y * dpr); g.drawImage(sprite('ball', o.color), -32, -32);
      if (t < 1) return true;
      if (o.up) { bits.push(make(x, y, rnd(-2.2, -.9), rnd(160, 300), 'ball', o.color, { size: o.size, life: 1.5, drag: .3 })); burst(x, y, 6, [o.color, '#fffaf0'], ['scrap', 'pom'], .5); }
      o.done?.(); return false;
    });
  }
  /* Fireworks of wool: a rocket on a thread, then a ring of knitted rays. They have a canvas of their own behind the page,
     and each one is drawn once and then only grown, which a TV box can keep up with. */
  const sky = document.createElement('canvas'), h = sky.getContext('2d'); sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true'); let fires = [], lit = false; const rings = {};
  function ring(a, b) {
    const k = a + b; if (rings[k]) return rings[k];
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 320; x.translate(160, 160); x.lineCap = 'round';
    const G = x.createRadialGradient(0, 0, 0, 0, 0, 158); G.addColorStop(0, a + '77'); G.addColorStop(1, a + '00'); x.fillStyle = G; x.fillRect(-160, -160, 320, 320);
    for (const [n, R, col, w] of [[16, 124, a, 6], [10, 70, b, 5]]) for (let i = 0; i < n; i++) {
      const t = (i + (n === 10 ? .5 : 0)) / n * 6.283, r = R * (1 + (i % 2) * .12), [p, q] = [Math.cos(t), Math.sin(t)];
      x.strokeStyle = col; x.lineWidth = w; x.setLineDash([11, 10]); x.beginPath(); x.moveTo(p * 24, q * 24); x.lineTo(p * r, q * r); x.stroke(); x.setLineDash([]); x.drawImage(sprite('pom', col), p * r - w * 2.2, q * r - w * 2.2, w * 4.4, w * 4.4);
    }
    x.drawImage(sprite('star', '#fffaf0'), -24, -24, 48, 48); return rings[k] = c;
  }
  // From x, y up to a, b, where it opens to a radius of r after wait ms.
  function rocket(x, y, a, b, r, color, color2, wait = 0) {
    if (still.matches) return;
    fires.push({ x, y, a, b, r, color, img: ring(color, color2), t: -wait / 1000 }); if (fires.length > 14) fires.shift();
    if (!sky.isConnected) (document.getElementById('room') || document.body.firstChild).after(sky);
    if (!lit) { lit = true; sky.width = innerWidth * Math.min(dpr, 1.5); sky.height = innerHeight * Math.min(dpr, 1.5); sky.hidden = false; let was = performance.now(); const go = now => { const dt = Math.min(.05, (now - was) / 1000); was = now; blaze(dt); if (fires.length) requestAnimationFrame(go); else { lit = false; sky.hidden = true; } }; requestAnimationFrame(go); }
  }
  const settle = () => fires.forEach(o => { o.t = o.t < 0 ? 99 : o.t + .3; }); // a new word: the last one's fireworks go sooner
  function blaze(dt) {
    const k = sky.width / innerWidth, UP = .28, OPEN = .9; h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, sky.width, sky.height); h.setTransform(k, 0, 0, k, 0, 0);
    fires = fires.filter(o => {
      o.t += dt; if (o.t < 0) return true;
      const at = t => { t = 1 - (1 - t) ** 2; return [o.x + (o.a - o.x) * t + Math.sin(t * 3.14) * (o.a - o.x) * .12, o.y + (o.b - o.y) * t]; }, u = Math.min(1, o.t / UP);
      if (o.t < UP + .15) { h.globalAlpha = 1 - Math.max(0, o.t - UP) / .15; h.strokeStyle = o.color; h.lineWidth = 5; h.lineCap = 'round'; h.setLineDash([10, 10]); h.beginPath(); for (let i = 0; i <= 8; i++) h.lineTo(...at(Math.max(0, u - .6) + (u - Math.max(0, u - .6)) * i / 8)); h.stroke(); h.setLineDash([]); if (u < 1) { const [x, y] = at(u); h.drawImage(sprite('pom', o.color), x - 9, y - 9, 18, 18); } }
      if (o.t > UP) { const v = Math.min(1, (o.t - UP) / OPEN), g = 1 - (1 - v) ** 4, R = o.r * (.15 + .95 * g) * 1.3; h.globalAlpha = v < .55 ? 1 : 1 - (v - .55) / .45; h.drawImage(o.img, o.a - R, o.b - R + v * v * 26, R * 2, R * 2); }
      h.globalAlpha = 1; return o.t < UP + OPEN;
    });
  }
  function frame(now) {
    const dt = Math.min(.04, (now - last) / 1000); last = now;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    bits = bits.filter(b => (b.life -= dt) > 0 && b.y < innerHeight + 60);
    for (const b of bits) {
      b.vy += b.g * dt; b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt; b.x += (b.vx + Math.sin(now / 300 + b.ph) * b.sway) * dt; b.y += b.vy * dt; b.a += b.spin * dt;
      const s = b.size * Math.min(1, b.life * 4) * dpr, flip = b.kind === 'scrap' ? Math.cos(now / 160 + b.ph) : 1;
      g.setTransform(Math.cos(b.a) * s / 64, Math.sin(b.a) * s / 64, -Math.sin(b.a) * s / 64 * flip, Math.cos(b.a) * s / 64 * flip, b.x * dpr, b.y * dpr); g.drawImage(b.img, -32, -32);
    }
    drawBalls(dt);
    if (bits.length || balls.length) requestAnimationFrame(frame); else on = false;
  }
  function add(list) { if (still.matches) return; bits.push(...list); if (bits.length > 420) bits.splice(0, bits.length - 420); if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } }
  const make = (x, y, a, v, kind, color, o = {}) => ({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, kind, img: sprite(kind, color), size: rnd(14, 30), g: 900, drag: 1.2, sway: 0, a: rnd(0, 6), spin: rnd(-6, 6), life: rnd(.7, 1.3), ph: rnd(0, 6), ...o });
  const burst = (x, y, n = 14, colors = Art.wools, kinds = ['pom', 'scrap'], power = 1) => add(Array.from({ length: n }, () => make(x, y, rnd(0, 6.283), rnd(120, 520) * power, any(kinds), any(colors))));
  const confetti = (n = 140) => add(Array.from({ length: n }, () => make(rnd(0, innerWidth), rnd(-innerHeight * .7, -20), 1.57, rnd(40, 160), any(['pom', 'scrap', 'scrap', 'star']), any(Art.wools), { g: 130, drag: .5, sway: 50, life: rnd(4, 7), size: rnd(18, 36) })));
  const cannon = (side, n = 50) => add(Array.from({ length: n }, () => make(side < 0 ? -10 : innerWidth + 10, innerHeight * .85, side < 0 ? rnd(-1.35, -.7) : rnd(-2.44, -1.8), rnd(500, 1300), any(['pom', 'scrap', 'star']), any(Art.wools), { life: rnd(1.6, 3), size: rnd(18, 38) })));
  // A letter is measured by its felt square: its picture sheet would count as part of it.
  const mid = el => { const r = (el.matches('.board') ? el : el.querySelector('.drop') || el).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const at = (el, ...a) => el && burst(...mid(el), ...a);
  // A label or picture that floats up from a point and goes.
  function float(x, y, html, cls = '') {
    const d = document.createElement('div'); d.className = 'float ' + cls; d.innerHTML = html; d.style.left = x + 'px'; d.style.top = y + 'px'; d.setAttribute('aria-hidden', 'true');
    document.body.append(d); setTimeout(() => d.remove(), 1900);
  }
  function anim(el, frames, o) { if (el && !still.matches && el.animate) return el.animate(frames, { easing: 'cubic-bezier(.3,1.6,.5,1)', duration: 300, ...o }); }
  const shake = (el, px = 8) => anim(el, [0, -px, px, -px * .6, px * .5, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'linear' });
  const clear = () => { bits = []; balls = []; fires = []; document.querySelectorAll('.float,.flying,.thread').forEach(f => f.remove()); };
  return { rocket, settle, toss, roll, clear, burst, confetti, cannon, at, float, mid, anim, shake, still };
})();
