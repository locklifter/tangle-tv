// The game's drawing, on the graphics chip with PixiJS (pixi.min.js). Loaded when a drawn screen opens. Three floors:
//   Knit.paint   paints one piece on a canvas: felt, seams, writing, a drawing of art.js. It is the look.
//   Knit.open    a stage over the page: pieces painted once at their real size into big pictures (sheets), then only moved by the chip.
//   the pieces   button, panel, title, sewn writing, companion, spool, board, fireworks. Each one is made by the stage.
// What the real TV taught us (2026-12-31): full sharpness holds 60 if the picture behind is copied without mixing, pieces come from few
// sheets, one sheet at a time, and nothing is painted again while it moves. Real buttons, see-through, lie over the drawn ones:
// the remote, a finger and a screen reader use those.
const Knit = (() => {
  const SIZE = 2048, asked = new Map(), TAU = Math.PI * 2, calm = Fx.still, css = n => { const d = document.body.dataset, id = `${d.scene}|${d.place}|${document.body.className.includes('tvbox')}|${n}`; if (!asked.has(id)) asked.set(id, getComputedStyle(document.body).getPropertyValue(n).trim()); return asked.get(id); }, day = () => document.body.dataset.scene === 'day', hexes = new Map();
  const hex = c => { if (!hexes.has(c)) { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; hexes.set(c, r << 16 | g << 8 | b); } return hexes.get(c); };
  const bezier = (a, b, c, d) => { const f = (p, q, t) => ((1 - 3 * q + 3 * p) * t + 3 * q - 6 * p) * t * t + 3 * p * t; return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 18; i++) { if (f(a, c, t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } return f(b, d, t); }; };
  // The same ways of moving as in the styles: spring passes its goal a little and comes back.
  const eases = { line: t => t, in: t => t * t, out: t => 1 - (1 - t) ** 3, sine: t => (1 - Math.cos(Math.PI * t)) / 2, up: t => Math.sin(t * Math.PI / 2), spring: bezier(.3, 1.3, .5, 1), bounce: bezier(.3, 1.7, .5, 1), soft: bezier(.25, .1, .25, 1) };

  /* ---------- Painting a piece ---------- */
  const pictures = new Map();
  const picture = n => { if (!pictures.has(n)) { const im = new Image(), p = { im, ready: new Promise((ok, no) => { im.onload = () => ok(im); im.onerror = () => { pictures.delete(n); no(Error('picture ' + n)); }; }) }; im.src = n + '.webp'; pictures.set(n, p); } return pictures.get(n); };
  const need = (...names) => Promise.all(names.flat().map(n => picture(n).ready)), im = n => picture(n).im;
  const sheetsIn = markup => [...new Set([...markup.matchAll(/href="([^"]+)\.webp"/g)].map(m => m[1]))];
  const shape = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // A cloth that repeats: its picture is brought to this size once, then laid dot for dot, which costs a slow processor far less.
  const bolts = new Map(), weave = (g, name, x, y, size) => {
    const i = im(name), k = Math.hypot(g.getTransform().a, g.getTransform().b), w = Math.max(1, Math.round(size * k)), h = Math.max(1, Math.round(w * i.naturalHeight / i.naturalWidth)), id = `${name}|${w}`; let c = bolts.get(id);
    if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; const b = c.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(i, 0, 0, w, h); if (bolts.size > 23) bolts.delete(bolts.keys().next().value); bolts.set(id, c); }
    const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix([size / w, 0, 0, size / w, x, y])); return p;
  };
  const multiply = (g, draw) => { g.save(); g.globalCompositeOperation = 'multiply'; draw(); g.restore(); };
  const felt = (g, x, y, w, h, r, color, size = 200) => { shape(g, x, y, w, h, r); g.fillStyle = color; g.fill(); if (size) multiply(g, () => { g.fillStyle = weave(g, 'felt', x, y, size); g.fill(); }); };
  const shadow = (g, color, dy, blur, draw) => { const k = g.getTransform().a; g.save(); g.shadowColor = color; g.shadowOffsetY = dy * k; g.shadowBlur = blur * k; draw(); g.restore(); };
  const seam = (g, x, y, w, h, r, color, line, inset, dash = line < 3 ? [line * 3, line * 2] : [line * 2, line]) => { const i = inset + line / 2; shape(g, x + i, y + i, w - 2 * i, h - 2 * i, Math.max(0, r - i)); g.save(); g.strokeStyle = color; g.lineWidth = line; const long = 2 * (w + h - 4 * i) - (8 - TAU) * Math.max(0, Math.min(r - i, (h - 2 * i) / 2)), n = Math.max(1, Math.round(long / (dash[0] + dash[1]))), z = long / n / (dash[0] + dash[1]); g.setLineDash(dash.map(d => d * z)); g.stroke(); g.restore(); };
  const font = (size, kind = 'round') => kind === 'round' ? `400 ${size}px ${css('--round')}` : `${kind} ${size}px Nunito, system-ui, sans-serif`;
  const measure = (text, f) => { const g = document.createElement('canvas').getContext('2d'); g.font = f; return g.measureText(text).width; };
  // A letter in the middle of its tile. One with an accent is a little lower and flatter, so that the accent stays on the tile. The page does the same: `pop` and `.chip s`.
  const letter = (g, l, x, y, f, color) => { const high = /\p{L}/u.test(l) && l !== 'Ç' && l.normalize('NFD').length > l.length; if (!high) return write(g, l, x, y, f, color); const size = parseFloat(f.split(' ')[1]); g.save(); g.translate(x, y + .08 * size); g.scale(.92, .8); write(g, l, 0, 0, f, color); g.restore(); };
  const write = (g, text, x, y, f, color, { align = 'center', under, glow } = {}) => { g.save(); g.font = f; g.textAlign = align; g.textBaseline = 'alphabetic'; const m = g.measureText('Hx'), size = parseFloat(f.split(' ')[1]), base = y + ((m.fontBoundingBoxAscent ?? size * .9) - (m.fontBoundingBoxDescent ?? size * .25)) / 2; if (glow) for (const b of [5, 10, 16]) shadow(g, glow, 0, b, () => { g.fillStyle = glow; g.fillText(text, x, base); }); if (under) { g.fillStyle = under[0]; g.fillText(text, x, base + under[1]); } g.fillStyle = color; g.fillText(text, x, base); g.restore(); };
  const lines = (text, f, wide) => { const out = []; for (const w of text.split(' ')) { const t = out.length ? out.at(-1) + ' ' + w : w; if (out.length && measure(t, f) <= wide) out[out.length - 1] = t; else out.push(w); } return out; };
  // A picture whose corners stay and whose sides repeat, as border-image does. cut: its border in the picture, line: on the page.
  function frame(g, name, cut, line, x, y, w, h) {
    const p = im(name), S = p.naturalWidth, mid = S - 2 * cut, side = (x0, y0, long, turn) => { const n = Math.max(1, Math.round(long / (mid * line / cut))), one = long / n; g.save(); g.translate(x0, y0); g.rotate(turn); for (let i = 0; i < n; i++) g.drawImage(p, cut, 0, mid, cut, i * one - .15, 0, one + .3, line); g.restore(); };
    const turned = (x0, y0, long, sx) => { const n = Math.max(1, Math.round(long / (mid * line / cut))), one = long / n; for (let i = 0; i < n; i++) g.drawImage(p, sx, cut, cut, mid, x0, y0 + i * one - .15, line, one + .3); }, flat = (x0, y0, long, sy) => { const n = Math.max(1, Math.round(long / (mid * line / cut))), one = long / n; for (let i = 0; i < n; i++) g.drawImage(p, cut, sy, mid, cut, x0 + i * one - .15, y0, one + .3, line); };
    flat(x + line, y, w - 2 * line, 0); flat(x + line, y + h - line, w - 2 * line, S - cut); turned(x, y + line, h - 2 * line, 0); turned(x + w - line, y + line, h - 2 * line, S - cut);
    for (const [a, b, c, d] of [[x, y, 0, 0], [x + w - line, y, S - cut, 0], [x, y + h - line, 0, S - cut], [x + w - line, y + h - line, S - cut, S - cut]]) g.drawImage(p, c, d, cut, cut, a, b, line, line);
  }
  // A drawing of art.js, from its text: nothing of it has to be on the page. skip: classes left out.
  const dress = { ground: { fill: '#3a2050', a: .2 }, drop: { fill: '#3a2050', a: .3 }, ring: { fill: '#ffcb4559', stroke: '#ffb52e', line: .075 }, spark: { fill: '#fff6c4', stroke: '#e39a1d', line: .015 }, string: { fill: 'none', stroke: '#fff6e4', line: 8, cap: 'round' }, twisted: { fill: 'none', stroke: '#d9c3a4', line: 3, dash: '4 7', cap: 'round' } };
  const read = markup => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); t.innerHTML = markup; return t; };
  // hook: for a drawing that is on the page, what its styles do to a part: false leaves it out, { m, a, fill } moves, fades or fills it.
  function each(node, m, see, skip = [], hook, clips = [], fade = 1) {
    if (node.nodeType !== 1 || skip.some(c => node.classList.contains(c)) || ['defs', 'clipPath'].includes(node.tagName)) return; const own1 = hook?.(node); if (own1 === false) return; if (own1?.a !== undefined) fade *= own1.a; const n = a => parseFloat(node.getAttribute(a)) || 0, tag = node.tagName; let t = m;
    const own = node.transform?.baseVal; if (own?.numberOfItems) for (let i = 0; i < own.numberOfItems; i++) { const o = own.getItem(i).matrix; t = t.multiply(new DOMMatrix([o.a, o.b, o.c, o.d, o.e, o.f])); } if (own1?.m) t = t.multiply(own1.m);
    const byId = v => node.ownerSVGElement?.querySelector(v.match(/#[\w-]+/)[0]), cut = node.getAttribute('clip-path'); if (cut) clips = [...clips, [t, byId(cut).firstElementChild.getAttribute('d')]]; const tell = see; see = clips.length || fade < 1 ? p => tell({ ...p, clips: p.clips || clips, fade: p.fade ?? fade }) : tell;
    if (tag === 'g') { for (const c of node.children) each(c, t, tell, skip, hook, clips, fade); return; }
    if (tag === 'svg') { const v = (node.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), p = node.querySelector('image'); if (p && v.length === 4) see({ m: t, box: [n('x'), n('y'), n('width'), n('height')], draw: (g, [x, y, w, h]) => g.drawImage(im(p.getAttribute('href').slice(0, -5)), ...v, x, y, w, h) }); else for (const c of node.children) each(c, t, tell, skip, hook, clips, fade); return; }
    if (tag === 'image') return see({ m: t, box: [n('x'), n('y'), n('width'), n('height')], draw: (g, [x, y, w, h]) => g.drawImage(im(node.getAttribute('href').slice(0, -5)), x, y, w, h) });
    const d = dress[node.classList[1]] || dress[node.classList[0]] || {}, fill = own1?.fill || d.fill || node.getAttribute('fill') || '#000', stroke = d.stroke || node.getAttribute('stroke'), line = d.line || n('stroke-width') || 1; let box, path;
    if (tag === 'rect') { box = [n('x'), n('y'), n('width'), n('height')]; path = g => shape(g, ...box, n('rx')); } else if (tag === 'ellipse' || tag === 'circle') { const rx = n('rx') || n('r'), ry = n('ry') || n('r'); box = [n('cx') - rx, n('cy') - ry, 2 * rx, 2 * ry]; path = g => { g.beginPath(); g.ellipse(n('cx'), n('cy'), rx, ry, 0, 0, TAU); }; } else if (tag === 'path') { const P = new Path2D(node.getAttribute('d')); box = [0, 0, 64, 64]; path = () => P; } else return;
    see({ m: t, box, draw: g => { const P = path(g); g.globalAlpha *= d.a ?? (+node.getAttribute('opacity') || 1); g.lineWidth = line; g.lineCap = d.cap || node.getAttribute('stroke-linecap') || 'butt'; g.lineJoin = node.getAttribute('stroke-linejoin') || 'miter'; g.setLineDash((d.dash || node.getAttribute('stroke-dasharray') || '').split(/[\s,]+/).filter(Boolean).map(Number)); if (fill.startsWith('url') && byId(fill)) { const [x, y, w, h] = box, G = g.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w / 2); for (const q of byId(fill).children) { const o = q.getAttribute('stop-opacity'), c = hex(q.getAttribute('stop-color')); G.addColorStop(+q.getAttribute('offset') || 0, `rgba(${c >> 16},${c >> 8 & 255},${c & 255},${o ?? 1})`); } g.fillStyle = G; g.fill(); } else if (fill !== 'none' && !fill.startsWith('url')) { g.fillStyle = fill; P ? g.fill(P) : g.fill(); } if (stroke && stroke !== 'none') { g.strokeStyle = stroke; P ? g.stroke(P) : g.stroke(); } } });
  }
  // Everything a list of drawings covers, and how to paint it, k page units to one of its own.
  function art(nodes, k = 1, skip, hook) {
    const all = []; for (const n of nodes) if (n) each(n, new DOMMatrix([k, 0, 0, k, 0, 0]), s => all.push(s), skip, hook); if (!all.length) return null; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const { m, box: [x, y, w, h] } of all) for (const [p, q] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { const X = m.a * p + m.c * q + m.e, Y = m.b * p + m.d * q + m.f; a = Math.min(a, X); b = Math.min(b, Y); c = Math.max(c, X); d = Math.max(d, Y); }
    return { box: [a, b, c - a, d - b], paint: g => { for (const s of all) { g.save(); if (s.fade < 1) g.globalAlpha = s.fade; for (const [c, d] of s.clips || []) { const b = g.getTransform(); g.transform(c.a, c.b, c.c, c.d, c.e, c.f); g.clip(new Path2D(d)); g.setTransform(b); } g.transform(s.m.a, s.m.b, s.m.c, s.m.d, s.m.e, s.m.f); s.draw(g, s.box); g.restore(); } } };
  }
  // Thread of a spool, w wide and h long, in a colour or one of the shop's.
  const ROUND = [[0, '#1a0a3e99'], [.11, '#1a0a3e33'], [.24, '#1a0a3e00'], [.24, '#ffffff00'], [.33, '#ffffff44'], [.45, '#ffffff00'], [.45, '#1a0a3e00'], [.66, '#1a0a3e22'], [.91, '#1a0a3e88'], [.965, '#1a0a3e00'], [.965, '#ffd9a000'], [.98, '#ffd9a044'], [1, '#ffd9a044']], SKINS = ['', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold'];
  function thread(g, w, h, c, skin = 0) {
    const all = (style, mode = 'source-over') => { g.globalCompositeOperation = mode; g.fillStyle = style; g.fillRect(0, 0, w, h); }, side = g.createLinearGradient(0, 0, w, 0); for (const [t, s] of ROUND) side.addColorStop(t, s);
    if (skin < 3) { all(`color-mix(in oklab, ${c}, #fff 20%)`); all(weave(g, 'spool', 0, 0, w), 'multiply'); } if (skin) all(weave(g, SKINS[skin], 0, 0, w)); all(side);
  }
  const linen = (g, w, h, c) => { g.drawImage(im('tag'), 0, 0, w, h); g.save(); g.scale(w / 400, h / 250); g.strokeStyle = `color-mix(in oklab, ${c}, #33245e 25%)`; g.lineWidth = 4; g.lineCap = 'round'; g.setLineDash([12, 7]); g.stroke(new Path2D('M13 15Q200 40 387 15V219Q200 244 13 219Z')); g.restore(); };
  // The words of an element of the page, where the page put them, in its own letters: the styles lay out, the canvas paints.
  function words(el, x0 = 0, y0 = 0) {
    const all = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange(); while (walk.nextNode()) { const n = walk.currentNode, s = getComputedStyle(n.parentNode); if (s.visibility === 'hidden' || n.parentNode.closest('.sr')) continue; for (const w of n.data.matchAll(/\S+/g)) { range.setStart(n, w.index); range.setEnd(n, w.index + w[0].length); const r = range.getBoundingClientRect(); if (r.width) all.push({ text: s.textTransform === 'uppercase' ? w[0].toUpperCase() : w[0], x: r.left - x0, y: r.top - y0, w: r.width, h: r.height, font: `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, color: s.color, line: s.webkitTextStrokeColor !== s.color && parseFloat(s.webkitTextStrokeWidth) || 0, edge: s.webkitTextStrokeColor, glow: s.textShadow === 'none' ? [] : [...s.textShadow.matchAll(/(rgba?\([^)]*\)|color\([^)]*\)) (\S+)px (\S+)px (\S+)px/g)].map(m => [m[1], +m[3], +m[4]]) }); } }
    return g => { const k = g.getTransform().a; g.save(); g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; for (const t of all) { g.font = t.font; const m = g.measureText(t.text), up = m.fontBoundingBoxAscent, at = t.y + (t.h - up - m.fontBoundingBoxDescent) / 2 + up; for (const [c, dy, blur] of t.glow) { g.shadowColor = c; g.shadowOffsetY = dy * k; g.shadowBlur = blur * k; g.fillStyle = t.color; g.fillText(t.text, t.x, at); } g.shadowColor = 'transparent'; if (t.line) { g.strokeStyle = t.edge; g.lineWidth = t.line; g.strokeText(t.text, t.x, at); } g.fillStyle = t.color; g.fillText(t.text, t.x, at); } g.restore(); };
  }
  const paint = { words, shape, felt, shadow, seam, write, letter, lines, frame, art, read, weave, multiply, font, measure, im };

  /* ---------- The stage ---------- */
  // A canvas painted by the processor or by the chip: which is faster, sending included, depends on the device (on a TV, by far). Each kind of work
  // tries both a few times and keeps the better one. spent: milliseconds of painting, for the reports.
  const spent = { ms: 0, n: 0 }, ways = {}, TRIES = { piece: 4, back: 2 }, way = work => ways[work] ||= { now: 0, two: [0, 1].map(soft => { const c = document.createElement('canvas'); return { c, g: null, soft, ms: 0, dots: 0, n: 0 }; }) }, next = work => { const w = way(work), [a, b] = w.two; return w.best || (b.n <= a.n ? b : a); };
  function brush(work, dots, t = next(work)) {
    const w = way(work), [a, b] = w.two, rate = t => t.ms / t.dots, t0 = performance.now(); t.g ||= t.c.getContext('2d', t.soft ? { willReadFrequently: true } : undefined);
    return { c: t.c, g: t.g, trying: !w.best, done() { const ms = performance.now() - t0; spent.ms += ms; spent.n++; if (w.best) return; if (t.n++) { t.ms += ms; t.dots += dots + 4e3; } if (Math.min(a.n, b.n) >= TRIES[work]) { w.best = rate(a) < rate(b) ? a : b; const lost = w.best === a ? b : a; lost.c.width = lost.c.height = 1; } } }; // the first try of each also pays for its start, so it does not count
  }
  const chosen = () => Object.entries(ways).map(([k, w]) => `${k}-${w.two.map(t => t.dots ? (t.ms / t.dots * 1e5).toFixed(1) : 'x').join('-')}`).join('_'); // ms for 100,000 dots, by the chip and by the processor
  // A stage that is closed waits here with its pieces, for the next screen of the same size.
  let spare = null, age = 0; // age: one more each time the kept pieces are let go
  let loading = null;
  const load = () => loading ||= new Promise((ok, no) => { if (window.PIXI) return ok(); const s = document.createElement('script'); s.src = 'pixi.min.js'; s.onload = ok; s.onerror = () => { loading = null; no(Error('pixi.min.js')); }; document.head.append(s); });
  // The picture behind everything covers the whole screen: it is copied as it is, with nothing to mix.
  const COPY = { vertex: 'attribute vec2 aPosition; attribute vec2 aUV; varying highp vec2 vUV; uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix; void main() { gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); vUV = aUV; }', fragment: 'precision mediump float; uniform sampler2D uTexture; varying highp vec2 vUV; void main() { gl_FragColor = vec4(texture2D(uTexture, vUV).rgb, 1.0); }' };
  const FADE = { ...COPY, fragment: 'precision mediump float; uniform sampler2D uTexture; uniform float uMix; varying highp vec2 vUV; void main() { gl_FragColor = vec4(texture2D(uTexture, vUV).rgb * uMix, uMix); }' };
  // holder: a box of the page that the stage fills. lost: called if the screen drops its graphics; the stage must then be opened again.
  async function open(holder, { lost } = {}) {
    await load(); await document.fonts.ready; const P = window.PIXI, W = holder.clientWidth, H = holder.clientHeight, k = Math.min(3, devicePixelRatio || 1);
    if (spare) { const s = spare; spare = null; if (s.W === W && s.H === H && s.k === k && !s.lost()) return s.again(holder, lost); s.end(); }
    const app = new P.Application(), ui = document.createElement('div');
    await app.init({ width: W, height: H, resolution: k, antialias: false, preference: 'webgl', powerPreference: 'high-performance', autoStart: false, eventMode: 'none', gcActive: false, background: css('--halo') || '#e4f2e2' }); app.renderer.limits.maxBatchableTextures = 1;
    const gl = app.renderer.gl, tex = app.renderer.texture, snap = v => Math.round(v * k) / k, keeps = name => !/^(panel|said|name|row|sign)/.test(name); app.canvas.className = 'knit'; app.canvas.setAttribute('aria-hidden', 'true'); ui.className = 'knitui'; holder.append(app.canvas, ui);
    let over = false, resting = false; app.canvas.addEventListener('webglcontextlost', () => { if (over) return; if (resting) S.end(); else lost?.(); });

    /* Time: a list of movements and of things to do later. Nothing runs, and nothing is drawn, while nothing moves. */
    let now = 0, was = 0, asked = 0, alarm = 0, dirty = true, moves = [], later = [], seen = null, turn = 0; // turn: one more each time the stage is cleared
    const wake = () => { if (over || resting || asked) return; clearTimeout(alarm); asked = requestAnimationFrame(tick); }, draw = () => { dirty = true; wake(); };
    const dozing = () => document.body.classList.contains('dozing'), eye = new MutationObserver(wake); eye.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    function tick(t) {
      asked = 0; if (over || resting) return; const mine = turn, gap = was ? t - was : 0, start = performance.now(); now += gap > 250 ? 16 : gap; was = t; const doze = dozing(); // after a pause, such as another app in front, it goes on from where it was
      if (later.some(w => w.at <= now)) { const due = later.filter(w => w.at <= now); later = later.filter(w => w.at > now); for (const w of due) { w.f(); dirty = true; if (mine !== turn) return wake(); } }
      let busy = false; for (const m of moves) { if (m.over) continue; if (m.idle && doze) { m.at += gap; continue; } busy = true; let v = (now - m.at) / m.ms; if (v < 0) continue; if (m.loop) { v %= m.back ? 2 : 1; if (v > 1) v = 2 - v; } else if (v >= 1) { v = 1; m.over = true; } m.f(m.ease(v)); dirty = true; if (m.over) m.done?.(); if (over) return; if (mine !== turn) return wake(); }
      if (moves.some(m => m.over)) moves = moves.filter(m => !m.over);
      if (dirty) { dirty = false; app.render(); seen?.(t, performance.now() - start); }
      if (busy || moves.length && !doze || dirty) wake(); else { was = 0; seen?.(0); if (later.length) alarm = setTimeout(() => { was = performance.now() - 16; now = Math.max(now, Math.min(...later.map(w => w.at))); wake(); }, Math.max(0, Math.min(...later.map(w => w.at)) - now)); }
    }
    const after = (ms, f) => { const w = { at: now + ms, f }; later.push(w); wake(); return () => { later = later.filter(x => x !== w); }; };
    // f is given how far the movement is, from 0 to 1. loop: for ever, back: and back again. idle: stops when a phone dozes off.
    function run(ms, f, { ease = 'out', wait = 0, loop, back, idle, done } = {}) { if (calm.matches) { if (!loop) { f(1); done?.(); } draw(); return { stop() {} }; } const m = { at: now + wait, ms, f, ease: eases[ease] || ease, loop, back, idle, done, stop() { m.over = true; } }; moves.push(m); wake(); return m; }
    // Takes something from where it is to { x, y, alpha, rotation, scale… }. A new movement of the same thing replaces the one before.
    const get = (o, p) => p === 'scale' ? o.scale.x : p === 'wide' ? o.scale.x : p === 'high' ? o.scale.y : o[p], set = (o, p, v) => { if (p === 'scale') o.scale.set(v); else if (p === 'wide') o.scale.x = v; else if (p === 'high') o.scale.y = v; else o[p] = v; };
    function to(o, goal, ms, opt = {}) { o.ways ||= {}; let from = null, m = null; const list = Object.entries(goal); m = run(ms, v => { if (o.destroyed) return; from ||= list.map(([p]) => get(o, p)); list.forEach(([p, b], i) => { if (!m || o.ways[p] === m) set(o, p, from[i] + (b - from[i]) * v); }); opt.each?.(); }, opt); if (m.ms) for (const [p] of list) { o.ways[p] = m; } return m; }

    /* The sheets: pieces side by side on big pictures. A piece is painted at its size on this screen and sent once. */
    // Two sets: pieces that come back from screen to screen are kept, with their sheets; what belongs to one screen goes with it.
    const store = () => ({ pages: [], pieces: new Map(), byName: new Map(), x: 0, y: 0, tall: 0, now: null }), empty = s => { for (const p of s.pages) { p.unload(); p.destroy(); } for (const t of s.pieces.values()) t.destroy(); }, where = name => keeps(name) ? kept : brief; let kept = store(), brief = store(), painted = 0; // painted: how many pieces so far. None should be added while things move: each one holds up an image or two on a TV
    const page = (w, h, set = brief) => { const s = new P.TextureSource({ width: w / k, height: h / k, resolution: k, autoGarbageCollect: false }); tex.initSource(s); set.pages.push(s); return s; };
    const send = (s, c, px, py) => { painted++; tex.bindSource(s, 0); tex._activateLocation(0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); tex._premultiplyAlpha = true; gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, c); };
    const spot = (q, w, h, own) => { if (own || w + 4 > SIZE || h + 4 > SIZE) return [page(w, h, q), 0, 0]; if (q.x + w + 4 > SIZE) { q.x = 0; q.y += q.tall + 2; q.tall = 0; } if (!q.now || q.y + h + 4 > SIZE) { q.now = page(SIZE, SIZE, q); q.x = q.y = q.tall = 0; } const at = [q.now, q.x + 2, q.y + 2]; q.x += w + 4; q.tall = Math.max(q.tall, h + 4); return at; };
    const one = new Uint8Array(4), settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); // waits until the chip has done all it was asked
    const tile = (s, px, py, w, h, ax, ay) => new P.Texture({ source: s, frame: new P.Rectangle(px / k, py / k, w / k, h / k), defaultAnchor: { x: ax, y: ay } });
    // name: kept under it. box: what is painted, [x, y, w, h] around the point the piece is held by. Its edges fall on whole dots, so it is sharp when it rests.
    function piece(name, [bx, by, bw, bh], paints, own) {
      if (warming && !where(name).pieces.has(`${day()}${name}|${Math.round(bx * 4)}|${Math.round(bw * 4)}|${Math.round(bh * 4)}`)) { if (keeps(name)) warming.push(() => piece(name, [bx, by, bw, bh], paints, own)); return blank; }
      const set = where(name); name = `${day()}${name}|${Math.round(bx * 4)}|${Math.round(bw * 4)}|${Math.round(bh * 4)}`; const had = set.pieces.get(name); if (had) return had; const x0 = Math.floor(bx * k + .01), y0 = Math.floor(by * k + .01), w = Math.max(1, Math.ceil((bx + bw) * k - .01) - x0), h = Math.max(1, Math.ceil((by + bh) * k - .01) - y0); const b = brush('piece', w * h), { c, g } = b; c.width = w; c.height = h;
      g.imageSmoothingQuality = 'high'; g.setTransform(k, 0, 0, k, -x0, -y0); paints(g); const [s, px, py] = spot(set, w, h, own); send(s, c, px, py); if (b.trying) settle(); b.done(); const t = tile(s, px, py, w, h, -x0 / w, -y0 / h); set.pieces.set(name, t); return t;
    }
    // By name alone, for pieces whose size takes long to work out.
    const known = (name, make) => { const id = day() + name, had = kept.byName.get(id); if (had) return had; const t = make(); if (t && !warming) kept.byName.set(id, t); return t; };
    // A canvas that is already painted, dot for dot; ox, oy: the point it is held by, in dots.
    const raw = (name, c, ox = c.width / 2, oy = c.height / 2) => { const set = where(name), had = set.pieces.get(name); if (had) return had; const [s, px, py] = spot(set, c.width, c.height); send(s, c, px, py); const t = tile(s, px, py, c.width, c.height, ox / c.width, oy / c.height); set.pieces.set(name, t); return t; };
    const pic = (parent, t, px = 0, py = 0, tint) => { const o = new P.Sprite({ texture: t, x: px, y: py }); if (tint !== undefined) o.tint = tint; parent.addChild(o); return o; }, face = (o, t) => { o.texture = t; o.anchor.copyFrom(t.defaultAnchor); };
    const group = (parent, px = 0, py = 0) => parent.addChild(new P.Container({ x: px, y: py }));

    /* The place things are put in: the drawing and, over it, the page's own buttons. */
    let warming = null, ahead = 0, root = null, rear = null, rears = new Map(), off = []; const slowly = new Set(), walls = new Map(), wallStore = { pages: [], pieces: new Map() }; // walls: pictures behind that come back, the last used at the end
    function clear() { turn++; warming = null; slowly.clear(); wallStore.pages = wallStore.pages.filter(s => { if ([...walls.values()].includes(s)) return true; s.unload(); s.destroy(); return false; }); /* those left half done */ for (const f of off) f(); off = []; moves = []; later = []; ui.replaceChildren(); root?.box.destroy({ children: true }); rears.forEach(r => r.destroy()); rears.clear(); rear = null; for (const [key, s] of walls) { if (walls.size <= 5) break; walls.delete(key); wallStore.pages.splice(wallStore.pages.indexOf(s), 1); s.unload(); s.destroy(); } empty(brief); brief = store(); if (kept.pages.reduce((n, p) => n + p.pixelWidth * p.pixelHeight, 0) > 10 * SIZE * SIZE) { age++; empty(kept); kept = store(); puffs = null; } root = S.root = { box: new P.Container(), ui }; app.stage.addChild(root.box); draw(); }
    // What does not move, painted once behind everything. A screen that changes paints several, each under its name, and turns to them later.
    const sheetOn = (s, y0 = 0, y1 = H, glsl = COPY) => new P.Mesh({ geometry: new P.MeshGeometry({ positions: new Float32Array([0, y0, W, y0, W, y1, 0, y1]), uvs: new Float32Array([0, y0 / H, 1, y0 / H, 1, y1 / H, 0, y1 / H]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) }), shader: P.Shader.from({ gl: glsl, resources: { uTexture: s, mixing: { uMix: { value: 1, type: 'f32' } } } }) });
    function back(paints, name = '', by = undefined, same = '') { // by: a way of painting, from Knit.next. same: the picture is kept under this key and not painted again
      const key = same && `${day()}|${same}`, had = walls.get(key); if (key && had) { walls.delete(key); walls.set(key, had); return warming ? undefined : hang(had, name); } if (warming) { // out of sight, in bands: a whole screen at once would hold up what one is looking at
        if (!key || slowly.has(key)) return; slowly.add(key); const w = Math.round(W * k), h = Math.round(H * k), n = 12; let s = null; for (let i = 0; i < n; i++) { const y0 = Math.round(h * i / n), y1 = Math.round(h * (i + 1) / n); warming.push(() => { s ||= page(w, h, wallStore); const { c, g } = brush('back', w * (y1 - y0), by); c.width = w; c.height = y1 - y0; g.imageSmoothingQuality = 'high'; g.setTransform(k, 0, 0, k, 0, -y0); paints(g, W, H); send(s, c, 0, y0); c.width = c.height = 1; if (i === n - 1) walls.set(key, s); }); } return;
      }
      const w = Math.round(W * k), h = Math.round(H * k), b = brush('back', w * h, by), { c, g } = b; c.width = w; c.height = h; g.imageSmoothingQuality = 'high'; g.setTransform(k, 0, 0, k, 0, 0); paints(g, W, H); const s = page(w, h, key ? wallStore : brief); send(s, c, 0, 0); if (b.trying) settle(); b.done(); c.width = c.height = 1; if (key) walls.set(key, s); if (name !== null) hang(s, name);
    }
    function hang(s, name) {
      const old = rears.get(name); if (old) { if (rear === old) rear = null; old.destroy(); const i = brief.pages.indexOf(old.sheet); if (i >= 0) { brief.pages.splice(i, 1); old.sheet.unload(); old.sheet.destroy(); } } const m = sheetOn(s); m.sheet = s; m.blendMode = 'none'; m.visible = false; rears.set(name, m); app.stage.addChildAt(m, 0); if (!rear) turnTo(name); draw();
    }
    // Gets the next screen ready while this one is looked at: f makes it out of sight, and what it lacks is then painted little by little.
    const blank = new P.Texture({ source: P.Texture.EMPTY.source, defaultAnchor: { x: .5, y: .5 } });
    function warm(f) {
      const was = { root, moves, later, off }, jobs = [], mine = turn, at = { box: new P.Container(), ui: document.createElement('div') }; root = S.root = at; moves = []; later = []; off = []; warming = jobs; // f cannot wait for anything: all it does is undone right after
      try { f(at); } catch (e) { console.warn('warm', e); } finally { warming = null; for (const g of off) g(); at.box.destroy({ children: true }); ({ root, moves, later, off } = was); S.root = root; }
      return drain(jobs, () => mine === turn);
    }
    // A few thousandths of a second in each image, so that what moves goes on moving.
    const drain = (jobs, wanted) => new Promise(ok => { const next = () => { if (over || resting || !wanted()) return ok(false); const t = performance.now(), n = painted; while (jobs.length && performance.now() - t < 4) jobs.shift()(); ahead += painted - n; if (!jobs.length) return ok(true); requestAnimationFrame(next); }; requestAnimationFrame(next); });
    // The same for a screen that is made step by step: from here on nothing is painted, until all of it is, little by little.
    const aside = wanted => { const jobs = warming = []; return { job: f => jobs.push(f), done: () => { warming = null; return drain(jobs, wanted); } }; };
    // Turns to another picture, at once or, in ms, as one fades into the other.
    function turnTo(name, ms = 0) {
      const next = rears.get(name), was = rear; if (!next || next === was) return; rear = next; next.visible = true; if (!was || !ms || calm.matches) { if (was) was.visible = false; draw(); return; }
      const veil = sheetOn(next.sheet, 0, H, FADE); next.visible = false; app.stage.addChildAt(veil, app.stage.getChildIndex(was) + 1); veil.shader.resources.mixing.uniforms.uMix = 0; run(ms, v => { veil.shader.resources.mixing.uniforms.uMix = v; }, { ease: 'sine', done: () => { veil.destroy(); was.visible = false; rear.visible = true; } });
    }
    // The same picture again, over what has been drawn so far, between y0 and y1: a list slides under it.
    function cover(at, y0, y1) { const o = sheetOn(rear.sheet, y0, y1); o.blendMode = 'none'; at.box.addChild(o); draw(); }
    const lay = (el, x, y, w, h) => { el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; return el; }, on = (el, type, f, o) => el.addEventListener(type, f, o);

    /* ---------- Buttons ---------- */
    // kind: hot, line, leave, label (a small cloth one). Its left top corner at x, y. icon: a drawing of art.js, 64 by 64.
    const looks = (kind, size) => ({
      hot: { c: '#f0437f', felt: 220, ink: '#fff', lip: .3 * size, e: '#8f1748', sh: ['#1b0f4488', .5 * size, .7 * size], top: '#ff9dbf', seam: ['#ffe1ec', 2.5, 5], under: ['#8f1748', .06 * size], f: 'round' },
      line: day() ? { c: '#bfe3d6', ink: '#1d434d', lip: .26 * size, e: '#7fb8a4', f: 900 } : { c: '#8f7ae0', ink: '#fff', lip: .26 * size, e: '#4a3a9c', f: 900 },
      leave: day() ? { c: '#fffaf0d9', ink: '#234c56', rim: ['#7f9ea3', 2.5], f: 900 } : { c: '#2b2058cc', ink: '#e6dcff', rim: ['#a392e0', 2.5], f: 900 },
      label: { c: '#fff4df', felt: 160, ink: '#23465a', r: 10, lip: 4, e: '#cdb48f', sh: ['#3a2a5540', 6, 7], seam: ['#f0705a', 2, 3], f: 800 },
      tool: day() ? { c: '#fffaf0', felt: 200, ink: '#1d434d', r: 20, lip: 5, e: '#c9b48a', rim: ['#fff', 2], f: 800 } : { c: '#5a4699', felt: 200, ink: '#fff6e6', r: 20, lip: 5, e: '#1a1238', rim: ['#8a72d6', 2], f: 800 },
      gold: { c: '#ffd45c', felt: 200, ink: '#24414d', lip: .3 * size, e: '#b06f08', rim: ['#fff', 4] },
    })[kind];
    function button(at, { x, y, w, h, text = '', icon, kind = 'line', size = 18, act, name = text, data = {}, el = null, flip = false }) { // el: a button that is already on the page; see also `takes`. flip: its icon after the words
      const mine = !el;
      const box = group(at.box, snap(x + w / 2), snap(y + h / 2)), own = looks(kind, size), id = `b|${kind}|${w}|${h}|${size}|${text}|${icon ? icon.length + icon.slice(-60) : ''}|${day()}`; if (mine) { el = lay(document.createElement('button'), x, y, w, h); el.type = 'button'; el.textContent = text; el.setAttribute('aria-label', name); Object.assign(el.dataset, data); at.ui.append(el); } let dark = false, down = false;
      const paints = (look, lit) => { const r = look.r ?? own.r ?? 999, l = look.lip || 0, m = 14 + (look.sh ? look.sh[1] + look.sh[2] : 0), all = [-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m], X = -w / 2, Y = -h / 2, suffix = (lit ? 'g' : '') + (dark ? 'x' : ''), grey = g => { if (!dark) return; const d = g.getImageData(0, 0, g.canvas.width, g.canvas.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const v = .213 * a[i] + .715 * a[i + 1] + .072 * a[i + 2]; for (let j = 0; j < 3; j++) a[i + j] = (a[i + j] * .3 + v * .7) * .9; } g.putImageData(d, 0, 0); };
        return [l ? piece(id + 'u' + suffix, all, g => { if (look.sh) shadow(g, look.sh[0], look.sh[1], look.sh[2], () => { shape(g, X, Y, w, h, r); g.fillStyle = look.e; g.fill(); }); shape(g, X, Y + l, w, h, r); g.fillStyle = look.e; g.fill(); grey(g); }) : null,
          piece(id + 'f' + suffix, [X - 1, Y - 1, w + 2, h + 2], g => { felt(g, X, Y, w, h, r, look.c, look.felt || 0); if (look.top) { g.save(); shape(g, X, Y, w, h, r); g.clip(); g.beginPath(); g.rect(X - 9, Y - 9, w + 18, h + 18); const d = .12 * size, R = Math.min(r, h / 2); g.moveTo(X + R, Y + d); g.arcTo(X, Y + d, X, Y + d + h, R); g.arcTo(X, Y + d + h, X + w, Y + d + h, R); g.arcTo(X + w, Y + d + h, X + w, Y + d, R); g.arcTo(X + w, Y + d, X, Y + d, R); g.closePath(); g.fillStyle = look.top; g.fill('evenodd'); g.restore(); }
            if (look.seam) seam(g, X, Y, w, h, r === 999 ? h / 2 : r, ...look.seam); if (look.rim) { const q = look.rim[1]; shape(g, X + q / 2, Y + q / 2, w - q, h - q, r); g.strokeStyle = look.rim[0]; g.lineWidth = q; g.stroke(); }
            const f = font(size, own.f), long = text ? measure(text, f) : 0, s = icon ? kind === 'tool' ? h * .6 : Math.min(h * .66, 30) : 0, left = -(long + s + (s && long ? 8 : 0)) / 2; if (icon) { const a = art([...read(icon).children], s / 64); g.save(); g.translate(flip ? left + long + 8 : left, -s / 2); a?.paint(g); g.restore(); } if (text) write(g, text, left + (flip ? 0 : s + (s ? 8 : 0)), -(look.lip || 0) * .1, f, look.ink, { align: 'left', under: look.under }); grey(g); })]; };
      if (window.Remote) { const g = looks('gold', size); paints({ ...g, lip: g.lip || 4 }, true); } // the remote may come here at any moment
      const low = pic(box, P.Texture.EMPTY), top = pic(box, P.Texture.EMPTY), lit = () => document.activeElement === el && (window.Remote || el.matches(':focus-visible')); let was = '';
      const show = () => { if (box.destroyed) return; const gold = lit() && !dark, key = gold + '|' + dark; if (key !== was) { was = key; const look = gold ? looks('gold', size) : own, [a, b] = paints(gold ? { ...look, lip: look.lip || 4 } : look, gold); low.visible = !!a; if (a) face(low, a); face(top, b); } const sink = Math.max(3, (own.lip || 0) - 1); top.y = down ? sink : 0; if (!own.lip) low.y = 0; draw(); };
      const takes = it => { el = it; for (const [t, v] of [['pointerdown', 1], ['pointerup', 0], ['pointercancel', 0], ['pointerleave', 0]]) on(el, t, () => { down = !!v && !dark; if (!box.destroyed) show(); }); for (const t of ['focus', 'blur']) on(el, t, () => { if (!box.destroyed) show(); });
      on(el, 'click', e => { if (!e.detail) { down = true; show(); after(90, () => { down = false; if (!box.destroyed) show(); }); } act?.(el); }); show(); }; takes(el);
      return { el, box, takes, off(v) { dark = el.disabled = !!v; show(); } };
    }

    /* ---------- Cloth ---------- */
    // The same in a piece that moves (panel) and in the picture behind (paint.card, paint.title).
    const panel = (at, x, y, w, h, inside) => pic(at.box, piece(`panel|${w}|${h}|${day()}|${inside ? panel.n = (panel.n || 0) + 1 : ''}`, [-20, -20, w + 40, h + 70], g => { card(g, 0, 0, w, h); inside?.(g); }), snap(x), snap(y));
    // Writing in thread (sew.js), one letter at a time, so that a number that changes costs nothing. It is held by its middle.
    function sewn(parent, x, y, size, c, { label = true, family = css('--round') } = {}) {
      const box = group(parent, x, y), th = Sew.threadOn(c, label), px = size * k; let all = [], said = null;
      const one = l => { if (warming) { warming.push(() => one(l)); return [blank, 9]; } const d = Sew.letter(l, family, px, k, th); return [raw(`s|${l}|${px.toFixed(1)}|${th.map(Math.round)}`, d.c, d.pad, d.c.height / 2), d.step]; };
      return { box, get text() { return said; }, ready(letters) { for (const l of new Set(letters)) one(l); }, set(text, hop) { text = String(text); if (text === said) return; said = text; const set = [...text].map(one), long = set.reduce((n, [, step]) => n + step, 0); let at = -long / 2; set.forEach(([t, step], i) => { const o = all[i] ||= pic(box, t); face(o, t); o.visible = true; o.x = Math.round(at) / k; at += step; }); all.slice(set.length).forEach(o => { o.visible = false; }); if (hop && !calm.matches) { box.scale.set(1.35); to(box, { scale: 1 }, 300, { ease: 'out' }); } draw(); } };
    }

    // Writing in an ordinary letter, one piece a letter, so that words nobody knows yet cost nothing. size in the font; left end at x, middle of the line at y.
    function type(parent, x, y, f, color, { align = 'left' } = {}) {
      const box = group(parent, x, y), tint = hex(color), size = parseFloat(f.match(/([\d.]+)px/)[1]), all = []; let long = 0;
      const one = l => { const id = `t|${f}|${l}`, w = measure(l, f); return [piece(id, [-size * .2, -size * .8, w + size * .4, size * 1.6], g => write2(g, l, f)), w]; };
      return { box, get w() { return long; }, ready(letters) { for (const l of new Set(letters)) one(l); }, set(text) { const set = [...String(text)].map(one); long = set.reduce((n, [, w]) => n + w, 0); let at = align === 'left' ? 0 : align === 'right' ? -long : -long / 2; set.forEach(([t, w], i) => { const o = all[i] ||= pic(box, t, 0, 0, tint); face(o, t); o.visible = true; o.x = snap(at); at += w; }); all.slice(set.length).forEach(o => { o.visible = false; }); draw(); } };
    }
    const write2 = (g, l, f) => { g.font = f; g.textBaseline = 'alphabetic'; const m = g.measureText('Hx'); g.fillStyle = '#fff'; g.fillText(l, 0, (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2); };
    // A thread that runs along a way, its end catching up with its head. way(0 to 1) gives [x, y].
    function strand(parent, name, color, way, ms = 620) {
      if (calm.matches) return; const t = piece('strand|' + name, [0, -7, 24, 14], g => { g.lineCap = 'butt'; for (const [c, w] of [['#1a0a3e66', 9], [color, 6], ['#ffffff70', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 0); g.stroke(); } }), N = 22, points = Array.from({ length: N }, () => { const [x, y] = way(0); return { x, y }; }), rope = new P.MeshRope({ texture: t, points, textureScale: 0 }); rope.visible = false; parent.addChild(rope);
      run(ms, v => { rope.visible = true; const head = Math.min(1, v / .55), tail = Math.max(0, (v - .55) / .45); points.forEach((p, i) => { [p.x, p.y] = way(tail + (head - tail) * i / (N - 1)); }); }, { ease: 'soft', done: () => rope.destroy() });
    }

    /* ---------- Companions ---------- */
    // Held by the feet, w wide (its drawing is 120 by 140). look and wins: as in Art.cat.
    const stageRun = run;
    function cat(parent, x, y, w, { i = 0, look = null, mood = 'idle', wins = 0, live = true, moods = [], paws = false } = {}) { // moods: those it will have, painted now. paws: it may clap
      const u = w / 120, id = `c|${i}|${w}|${look || ''}|${wins}|`, top = read(Art.cat(i, 'idle', wins, look)).firstElementChild, kid = (e, c) => [...e.children].find(n => n.classList.contains(c)), bob = kid(top, 'bob'), tail = kid(bob, 'tail'), head = kid(bob, 'head'), parts = [...bob.children], t = parts.indexOf(tail), h = parts.indexOf(head), heads = [...head.children], first = heads.findIndex(n => n.classList.contains('m')), last = heads.findLastIndex(n => n.classList.contains('m'));
      const part = (name, nodes, px, py, skip) => { return known(id + name, () => { const a = art(nodes, u, skip); return a && piece(id + name, [a.box[0] - px * u, a.box[1] - py * u, a.box[2], a.box[3]], g => { g.translate(-px * u, -py * u); a.paint(g); }); }); }, put = (to, t) => t && pic(to, t);
      const run = (ms, f, o = {}) => { const go = stageRun(ms, v => { if (all.destroyed) go?.stop(); else f(v); }, { ...o, done: o.done && (() => { if (!all.destroyed) o.done(); }) }); return go; }; // it may leave before its movements end
      const all = group(parent, snap(x), snap(y)), hold = (to, px, py, qx, qy) => group(to, (px - qx) * u, (py - qy) * u); put(all, part('ground', [kid(top, 'ground')], 60, 138)); const jump = group(all), body = hold(jump, 60, 134, 60, 138);
      put(body, part('back', parts.slice(0, t), 60, 134)); const wag = hold(body, 84, 130, 60, 134); put(wag, part('tail', [tail], 84, 130)); put(body, part('body', parts.slice(t + 1, h), 60, 134)); const nod = hold(body, 60, 96, 60, 134); put(nod, part('head', heads.slice(0, first), 60, 96));
      const look1 = hold(nod, 60, 66, 60, 96), eyes = pic(look1, P.Texture.EMPTY), rest = pic(look1, P.Texture.EMPTY); put(nod, part('over', heads.slice(last + 1), 60, 96)); const crown = kid(bob, 'hat'); if (crown) put(nod, part('crown', [crown], 60, 96, ['twinkle', 'halo']));
      const hands = paws && !calm.matches ? [...kid(bob, 'paws').children].map((n, j) => { const a = art([...n.children], u), t = a && piece(`paw|${i}|${w}|${j}`, a.box, a.paint), o = t && pic(body, t); if (o) o.visible = false; return o; }) : []; let clapping = null;
      const me = { box: all, i, mood: '', jump }; let calmTo = null;
      me.clap = ms => { clapping?.stop(); clapping = run(170, v => hands.forEach((o, j) => { const s = j ? -1 : 1; o.visible = true; o.position.set((60 - s * (22 - 13 * v) - 60) * u, (104 - 7 * v - 134) * u); o.rotation = s * (16 + 8 * v) * Math.PI / 180; }), { loop: true, back: true, ease: 'in' }); after(ms, () => { clapping.stop(); if (!all.destroyed) for (const o of hands) o.visible = false; draw(); }); };
      me.jolt = (far = 5) => run(520, v => { jump.x = Math.sin(v * TAU * 2.5) * far * u * (1 - v); }, { ease: 'line', done: () => { jump.x = 0; } });
      const eye = [look1.x, look1.y]; let gone = ''; me.gaze = (a, b) => { const key = a.toFixed(1) + b.toFixed(1); if (key === gone || calm.matches) return; gone = key; to(look1, { x: eye[0] + a * 2.6 * u, y: eye[1] + b * 1.8 * u }, 140); }; // looks that way: a, b from -1 to 1
      me.tilt = (a, ms) => run(ms, v => { jump.rotation = a * Math.min(1, v * 6, (1 - v) * 6); }, { ease: 'line', done: () => { jump.rotation = 0; } });
      me.sink = () => run(520, v => { const q = Math.sin(v * Math.PI); jump.scale.set(1 + .08 * q, 1 - .14 * q); }, { ease: 'line', done: () => jump.scale.set(1) });
      const faces = m => { const e = heads.find(n => n.classList.contains('m-' + m)) || heads[first], lids = [...e.children].find(n => n.classList.contains('lids')); return [lids && part('eyes', [lids], 60, 66), part('m' + m, [...e.children], 60, 66, ['lids'])]; }; moods.forEach(faces);
      me.feel = (m, ms) => { if (ms) { calmTo?.(); const was = calmTo ? me.home : me.mood; me.home = was; calmTo = after(ms, () => { calmTo = null; if (!all.destroyed) me.feel(was); }); } if (m === me.mood) return; me.mood = m; const [a, b] = faces(m); eyes.visible = !!a; if (a) face(eyes, a); rest.visible = !!b; if (b) face(rest, b); draw(); };
      me.hop = (far = 16) => { if (calm.matches) return; run(500, v => { const p = v < .35 ? v / .35 : v < .7 ? 1 - (v - .35) / .35 : 0, s = v < .35 ? p : v < .7 ? p - (1 - p) : -(1 - (v - .7) / .3); jump.y = -far * eases.up(p); jump.scale.set(1 - .02 * p + (s < 0 ? -.04 * s : 0), 1 + .04 * p + (s < 0 ? .05 * s : 0)); }, { ease: 'line', done: () => { jump.y = 0; jump.scale.set(1); } }); };
      if (live && !calm.matches) { // never two companions in step
        const o = { loop: true, back: true, idle: true, ease: 'sine' }, late = i * 311 % 1300; run(1300, v => body.scale.set(1 + .015 * v, 1 - .025 * v), { ...o, wait: -late }); run(1100, v => { wag.rotation = .157 * v; }, { ...o, wait: -late }); run(2600, v => { nod.rotation = .0436 * (2 * v - 1); }, { ...o, wait: -late }); run(4300, v => { eyes.scale.y = v > .95 ? Math.max(.08, Math.abs(1 - (v - .95) / .025)) : 1; }, { loop: true, idle: true, ease: 'line', wait: -late * 3 });
      }
      me.feel(mood); return me;
    }

    /* ---------- Spools ---------- */
    // Sizes in em, as in the styles: 9.5 wide, its foot on y. set(h): how full it is, from 0 to 1; that adds up to `range`.
    // plan: a screen laid out by its styles gives the places itself, in page units, down from the top of the spool: { w, low, range, long, tag: [y, w, h], sum, name, count: [y, size], riders: [{ x, y, w, i, look, wins }], won: [y, size, number, from, one more to come] }.
    function spool(parent, x, y, em, { c = '#63c5b5', skin = 0, name = '', who = null, low = 8.9, range = 4.6, metal = skin === 4 ? '-gold' : '', letters = '', digits = '0123456789', gild = false, moods, paws, plan } = {}) { // letters: those of the small line under the name. gild: it may turn to gold
      const E = v => v * em, n = plan || { w: E(9.5), low: E(low), range: E(range), tag: [E(1.85), E(9.5) * .81, E(5.57)], sum: [E(3.45), E(2)], name: [E(5.05), E(Math.min(1.45, 11.3 / Math.max(1, [...name].length)))], count: [E(6.35), E(.95)], riders: who ? [{ x: 0, y: E(.38), w: E(6.8), ...who }] : [] }, w = n.w, inner = w * .83, over = E(1.58), full = (n.long || n.low + n.range) - over, all = group(parent, snap(x), snap(y)), id = `sp|${em}|${Math.round(w)}|${c}|${skin}|${Math.round(full)}|`; let base = n.low, more = n.range;
      pic(all, piece(`shade|${em}|${Math.round(w)}`, [-w * .6, -E(1.4), w * 1.24, E(2)], g => { const r = w * .6; g.translate(w * .02, -E(.4)); g.scale(1, E(.95) / r); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, '#0a0420b0'); f.addColorStop(.6, '#0a042066'); f.addColorStop(1, '#0a042000'); g.fillStyle = f; g.fillRect(-r, -r, 2 * r, 2 * r); }));
      // The whole thread is painted once; only as much of it as the spool holds is shown.
      const lift = group(all), wound = s => piece(s === 4 ? `sp|${Math.round(inner)}|${Math.round(full)}|gold` : `${id}wool${s}`, [-inner / 2, 0, inner, full], g => { g.translate(-inner / 2, 0); thread(g, inner, full, c, s); }), whole = wound(skin), shown = t => { const q = new P.Texture({ source: t.source, frame: t.frame.clone(), defaultAnchor: t.defaultAnchor, dynamic: true }); off.push(() => q.destroy()); return q; }, wool = pic(lift, shown(whole), 0, E(.7));
      const wood = (n, h) => piece(`${n}|${em}|${Math.round(w)}`, [-w * .52, 0, w * 1.04, E(h)], g => g.drawImage(im(n), -w * .52, 0, w * 1.04, E(h))), rim = pic(lift, wood('rim' + metal, 2.3), 0, -E(.4)); pic(lift, piece(id + 'tag', [-n.tag[1] / 2, 0, n.tag[1], n.tag[2]], g => { g.translate(-n.tag[1] / 2, 0); linen(g, n.tag[1], n.tag[2], c); }), 0, n.tag[0]);
      const sum = sewn(lift, 0, n.sum[0], n.sum[1], c), label = sewn(lift, 0, n.name[0], n.name[1], c), count = sewn(lift, 0, n.count[0], n.count[1], c); label.set(name); sum.ready(digits); count.ready(letters && digits + letters);
      const head = Math.min(4, n.won?.[2] || 0), size = n.won?.[1], won = group(lift, 0, n.won?.[0] || 0); for (let i = 0; i < head; i++) pic(won, piece(`scs|${size}`, [-size / 2, -size * .55, size, size * 1.15], g => shadow(g, '#0005', size * .06, size * .06, () => g.drawImage(im('sceptre'), im('sceptre').naturalWidth * 10 / 110, im('sceptre').naturalHeight * 4 / 244, im('sceptre').naturalWidth * 90 / 110, im('sceptre').naturalHeight * 96 / 244, -size * .47, -size / 2, size * .94, size)))); const rowed = (n, of) => won.children.forEach((o, i) => { o.visible = i < n; o.x = (i - (n - 1) / 2) * size * 1.02; }); rowed(n.won?.[4] && n.won[2] <= 4 ? head - 1 : head);
      const riders = n.riders.map(r => cat(lift, r.x, r.y, r.w, { moods, paws, ...r })), foot = pic(all, wood('foot' + metal, 2.2), 0, -E(2.2)); let gold = null; if (gild) gold = [skin === 3 ? null : wound(4), wood('rim-gold', 2.3), wood('foot-gold', 2.2)];
      const me = { box: all, lift, cat: riders[0], cats: riders, h: 0, get high() { return base + me.h * more; }, top: () => all.y + lift.y };
      const place = h => { me.h = h; const high = base + h * more; lift.y = -high; wool.scale.x = .88 + .12 * h; wool.texture.frame.height = Math.max(1, Math.min(full, high - over)); wool.texture.update(); wool.anchor.y = 0; if (head) won.alpha = Math.max(0, Math.min(1, (h - (n.won[3] ?? 0)) * 30)); };
      me.set = (h, ms = 0, opt) => { me.goal = h; me.go?.stop?.(); if (!ms || calm.matches) { place(h); draw(); return; } const a = me.h; me.go = run(ms, v => place(a + (h - a) * v), { ease: 'spring', ...opt }); }; me.say = (n, hop) => sum.set(n, hop); me.words = t => count.set(t);
      // The screen has changed: another place, and another height for the same filling.
      me.move = (px, py, low, range, sc, ms = 450) => { const b = base, r = more; if (n.won) n.won[3] = sc; to(all, { x: snap(px), y: snap(py) }, ms, { ease: 'sine' }); me.go?.stop?.(); run(ms, v => { base = b + (low - b) * v; more = r + (range - r) * v; place(me.h); }, { ease: 'sine' }); };
      me.add = () => rowed(head); me.gild = () => { if (!gold) return; if (gold[0]) { wool.texture = shown(gold[0]); } face(rim, gold[1]); face(foot, gold[2]); place(me.h); draw(); }; place(0); return me;
    }

    /* ---------- The board ---------- */
    // Its left top corner at x, y, w wide, n letters a side. At rest it is one piece; letters that are on lie over it.
    function board(parent, x, y, w, { n = 4, letters, gold = -1, loose = false }) { // loose: one plays on it, so each letter can move by itself
      const u = w / (n + .36), all = group(parent, snap(x + .18 * u), snap(y + .18 * u)), id = `bd|${Math.round(w)}|${letters.join('')}|${gold}|${day()}|${Art.skinned()}|`, each1 = `bt|${Math.round(w / n)}|${Art.skinned()}|`, mid = i => [(i % n + .5) * u, (Math.floor(i / n) + .5) * u], say = l => l === 'qu' ? 'Qu' : l.toUpperCase();
      const nodes = s => [...read(s).children], drop = (px, py) => `<rect class="drop" x="${px - .44}" y="${py - .4}" width=".88" height=".9" rx=".24"/>`, still = Art.tray(n) + letters.map((l, i) => { const p = i % n + .5, q = Math.floor(i / n) + .5; return drop(p, q) + `<g class="t">${Art.tile(i, p, q - .01)}</g>`; }).join('') + (loose ? '' : letters.map((l, i) => Art.glyph(say(l), i % n + .5, Math.floor(i / n) + .49)).join(''));
      pic(all, piece(loose ? `bd|${w.toFixed(1)}|${n}|bare|${Art.skinned()}` : id + 'rest', [-.27 * u, -.27 * u, (n + .54) * u, (n + .54) * u], g => art(nodes(still), u, ['lit']).paint(g)));
      const grey = group(all), under = group(all), rings = group(all), strand = group(all), over = group(all), gone = group(all), free = loose ? group(all) : null, lit = new Map(), cords = [], glyphs = [], tileOf = i => known(each1 + 'on', () => { const a = art(nodes(Art.tile(i, 0, 0)), u, ['plain']); return piece(each1 + 'on', a.box, a.paint); }), glyphOf = i => known(`${each1}g${letters[i]}`, () => { const a = art(nodes(Art.glyph(say(letters[i]), 0, 0)), u, ['plain']); return piece(`${each1}g${letters[i]}`, a.box, a.paint); }); let path = [], tipAt = null;
      if (gold >= 0) { const [p, q] = mid(gold); if (!loose) { const a = art(nodes(Art.glyph(say(letters[gold]), 0, 0)), u); pic(over, piece(`${each1}g${letters[gold]}`, a.box, a.paint), p, q - .01 * u); } pic(rings, piece(each1 + 'gold', [-.6 * u, -.6 * u, 1.3 * u, 1.3 * u], g => art(nodes('<rect class="ring" x="-.43" y="-.44" width=".86" height=".86" rx=".24"/><path class="spark" d="M.34 -.48q.03 .13 .16 .16q-.13 .03 -.16 .16q-.03 -.13 -.16 -.16q.13 -.03 .16 -.16z"/>'), u).paint(g)), p, q); }
      if (loose) for (let i = 0; i < letters.length; i++) { const [p, q] = mid(i); glyphs.push(pic(free, glyphOf(i), p, q - .01 * u)); }
      const cell = i => { if (!lit.has(i)) { const [p, q] = mid(i); lit.set(i, loose ? [pic(under, tileOf(i), p, q + .02 * u)] : [pic(under, tileOf(i), p, q + .02 * u), pic(over, glyphOf(i), p, q + .02 * u)]); } return lit.get(i); }, whole = i => loose ? [...cell(i), glyphs[i]] : cell(i);
      const cord = (name, sheet) => { const [a, b, c, d, ...from] = Sprites[sheet][2][name]; return piece(`y|${sheet}|${name}|${Math.round(w)}`, [a * u, b * u, c * u, d * u], g => g.drawImage(im(sheet), ...from, a * u, b * u, c * u, d * u)); };
      const laid = path => { const [sheet, kind] = Art.cord(path.length); return path.slice(1).map((c, j) => { const a = mid(path[j]), b = mid(c); return [a, Math.atan2(b[1] - a[1], b[0] - a[0]), cord(kind + (a[0] !== b[0] && a[1] !== b[1] ? 2 : 1), sheet), 1]; }); };
      function string() { // the thread on its way through the letters, its end following the finger
        const [sheet, kind] = Art.cord(path.length), list = laid(path);
        if (tipAt && path.length) { const a = mid(path.at(-1)), dx = tipAt[0] - a[0], dy = tipAt[1] - a[1], long = Math.min(1, Math.hypot(dx, dy) / u); list.push([a, Math.atan2(dy, dx), cord(kind + 1, sheet), long], [tipAt, 0, cord(kind + 't', sheet), 1]); }
        list.forEach(([a, turn, t, long], j) => { const o = cords[j] ||= pic(strand, t); face(o, t); o.visible = true; o.position.set(...a); o.rotation = turn; o.scale.x = long; }); cords.slice(list.length).forEach(o => { o.visible = false; });
      }
      for (let i = 0; i < letters.length; i++) for (const o of cell(i)) o.visible = false; if (loose) cell(0); for (const m of [3, 4, 5, 6, 7]) { const [sheet, kind] = Art.cord(m); for (const e of [1, 2, 't']) cord(kind + e, sheet); }
      const run = (ms, f, o = {}) => stageRun(ms, v => { if (!all.destroyed) f(v); }, { ...o, done: o.done && (() => { if (!all.destroyed) o.done(); }) }); // the board may be gone before its movements are
      const me = { box: all, u, get path() { return path; }, get sheets() { return sheetsIn(still + Art.tile(0, 0, 0) + Art.glyph('A', 0, 0)).sort(); } };
      me.trace = (next, tip = null) => { const had = new Set(path); path = [...next]; tipAt = tip && [tip[0] - all.x, tip[1] - all.y]; for (const [i, two] of lit) if (!path.includes(i)) for (const o of two) o.visible = false; for (const i of path) for (const o of whole(i)) { o.visible = true; if (!had.has(i) && !calm.matches) { o.scale.set(1); to(o, { scale: 1.12 }, 60, { ease: 'line', loop: false, done: () => to(o, { scale: 1 }, 90) }); } } strand.alpha = 1; string(); draw(); };
      // The letter under a point of the stage. Only near its middle: a finger that goes across a corner means the next one.
      me.at = (px, py, near = .42) => { const a = (px - all.x) / u, b = (py - all.y) / u, c = Math.floor(a), r = Math.floor(b); return c < 0 || r < 0 || c >= n || r >= n || Math.hypot(a - c - .5, b - r - .5) > near ? -1 : r * n + c; };
      me.strike = () => { if (gold < 0) return; const on = [...cell(gold), ...rings.children]; run(700, v => { const q = 1 + .14 * (v < .4 ? eases.sine(v / .4) : 1 - eases.sine((v - .4) / .6)); for (const o of on) o.scale.set(q); }, { ease: 'line' }); };
      me.good = () => { const was = path; was.forEach((i, j) => run(300, v => { const s = Math.sin(v * Math.PI); for (const o of cell(i)) { o.scale.set(1 + .16 * s); o.rotation = .07 * s; } }, { ease: 'line', wait: j * 35 })); to(strand, { alpha: 0 }, 420, { ease: 'in', wait: 260, done: () => { if (path === was) me.trace([]); } }); };
      me.bad = () => { const was = path; run(220, v => { all.pivot.x = Math.sin(v * TAU * 1.5) * .05 * u * (1 - v); }, { ease: 'line', done: () => { if (path === was) me.trace([]); } }); };
      me.middle = i => { const [p, q] = mid(i); return [all.x + p, all.y + q]; }; if (!loose) return me;
      // A letter with its tile, to be sent somewhere.
      me.copy = (i, to) => { const o = group(to, ...me.middle(i)); pic(o, tileOf(i)); pic(o, glyphOf(i)); return o; };
      // The thread of a word that was let go leaves by itself, so that the next word can begin at once. true: it is reeled in from its first letter. false: it falls off the board. dupe: it blinks. late: it stays, in red.
      me.leave = (was, how) => {
        if (was.length < 2) return; const set = group(gone), list = laid(was).map(([a, turn, t]) => { const o = pic(set, t, ...a); o.rotation = turn; return o; }), n = list.length, done = () => { if (!set.destroyed) set.destroy({ children: true }); }; if (calm.matches) { if (how !== 'late') after(500, done); draw(); if (typeof how === 'boolean') return; }
        if (how === true) { list.forEach((o, j) => { const [x, y] = mid(was[j]), [p, q] = mid(was[j + 1]); run(Math.max(70, 260 / n), v => { if (o.destroyed) return; o.x = x + (p - x) * v; o.y = y + (q - y) * v; o.scale.x = 1 - v; }, { ease: 'line', wait: 120 + j * 260 / n, done: () => { if (!o.destroyed) o.visible = false; } }); }); after(480, done);
          was.forEach((i, j) => run(300, v => { const q = Math.sin(v * Math.PI), o = glyphs[i]; o.scale.set(1 + .2 * q); o.rotation = .09 * q; }, { ease: 'line', wait: j * 35 })); }
        else if (how === false) { list.forEach((o, j) => { const a = o.rotation, x = o.x, y = o.y, d = (j % 2 ? 1 : -1) * (.5 + j * .13); run(520, v => { o.y = y + v * v * 2.6 * u; o.x = x + d * v * .35 * u; o.rotation = a + d * v; o.alpha = v < .5 ? 1 : 2 - 2 * v; }, { ease: 'line', wait: j * 18, done: j === n - 1 ? done : undefined }); });
          was.forEach(i => { const x = mid(i)[0], o = glyphs[i]; run(240, v => { o.x = x + Math.sin(v * TAU * 1.5) * .06 * u * (1 - v); }, { ease: 'line', done: () => { o.x = x; } }); }); }
        else { set.children.forEach(o => { o.tint = how === 'late' ? 0xff5a86 : 0xffa040; }); if (how === 'dupe') run(960, v => { set.alpha = .575 + .425 * Math.cos(v * TAU * 3); }, { ease: 'line', done }); else if (!calm.matches) run(320, v => { all.pivot.x = Math.sin(v * TAU * 2) * 8 * (1 - v); }, { ease: 'line' }); draw(); }
      };
      // The letters are dealt, one after the other.
      me.deal = () => { if (!calm.matches) glyphs.forEach((o, i) => { o.visible = false; run(300, v => { o.visible = true; o.scale.set(.2 + .8 * v); o.rotation = -.5 * (1 - v); }, { ease: 'bounce', wait: i * 38 }); }); };
      // A quarter turn: it comes from `from` degrees, and its letters stay upright.
      me.swing = from => { if (calm.matches) return; const c = n / 2 * u, x = all.x, y = all.y; all.pivot.set(c, c); all.position.set(x + c, y + c); run(420, v => { const a = from * (1 - v), r = Math.abs(a % 90) * Math.PI / 180; all.rotation = a * Math.PI / 180; all.scale.set(1 / (Math.cos(r) + Math.sin(r))); for (const o of glyphs) o.rotation = -all.rotation; }, { ease: 'out', done: () => { all.pivot.set(0, 0); all.position.set(x, y); all.rotation = 0; all.scale.set(1); for (const o of glyphs) o.rotation = 0; } }); };
      // Letters that a word has already been through, on a board to be covered.
      me.used = cells => { grey.removeChildren().forEach(o => o.destroy()); glyphs.forEach((o, i) => { o.tint = cells.has(i) ? 0xb9b6b0 : 0xffffff; }); for (const i of cells) { const [p, q] = mid(i); pic(grey, piece(`${each1}veil`, [-.46 * u, -.46 * u, .92 * u, .92 * u], g => { shape(g, -.43 * u, -.43 * u, .86 * u, .86 * u, .24 * u); g.fillStyle = '#6a5a5038'; g.fill(); }), p, q); } draw(); };
      let halo = null; me.glow = on => { if (!on === !halo) return; if (!on) { halo.destroy(); halo = null; return draw(); } const s = n * u; halo = all.addChildAt(new P.Sprite({ texture: piece(`halo|${Math.round(w)}`, [-.5 * u, -.5 * u, s + u, s + u], g => { g.shadowColor = '#ffce3a'; g.shadowBlur = .3 * u * k; shape(g, -.2 * u, -.2 * u, s + .4 * u, s + .4 * u, .36 * u); g.fillStyle = '#ffce3a'; g.fill(); g.fill(); }) }), 0); draw(); };
      return me;
    }

    /* ---------- Wool in the air ---------- */
    let sky = null, puffs = null; // puffs: their sheet, kept
    // pom-poms, scraps, hearts and stars: one set of them, used again and again
    const fluff = () => sky ||= (() => { const box = new P.ParticleContainer({ texture: P.Texture.WHITE, boundsArea: new P.Rectangle(0, 0, W, H), dynamicProperties: { position: true, rotation: true, color: true, vertex: true, uvs: false } }), own = { box, free: [], live: [], go: null }, { s, map } = puffs ||= { s: page(1024, 1024, kept), map: new Map(), n: 0 }; own.of = (kind, color) => { const id = kind + color; if (!map.has(id)) { const i = puffs.n++ % 225, px = i % 15 * 68 + 2, py = Math.floor(i / 15) * 68 + 2; send(s, Fx.sprite(kind, color), px, py); map.set(id, tile(s, px, py, 64, 64, .5, .5)); } return map.get(id); }; root.box.addChild(box); off.push(() => { sky = null; }); return own; })();
    // Paints now what will fly later: pom-poms of these kinds and colours, fireworks of these pairs of colours.
    const ready = ({ kinds = ['pom', 'scrap', 'star'], colors = Art.wools, works = [] }) => { const go = f => warming ? warming.push(f) : f(); for (const c of colors) for (const n of kinds) go(() => fluff().of(n, c)); for (const [a, b] of works) go(() => { raw('trail' + a, Fx.trail(a), 240, 9); raw('ring' + a + b, Fx.ring(a, b)); }); };
    const rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.floor(Math.random() * l.length)];
    function toss(list) { // each: x, y, vx, vy, size, life, g(ravity), drag, sway, spin, kind, color
      if (calm.matches) return; const f = fluff(); root.box.addChild(f.box); for (const b of list) { if (f.live.length > 2000) break; const t = f.of(b.kind, b.color), p = f.free.pop() || new P.Particle({ texture: t, anchorX: .5, anchorY: .5 }); p.texture = t; b.p = p; b.a = rnd(0, 6); b.ph = rnd(0, 6); p.scaleX = p.scaleY = 0; f.live.push(b); f.box.addParticle(p); } f.box.texture = f.live[0].p.texture; f.box.update(); let was = 0;
      if (!f.go || f.go.over) f.go = run(1e9, () => { const dt = was ? Math.min(.04, (now - was) / 1000) : .016; was = now; let gone = false; for (const b of f.live) { b.life -= dt; if (b.life <= 0 || b.y > H + 60) { gone = b.out = true; continue; } b.vy += b.g * dt; b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt; b.x += (b.vx + Math.sin(now / 300 + b.ph) * b.sway) * dt; b.y += b.vy * dt; b.a += b.spin * dt; const s = b.size * Math.min(1, b.life * 4) / (64 / k); b.p.x = b.x; b.p.y = b.y; b.p.rotation = b.a; b.p.scaleX = s; b.p.scaleY = b.kind === 'scrap' ? s * Math.cos(now / 160 + b.ph) : s; } if (gone) { const out = f.live.filter(b => b.out); f.live = f.live.filter(b => !b.out); f.box.removeParticle(...out.map(b => b.p)); for (const b of out) f.free.push(b.p); if (!f.live.length) f.go.over = true; } }, { ease: 'line' });
    }
    const bit = (x, y, a, v, o) => ({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rnd(14, 30), g: 900, drag: 1.2, sway: 0, spin: rnd(-6, 6), life: rnd(.7, 1.3), ...o });
    const burst = (x, y, n = 14, colors = Art.wools, kinds = ['pom', 'scrap'], power = 1) => toss(Array.from({ length: n }, () => bit(x, y, rnd(0, TAU), rnd(120, 520) * power, { kind: any(kinds), color: any(colors) })));
    const confetti = (n = 140) => toss(Array.from({ length: n }, () => bit(rnd(0, W), rnd(-H * .7, -20), 1.57, rnd(40, 160), { kind: any(['pom', 'scrap', 'scrap', 'star']), color: any(Art.wools), g: 130, drag: .5, sway: 50, life: rnd(4, 7), size: rnd(18, 36) })));
    // A firework: up from x, y on its thread, then a ring that opens at a, b to a radius of r. The same as Fx.rocket. One that has started always finishes.
    function rocket(x, y, a, b, r, color, color2, wait = 0, at = root.box) {
      if (calm.matches) return; const UP = 280, bend = (a - x) * .12, spot = t => { t = 1 - (1 - t) ** 2; return [x + (a - x) * t + Math.sin(t * Math.PI) * bend, y + (b - y) * t]; }, tail = pic(at, raw('trail' + color, Fx.trail(color), 240, 9)), ring = pic(at, raw('ring' + color + color2, Fx.ring(color, color2)), a, b); tail.visible = ring.visible = false;
      run(UP + 150, v => { const t = Math.min(1, v * (UP + 150) / UP), [p, q] = spot(t), [m, n] = spot(Math.max(0, t - .5)); tail.visible = true; tail.position.set(p, q); tail.rotation = Math.atan2(q - n, p - m); tail.scale.set(Math.max(.01, Math.hypot(p - m, q - n)) / (240 / k), k); tail.alpha = t < 1 ? 1 : 1 - (v * (UP + 150) - UP) / 150; }, { ease: 'line', wait, done: () => tail.destroy() });
      run(900, v => { const g = 1 - (1 - v) ** 4; ring.visible = true; ring.y = b + v * v * 26; ring.scale.set((.15 + .95 * g) * r * 2.6 / (320 / k)); ring.alpha = v < .55 ? 1 : 1 - (v - .55) / .45; }, { ease: 'line', wait: wait + UP, done: () => ring.destroy() });
    }

    /* ---------- Fingers ---------- */
    // A part of the stage that follows a finger. Safari goes on scrolling unless the touch itself is refused.
    function zone(at, x, y, w, h, { down, move, up }) { const el = lay(document.createElement('div'), x, y, w, h); el.className = 'zone'; at.ui.append(el); let held = null; const where = e => { const r = holder.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; on(el, 'pointerdown', e => { held = e.pointerId; try { el.setPointerCapture(held); } catch {} down?.(...where(e)); }); on(el, 'pointermove', e => { if (e.pointerId === held) for (const one of e.getCoalescedEvents?.() || [e]) move?.(...where(one)); }); for (const t of ['pointerup', 'pointercancel']) on(el, t, e => { if (e.pointerId === held) { held = null; up?.(...where(e)); } }); for (const t of ['touchstart', 'touchmove']) on(el, t, e => e.preventDefault(), { passive: false }); return el; }
    // A list longer than the screen. The page scrolls it, with its own feel; the drawing follows. Rows out of sight are not drawn.
    function scroller(at, x, y, w, h, long) { const el = lay(document.createElement('div'), x, y, w, h), inner = document.createElement('div'), box = group(at.box, x, y), rows = []; el.className = 'scroller'; inner.style.cssText = `position:relative;height:${long}px`; el.append(inner); at.ui.append(el); const see = () => { const s = el.scrollTop; box.y = snap(y - s); for (const [o, a, b] of rows) o.visible = b > s - y - 40 && a < s + H - y + 40; draw(); }; on(el, 'scroll', see, { passive: true }); return { box, ui: inner, el, row(a, b) { const o = group(box); rows.push([o, a, b]); o.visible = b > 0 && a < h + 40; return { box: o, ui: inner }; } }; }

    const S = { W, H, k, root: null, gl, app, ui, to, run, after, draw, clear, back, warm, aside, cover, piece, raw, pic, face, group, type, strand, turnTo, button, panel, sewn, cat, spool, board, burst, confetti, toss, ready, rocket, zone, scroller, snap, watch: f => { seen = f; }, sheets: () => kept.pages.length + brief.pages.length + walls.size, painted: () => painted - ahead, dots: () => [kept, brief, wallStore].flatMap(s => s.pages).reduce((n, p) => n + p.pixelWidth * p.pixelHeight, 0), get now() { return now; }, lost: () => gl.isContextLost(),
      // Closed, it keeps its pieces for the next screen; end: for good.
      close() { if (over || resting) return; clear(); resting = true; cancelAnimationFrame(asked); asked = 0; clearTimeout(alarm); eye.disconnect(); seen = null; app.canvas.remove(); ui.remove(); if (spare || S.lost()) S.end(); else spare = S; },
      again(box, gone) { holder = box; lost = gone; resting = false; was = 0; eye.observe(document.body, { attributes: true, attributeFilter: ['class'] }); holder.append(app.canvas, ui); app.renderer.background.color = css('--halo') || '#e4f2e2'; clear(); return S; },
      end() { if (over) return; age++; if (spare === S) spare = null; empty(brief); empty(kept); empty(wallStore); walls.clear(); over = true; cancelAnimationFrame(asked); clearTimeout(alarm); eye.disconnect(); ui.remove(); app.destroy({ removeView: true }, { children: true }); } };
    clear(); return S;
  }

  /* ---------- Cloth, painted where it lies ---------- */
  // A card with its seam. cord: framed by the board's own cord instead, and see-through.
  function card(g, x, y, w, h, { cord = 0 } = {}) {
    if (cord) { shape(g, x + cord * .02, y + cord * .02, w - cord * .04, h - cord * .04, cord * .09); g.fillStyle = `color-mix(in srgb, ${css('--cream')} 62%, transparent)`; g.fill(); return frame(g, day() ? 'cord-d' : 'cord-n', 100, cord * .1258, x, y, w, h); }
    shadow(g, '#3a2a5538', 18, 26, () => { shape(g, x, y, w, h, 28); g.fillStyle = css('--lip'); g.fill(); }); shape(g, x, y + 8, w, h, 28); g.fillStyle = css('--lip'); g.fill(); felt(g, x, y, w, h, 28, css('--cream'), 256); shape(g, x + 1.5, y + 1.5, w - 3, h - 3, 26.5); g.strokeStyle = css('--rim'); g.lineWidth = 3; g.stroke(); frame(g, 'stitch', 42, 24, x + 3, y + 3, w - 6, h - 6);
  }
  // A title on its cloth label, hung by two threads; x, y: its middle. Gives back its size.
  function title(g, text, x, y, size) {
    const f = font(size), w = measure(text, f) + 1.7 * size, h = 1.05 * size + .7 * size, r = .42 * size; g.save(); g.translate(x, y); g.rotate(-1.2 * Math.PI / 180); g.translate(-w / 2, -h / 2);
    for (const at of [.16 * w, .84 * w - 3]) for (let v = 0; v < 1.1 * size; v += 6) { g.fillStyle = '#fff3dc'; g.fillRect(at, v - .94 * size, 3, 4); g.fillStyle = '#d9b98a'; g.fillRect(at, v + 4 - .94 * size, 3, 2); }
    shadow(g, '#1b0f4466', .3 * size, .4 * size, () => { shape(g, 0, 0, w, h, r); g.fillStyle = '#c9a876'; g.fill(); }); shape(g, 0, .14 * size, w, h, r); g.fillStyle = '#c9a876'; g.fill(); felt(g, 0, 0, w, h, r, '#fff4dc', 220); seam(g, 0, 0, w, h, r, '#e0527f', 2.5, 4.5); write(g, text, w / 2, h / 2 - .05 * size, f, day() ? '#1d434d' : '#46308f'); g.restore(); return [w, h];
  }
  // The place behind the game as it stands now, with what lives in it, from the page itself. places(): the pictures it takes.
  const lays = () => { const now = document.body.dataset.scene; return [...document.querySelectorAll('#room > .lay')].filter(e => e.classList.contains(now)); }, living = () => [...document.querySelectorAll(`#room > .alive > .lay.${document.body.dataset.scene} img`)], fileOf = e => getComputedStyle(e).backgroundImage.match(/([\w-]+)\.webp/)?.[1];
  const sceneryFiles = () => [...lays().map(fileOf), ...living().map(e => e.getAttribute('src').slice(0, -5)), ...sheetsIn(document.querySelector('#room > .sky')?.innerHTML || '')].filter(Boolean);
  function scenery(g, W, H) {
    const now = document.body.dataset.scene; for (const e of lays()) { const p = im(fileOf(e)), z = Math.max(W / p.naturalWidth, H / p.naturalHeight); g.drawImage(p, (W - p.naturalWidth * z) / 2, H - p.naturalHeight * z, p.naturalWidth * z, p.naturalHeight * z); }
    for (const e of living()) { const r = e.getBoundingClientRect(), o = +getComputedStyle(e).opacity; if (r.width && o) { g.globalAlpha = o; g.drawImage(im(e.getAttribute('src').slice(0, -5)), r.left, r.top + H - innerHeight, r.width, r.height); } } g.globalAlpha = 1;
    const sky = document.querySelector('#room > .sky'); if (!sky) return; const [, , vw, vh] = sky.getAttribute('viewBox').split(' ').map(Number), z = Math.max(W / vw, H / vh);
    g.save(); g.translate((W - vw * z) / 2, H - vh * z); art([...sky.children], z, ['twinkle'], n => { const c = n.classList; if (c.contains('lay')) return c.contains(now) ? null : false; const s = getComputedStyle(n); if (c.contains('snowhill')) return { fill: s.fill, a: +s.opacity }; if (c.contains('firlights')) return now === 'day' ? false : { a: 1 }; if (c.contains('cloud') || c.contains('fall') || c.contains('flutter')) return s.transform === 'none' ? null : { m: new DOMMatrix(s.transform) }; return null; })?.paint(g); g.restore();
  }
  // The room, as it stands behind every screen.
  const room = (g, W, H) => { const p = im(room.file(W, H)), z = Math.max(W / p.naturalWidth, H / p.naturalHeight), w = p.naturalWidth * z, h = p.naturalHeight * z; g.drawImage(p, (W - w) / 2, H - h, w, h); if (!day()) { g.fillStyle = '#170d3366'; g.fillRect(0, 0, W, H); } };
  room.file = (W, H) => `room-${day() ? 'day' : 'night'}-${H > W ? 'tall' : 'wide'}`;
  return { get age() { return age; }, spent, chosen, next, open, load, need, have: names => names.every(n => pictures.get(n)?.im.naturalWidth), sheetsIn, paint: { ...paint, card, title, room, scenery, sceneryFiles }, css, day, hex };
})();
window.Knit = Knit;
