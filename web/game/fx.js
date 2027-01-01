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
  /* Fireworks of wool: a rocket on a thread, then a ring of knitted rays, behind the page. Each part is drawn once, and its whole
     way is given to the browser at the start: nothing is drawn again on the way. A canvas over the whole screen had to be sent
     again for every picture, which took a third of the smoothness of the count on a TV. */
  const sky = document.createElement('div'), rings = {}; sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true');
  // A picture w pixels wide around x, y = 0, for as long as its way lasts.
  function fly(img, w, frames, duration, delay = 0, layer = sky) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); c.style.cssText = `width:${w}px;height:${w * img.height / img.width}px;margin:${-w * img.height / img.width / 2}px 0 0 ${-w / 2}px;opacity:0`;
    layer.append(c); const a = c.animate(frames, { duration, delay, easing: 'linear' }); a.onfinish = a.oncancel = () => c.remove(); return c;
  }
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
  const trails = {};
  function trail(color) { // the thread behind a rocket, its pom-pom in front, pointing right
    if (trails[color]) return trails[color]; const c = trails[color] = document.createElement('canvas'), x = c.getContext('2d'); c.width = 240; c.height = 18;
    x.strokeStyle = color; x.lineWidth = 5; x.lineCap = 'round'; x.setLineDash([10, 10]); x.beginPath(); x.moveTo(4, 9); x.lineTo(226, 9); x.stroke(); x.drawImage(sprite('pom', color), 222, 0, 18, 18); return c;
  }
  function rocket(x, y, a, b, r, color, color2, wait = 0) {
    if (still.matches || sky.childElementCount > 46) return; // a firework that has started is never cut short: when the sky is full, new ones stay home
    if (!sky.isConnected) (document.getElementById('room') || document.body.firstChild).after(sky);
    const UP = 280, OPEN = 900, bend = (a - x) * .12, at = t => { t = 1 - (1 - t) ** 2; return [x + (a - x) * t + Math.sin(t * Math.PI) * bend, y + (b - y) * t]; }, long = Math.hypot(a - x, b - y);
    const up = Array.from({ length: 9 }, (_, i) => { const t = i / 8, [p, q] = at(t), [m, n] = at(Math.max(0, t - .5)), len = Math.max(1, Math.hypot(p - m, q - n)); return { transform: `translate(${p.toFixed(1)}px,${q.toFixed(1)}px) rotate(${Math.atan2(q - n, p - m).toFixed(3)}rad) scaleX(${(i ? len / 240 : .01).toFixed(3)}) translateX(-120px)`, opacity: 1, offset: t * UP / (UP + 150) }; });
    if (long > 1) fly(trail(color), 240, [...up, { ...up[8], opacity: 0, offset: 1 }], UP + 150, wait);
    const open = Array.from({ length: 13 }, (_, i) => { const v = i / 12, g = 1 - (1 - v) ** 4; return { transform: `translate(${a}px,${(b + v * v * 26).toFixed(1)}px) scale(${((.15 + .95 * g) / 1.1).toFixed(3)})`, opacity: v < .55 ? 1 : 1 - (v - .55) / .45 }; });
    fly(ring(color, color2), r * 2.6 * 1.1, open, OPEN, wait + UP);
  }
  // Stars around the golden letter of the count: one picture that opens above the page, where burst would wake the canvas of the whole screen.
  const near = document.createElement('div'); near.id = 'near'; near.setAttribute('aria-hidden', 'true'); document.body.append(near); let stars;
  function gleam(x, y) {
    if (still.matches) return;
    if (!stars) { stars = document.createElement('canvas'); stars.width = stars.height = 260; const g = stars.getContext('2d'); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + (i % 3) * .12, d = [112, 78, 98][i % 3], w = [22, 30, 18][i % 3]; g.save(); g.translate(130 + Math.cos(a) * d, 130 + Math.sin(a) * d); g.rotate(i * 1.3); g.drawImage(sprite('star', ['#ffdf5e', '#fff6c4', '#ffb800'][i % 3]), -w / 2, -w / 2, w, w); g.restore(); } }
    fly(stars, 260, Array.from({ length: 9 }, (_, i) => { const t = i / 8, out = 1 - (1 - t) ** 3; return { transform: `translate(${x}px,${(y + t * t * 30).toFixed(1)}px) rotate(${(out * .5).toFixed(3)}rad) scale(${(.2 + .8 * out).toFixed(3)})`, opacity: t < .5 ? 1 : 2 - 2 * t }; }), 850, 0, near);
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
  const clear = () => { bits = []; balls = []; document.querySelectorAll('.float,.flying,.thread').forEach(f => f.remove()); };
  return { sprite, ring, trail, rocket, gleam, toss, roll, clear, burst, confetti, cannon, at, float, mid, anim, shake, still };
})();
