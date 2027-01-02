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

  // The styles' own words for a movement, read once: transforms, ways of moving, and where the steps stand that do not say it.
  const curves = new Map([['linear', eases.line], ['ease', eases.soft], ['ease-in', bezier(.42, 0, 1, 1)], ['ease-out', bezier(0, 0, .58, 1)], ['ease-in-out', bezier(.42, 0, .58, 1)]]), curve = s => { if (!curves.has(s)) { const n = s.match(/-?[\d.]+/g).map(Number); curves.set(s, bezier(...n)); } return curves.get(s); };
  const moved = (text, [w, h], px) => { const m = { x: 0, y: 0, turn: 0, w: 1, h: 1 }; for (const [, what, inside] of (text || '').matchAll(/(\w+)\(([^)]*)\)/g)) { const q = inside.split(','), far = (s, all) => s === undefined ? 0 : s.includes('%') ? parseFloat(s) / 100 * all : parseFloat(s) * px, n = q.map(parseFloat); if (what === 'translate') { m.x += far(q[0], w); m.y += far(q[1], h); } else if (what === 'translateX') m.x += far(q[0], w); else if (what === 'translateY') m.y += far(q[0], h); else if (what === 'rotate') m.turn += n[0] * Math.PI / 180; else if (what === 'scale') { m.w *= n[0]; m.h *= n[1] ?? n[0]; } else if (what === 'scaleX') m.w *= n[0]; else if (what === 'scaleY') m.h *= n[0]; } return m; };
  const spaced = list => { const out = list.map(f => ({ ...f })); out[0].offset ??= 0; out.at(-1).offset ??= 1; for (let i = 1; i < out.length; i++) if (out[i].offset === undefined) { let j = i; while (out[j].offset === undefined) j++; const a = out[i - 1].offset, d = (out[j].offset - a) / (j - i + 1); for (let k = i; k < j; k++) out[k].offset = a + d * (k - i + 1); } return out; };

  // Where the paws are in each pose: [when, x, y, degrees] on the drawing of a companion, 120 by 140. loop: again and again, ms long.
  const shaky = (x, y, a) => [[0, x, y, a], [.5, x, y + 3, a], [1, x, y, a]], POSES = {
    yawn: { ms: 1900, r: [[0, 82, 126, -14], [.25, 70, 89, -14], [.75, 70, 89, -14], [1, 82, 126, -14]] }, think: { ms: 2300, r: [[0, 84, 128, -20], [.18, 74, 97, -20], [.34, 72, 93, -16], [.5, 74, 97, -20], [.66, 72, 93, -16], [.82, 74, 97, -20], [1, 84, 128, -20]] },
    scratch: { ms: 1700, r: [[0, 100, 120, -14], ...Array.from({ length: 9 }, (_, i) => [.12 + i * .1, ...(i % 2 ? [98, 36, -22] : [105, 48, -10])]), [1, 98, 110, -14]] }, hide: { ms: 1900, l: [[0, 30, 124, 0], [.18, 37, 66, 6], [.55, 37, 66, 6], [.72, 34, 84, 2], [.86, 34, 84, 2], [1, 30, 124, 0]], r: [[0, 90, 124, 0], [.18, 83, 66, -6], [.86, 83, 66, -6], [1, 90, 124, 0]] },
    clap: { ms: 340, loop: true, l: [[0, 38, 104, 16], [.5, 51, 97, 24], [1, 38, 104, 16]], r: [[0, 82, 104, -16], [.5, 69, 97, -24], [1, 82, 104, -16]] }, bite: { ms: 220, loop: true, l: shaky(47, 93, 12), r: shaky(73, 93, -12) }, hope: { ms: 220, loop: true, l: shaky(51, 100, 8), r: shaky(69, 100, -8) },
  };

  /* ---------- Painting a piece ---------- */
  const pictures = new Map();
  const picture = n => { if (!pictures.has(n)) { const im = new Image(), p = { im, ready: new Promise((ok, no) => { im.onload = () => ok(im); im.onerror = () => { pictures.delete(n); no(Error('picture ' + n)); }; }) }; im.src = n + '.webp'; pictures.set(n, p); } return pictures.get(n); };
  const PILLS = ['pill-hot', 'pill-lilac', 'pill-mint', 'pill-gold', 'pad-cream', 'pad-plum']; // the buttons: every drawn screen has some
  const need = (...names) => Promise.all([...PILLS, ...names.flat()].map(n => picture(n).ready)), im = n => picture(n).im;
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
  // A button's cushion, cut from a picture of art/cushion.py as in cushion.css: the ends, or the corners, and a middle that repeats. x, y, w, h: the
  // button; its thickness, 3, comes under it. A pill is as it is at any height; the corners of a pad are as big as `k` says. Cuts stand on whole dots.
  const cushion = (g, name, x, y, w, h, lip = 3, k = 1) => {
    const i = im(name), a = g.getTransform().a, q = v => Math.round(v * a) / a, pill = name.startsWith('pill'), s = pill ? (h + lip) / 80 : k, air = (pill ? 11.5 : 12) * s, X = x - air, Y = y - air, W = w + 2 * air, H = h + lip + 2 * air;
    const cuts = (from, long, end, mid) => { const e = Math.min(end * s, long / 2), n = Math.max(1, Math.round((long - 2 * e) / (mid * s))), at = [q(from), ...Array.from({ length: n + 1 }, (_, j) => q(from + e + (long - 2 * e) * j / n)), q(from + long)]; return at.slice(1).map((b, j) => [at[j], b - at[j], j === 0 ? 0 : j === n + 1 ? (end + mid) * 3 : end * 3, (j === 0 || j === n + 1 ? end : mid) * 3]).filter(c => c[1] > 0); };
    const rows = pill ? [[q(Y), q(H), 0, 309]] : cuts(Y, H, 56, 60); g.save(); g.imageSmoothingQuality = 'high'; for (const [dx, dw, sx, sw] of cuts(X, W, pill ? 60 : 56, 60)) for (const [dy, dh, sy, sh] of rows) g.drawImage(i, sx, sy, sw, sh, dx, dy, dw, dh); g.restore();
  };
  const shadow = (g, color, dy, blur, draw) => { const k = g.getTransform().a; g.save(); g.shadowColor = color; g.shadowOffsetY = dy * k; g.shadowBlur = blur * k; draw(); g.restore(); };
  const seam = (g, x, y, w, h, r, color, line, inset, dash = line < 3 ? [line * 3, line * 2] : [line * 2, line]) => { const i = inset + line / 2; shape(g, x + i, y + i, w - 2 * i, h - 2 * i, Math.max(0, r - i)); g.save(); g.strokeStyle = color; g.lineWidth = line; const long = 2 * (w + h - 4 * i) - (8 - TAU) * Math.max(0, Math.min(r - i, (h - 2 * i) / 2)), n = Math.max(1, Math.round(long / (dash[0] + dash[1]))), z = long / n / (dash[0] + dash[1]); g.setLineDash(dash.map(d => d * z)); g.stroke(); g.restore(); };
  const font = (size, kind = 'round') => kind === 'round' ? `400 ${size}px ${css('--round')}` : `${kind} ${size}px Nunito, system-ui, sans-serif`;
  const ruler = { g: null, font: '', known: new Map(), sure: new Set() }, measure = (text, f) => { // what has been measured is remembered, once its letters are really there
    const id = f + '|' + text, had = ruler.known.get(id); if (had !== undefined) return had; const g = ruler.g ||= document.createElement('canvas').getContext('2d'); if (ruler.font !== f) { g.font = f; ruler.font = f; } const w = g.measureText(text).width;
    if (ruler.sure.has(f) || document.fonts.status === 'loaded' && document.fonts.check(f) && ruler.sure.add(f)) { if (ruler.known.size > 6000) ruler.known.clear(); ruler.known.set(id, w); } return w;
  };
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
  // A companion's drawing, read once: a reaction makes one more of them while everything moves, and reading took most of that time. Nobody changes it.
  const bodies = new Map(), bodyOf = (i, wins, look) => { const id = `${i}|${wins}|${look || ''}`; if (!bodies.has(id)) { if (bodies.size > 60) bodies.clear(); bodies.set(id, read(Art.cat(i, 'idle', wins, look)).firstElementChild); } return bodies.get(id); };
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
  // A drawing of art.js with its own frame, `size` wide, around its middle. mood: the face a head has.
  const figure = (markup, size, mood) => { const svg = read(markup).firstElementChild, [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number), z = size / vw, a = art([...svg.children], z, [], n => mood && n.classList.contains('m') && !n.classList.contains('m-' + mood) ? false : null); return { w: size, h: vh * z, paint(g, x, y) { g.save(); g.translate(x - (vx + vw / 2) * z, y - (vy + vh / 2) * z); a?.paint(g); g.restore(); } }; };
  const drawing = figure; // the same, where its name means something else
  // A piece of cloth around its middle: w, h, r(ound corners), c(olour), lip, e(dge), seam, rim, felt.
  const cloth = (g, { w, h, r, c, lip = 4, e, seam: sewn, rim, felt: woven = 160, drop }) => { const x = -w / 2, y = -h / 2; if (drop) shadow(g, drop, lip + 4, 9, () => { shape(g, x, y, w, h, r); g.fillStyle = e; g.fill(); }); if (e) { shape(g, x, y + lip, w, h, r); g.fillStyle = e; g.fill(); } felt(g, x, y, w, h, r, c, woven); if (rim) { shape(g, x + rim[1] / 2, y + rim[1] / 2, w - rim[1], h - rim[1], Math.max(0, r - rim[1] / 2)); g.strokeStyle = rim[0]; g.lineWidth = rim[1]; g.stroke(); } if (sewn) seam(g, x, y, w, h, r, sewn, 2, 4); };
  // Thread of a spool, w wide and h long, in a colour or one of the shop's.
  const ROUND = [[0, '#1a0a3e99'], [.11, '#1a0a3e33'], [.24, '#1a0a3e00'], [.24, '#ffffff00'], [.33, '#ffffff44'], [.45, '#ffffff00'], [.45, '#1a0a3e00'], [.66, '#1a0a3e22'], [.91, '#1a0a3e88'], [.965, '#1a0a3e00'], [.965, '#ffd9a000'], [.98, '#ffd9a044'], [1, '#ffd9a044']], SKINS = ['', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold', 'spool-silver', 'spool-bronze'];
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
  const paint = { words, shape, felt, cushion, shadow, seam, write, lines, frame, art, read, weave, multiply, font, measure, im };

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
  // from: gives the stage of the drawing that is on view, if there is one: it goes on with the new one, so that nothing is ever empty in between.
  async function open(holder, { lost, from, own } = {}) { // own: a small see-through stage beside the other one (settings.js)
    await load(); await document.fonts.ready; const P = window.PIXI, W = holder.clientWidth, H = holder.clientHeight, k = Math.min(3, devicePixelRatio || 1, window.TANGLE_SERVER?.tv ? Math.max(1, 1080 / innerHeight) : 3);
    const handed = await from?.(); if (handed) { if (handed.W === W && handed.H === H && handed.k === k && !handed.lost()) return handed.again(holder, lost); handed.close(); }
    if (spare && !own) { const s = spare; spare = null; if (s.W === W && s.H === H && s.k === k && !s.lost()) return s.again(holder, lost); s.end(); }
    const app = new P.Application(), ui = document.createElement('div');
    await app.init({ width: W, height: H, resolution: k, antialias: false, preference: 'webgl', powerPreference: 'high-performance', autoStart: false, eventMode: 'none', gcActive: false, background: own ? '#000' : css('--halo') || '#e4f2e2', backgroundAlpha: own ? 0 : 1 }); app.renderer.limits.maxBatchableTextures = 1;
    const gl = app.renderer.gl, tex = app.renderer.texture, snap = v => Math.round(v * k) / k, keeps = name => !/^(panel|said|name|row|sign)/.test(name); app.canvas.className = 'knit'; app.canvas.setAttribute('aria-hidden', 'true'); ui.className = 'knitui'; holder.append(app.canvas, ui);
    let over = false, resting = false; app.canvas.addEventListener('webglcontextlost', () => { if (over) return; if (resting) S.end(); else lost?.(); });

    /* Time: a list of movements and of things to do later. As many images as it takes (Jonathan, 2027-01-01): a TV gets all it can
       show. A phone saves its battery: 60 a second while something really moves, 30 when things only move at rest (`idle`), none while nothing moves. */
    const thrifty = !window.TANGLE_SERVER?.tv; let now = 0, was = 0, asked = 0, alarm = 0, dirty = true, moves = [], later = [], seen = null, turn = 0, lap = 0; // turn: one more each time the stage is cleared
    const wake = () => { if (over || resting || asked) return; clearTimeout(alarm); asked = requestAnimationFrame(tick); }, draw = () => { dirty = true; wake(); };
    const dozing = () => document.body.classList.contains('dozing'), eye = new MutationObserver(wake); eye.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    function tick(t) {
      asked = 0; if (over || resting) return; if (thrifty && was && (t - was < 10 || !dirty && t - was < 30 && moves.every(m => m.idle || m.over) && !later.some(w => w.at <= now + t - was))) return wake();
      const mine = turn, gap = was ? t - was : 0, start = performance.now(); now += gap > 250 ? 16 : gap; was = t; const doze = dozing(); // after a pause, such as another app in front, it goes on from where it was
      if (later.some(w => w.at <= now)) { const due = later.filter(w => w.at <= now); later = later.filter(w => w.at > now); for (const w of due) { w.f(); dirty = true; if (mine !== turn) return wake(); } }
      let busy = false; for (const m of moves) { if (m.over) continue; if (m.idle && doze) { m.at += gap; continue; } busy = true; let v = (now - m.at) / m.ms; if (v < 0) continue; if (m.loop) { v %= m.back ? 2 : 1; if (v > 1) v = 2 - v; } else if (v >= 1) { v = 1; m.over = true; } m.f(m.ease(v)); dirty = true; if (m.over) m.done?.(); if (over) return; if (mine !== turn) return wake(); }
      if (moves.some(m => m.over)) moves = moves.filter(m => !m.over);
      if (dirty) { dirty = false; app.render(); if (Meter.on) Meter.image(!thrifty || moves.some(m => !m.idle)); seen?.(t, performance.now() - start); }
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
    const page = (w, h, set = brief) => { const s = new P.TextureSource({ width: w / k, height: h / k, resolution: k, autoGarbageCollect: false }); tex.initSource(s); s.used = lap; set.pages.push(s); return s; }, met = t => { if (t?.source && t !== blank) t.source.used = lap; return t; }; // used: the last screen that asked for something on it
    const send = (s, c, px, py) => { painted++; tex.bindSource(s, 0); tex._activateLocation(0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); tex._premultiplyAlpha = true; gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, c); };
    const spot = (q, w, h, own) => { if (own || w + 4 > SIZE || h + 4 > SIZE) return [page(w, h, q), 0, 0]; if (q.x + w + 4 > SIZE) { q.x = 0; q.y += q.tall + 2; q.tall = 0; } if (!q.now || q.y + h + 4 > SIZE) { q.now = page(SIZE, SIZE, q); q.x = q.y = q.tall = 0; } const at = [q.now, q.x + 2, q.y + 2]; q.x += w + 4; q.tall = Math.max(q.tall, h + 4); return at; };
    const one = new Uint8Array(4), settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); // waits until the chip has done all it was asked
    const tile = (s, px, py, w, h, ax, ay) => new P.Texture({ source: s, frame: new P.Rectangle(px / k, py / k, w / k, h / k), defaultAnchor: { x: ax, y: ay } });
    // name: kept under it. box: what is painted, [x, y, w, h] around the point the piece is held by. Its edges fall on whole dots, so it is sharp when it rests.
    function piece(name, [bx, by, bw, bh], paints, own) {
      if (warming && !met(where(name).pieces.get(`${day()}${name}|${Math.round(bx * 4)}|${Math.round(bw * 4)}|${Math.round(bh * 4)}`))) { if (keeps(name)) warming.push(() => piece(name, [bx, by, bw, bh], paints, own)); return blank; }
      const set = where(name); name = `${day()}${name}|${Math.round(bx * 4)}|${Math.round(bw * 4)}|${Math.round(bh * 4)}`; const had = set.pieces.get(name); if (had) return met(had); const x0 = Math.floor(bx * k + .01), y0 = Math.floor(by * k + .01), w = Math.max(1, Math.ceil((bx + bw) * k - .01) - x0), h = Math.max(1, Math.ceil((by + bh) * k - .01) - y0); const b = brush('piece', w * h), { c, g } = b; c.width = w; c.height = h;
      g.imageSmoothingQuality = 'high'; g.setTransform(k, 0, 0, k, -x0, -y0); paints(g); const [s, px, py] = spot(set, w, h, own); send(s, c, px, py); if (b.trying) settle(); b.done(); const t = tile(s, px, py, w, h, -x0 / w, -y0 / h); set.pieces.set(name, t); return t;
    }
    // By name alone, for pieces whose size takes long to work out.
    const known = (name, make) => { const id = day() + name, had = kept.byName.get(id); if (had) return met(had); const t = make(); if (t && !warming) kept.byName.set(id, t); return t; };
    // A canvas that is already painted, dot for dot; ox, oy: the point it is held by, in dots.
    const raw = (name, c, ox = c.width / 2, oy = c.height / 2) => { const set = where(name), had = set.pieces.get(name); if (had) return met(had); const [s, px, py] = spot(set, c.width, c.height); send(s, c, px, py); const t = tile(s, px, py, c.width, c.height, ox / c.width, oy / c.height); set.pieces.set(name, t); return t; };
    const pic = (parent, t, px = 0, py = 0, tint) => { const o = new P.Sprite({ texture: t, x: px, y: py }); if (tint !== undefined) o.tint = tint; parent.addChild(o); return o; }, face = (o, t) => { o.texture = t; o.anchor.copyFrom(t.defaultAnchor); };
    const group = (parent, px = 0, py = 0) => parent.addChild(new P.Container({ x: px, y: py }));

    /* The place things are put in: the drawing and, over it, the page's own buttons. */
    let warming = null, ahead = 0, root = null, rear = null, rears = new Map(), veil = null, off = []; const slowly = new Set(), walls = new Map(), wallStore = { pages: [], pieces: new Map() }; // walls: pictures behind that come back, the last used at the end
    // Too many sheets: those no screen has asked for lately go, the oldest first. What the screen that ends used, and what was got ready
    // behind it for the next one, stays: all of it used to go at once, just when the podium came (2.4 s of stillness on the TV, 2027-01-01).
    function thin() {
      const size = () => kept.pages.reduce((n, p) => n + p.pixelWidth * p.pixelHeight, 0) / (SIZE * SIZE); if (size() <= 9) return; age++;
      for (const s of [...kept.pages].sort((a, b) => a.used - b.used)) { if (size() <= 7 || s.used >= lap - 1) break; if (s === puffs?.s) continue; kept.pages.splice(kept.pages.indexOf(s), 1); if (kept.now === s) { kept.now = null; kept.x = kept.y = kept.tall = 0; } for (const m of [kept.byName, kept.pieces]) for (const [name, t] of m) if (t.source === s) { m.delete(name); if (m === kept.pieces) t.destroy(); } s.unload(); s.destroy(); }
      if (size() > 14) { empty(kept); kept = store(); puffs = null; }
    }
    function clear() { turn++; if (kept.pages.some(s => s.used === lap)) lap++; /* a stage is often cleared twice between two screens */ warming = null; slowly.clear(); wallStore.pages = wallStore.pages.filter(s => { if ([...walls.values()].includes(s)) return true; s.unload(); s.destroy(); return false; }); /* those left half done */ for (const f of off) f(); off = []; moves = []; later = []; ui.replaceChildren(); root?.box.destroy({ children: true }); veil?.destroy(); veil = null; /* closed in the middle of a fade */ rears.forEach(r => r.destroy()); rears.clear(); rear = null; for (const [key, s] of walls) { if (walls.size <= 7) break; walls.delete(key); wallStore.pages.splice(wallStore.pages.indexOf(s), 1); s.unload(); s.destroy(); } empty(brief); brief = store(); thin(); root = S.root = { box: new P.Container(), ui }; app.stage.addChild(root.box); draw(); }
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
    // A few thousandths of a second in each image, so that what moves goes on moving. Behind the closed curtain nothing does: there it takes nearly all the time there is.
    const share = () => typeof drapes !== 'undefined' && drapes?.still ? 60 : 4;
    const drain = (jobs, wanted) => new Promise(ok => { const next = () => { if (over || resting || !wanted()) return ok(false); const t = performance.now(), n = painted; while (jobs.length && performance.now() - t < share()) jobs.shift()(); ahead += painted - n; if (!jobs.length) return ok(true); requestAnimationFrame(next); }; requestAnimationFrame(next); });
    // The same for a screen that is made step by step: between enter and leave nothing is painted or shown, it all goes to a place of its own. done: what it lacked is painted, little by little.
    const aside = wanted => {
      const jobs = [], mine = turn, at = { box: new P.Container(), ui: document.createElement('div') }; let own = { root: at, moves: [], later: [], off: [] }, was = null, shut = false; const swap = to => { const old = { root, moves, later, off }; ({ root, moves, later, off } = to); S.root = root; return old; };
      const me = { enter() { if (!was) { was = swap(own); warming = jobs; } }, leave() { if (was) { own = swap(was); was = null; warming = null; } }, job: f => jobs.push(f), done() { me.leave(); return drain(jobs, () => mine === turn && wanted()); }, close() { me.leave(); if (shut) return; shut = true; for (const f of own.off) f(); at.box.destroy({ children: true }); } }; return me;
    };
    // Turns to another picture, at once or, in ms, as one fades into the other.
    function turnTo(name, ms = 0) {
      const next = rears.get(name), was = rear; if (!next || next === was) return; rear = next; next.visible = true; if (!was || !ms || calm.matches) { if (was) was.visible = false; draw(); return; }
      const mine = veil = sheetOn(next.sheet, 0, H, FADE); next.visible = false; app.stage.addChildAt(mine, app.stage.getChildIndex(was) + 1); mine.shader.resources.mixing.uniforms.uMix = 0; run(ms, v => { mine.shader.resources.mixing.uniforms.uMix = v; }, { ease: 'sine', done: () => { mine.destroy(); if (veil === mine) veil = null; was.visible = false; rear.visible = true; } });
    }
    // The same picture again, over what has been drawn so far, between y0 and y1: a list slides under it.
    function cover(at, y0, y1) { const o = sheetOn(rear.sheet, y0, y1); o.blendMode = 'none'; at.box.addChild(o); draw(); }
    const lay = (el, x, y, w, h) => { el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; return el; }, on = (el, type, f, o) => el.addEventListener(type, f, o);

    /* ---------- Buttons ---------- */
    // kind: hot, line, leave, label (a small cloth one). Its left top corner at x, y. icon: a drawing of art.js, 64 by 64.
    const looks = (kind, size) => ({
      hot: { pill: 'pill-hot', ink: '#fff', under: ['#8f1748', .06 * size], f: 'round' },
      line: day() ? { pill: 'pill-mint', ink: '#1d434d', f: 900 } : { pill: 'pill-lilac', ink: '#fff', f: 900 },
      leave: day() ? { c: '#fffaf0d9', ink: '#234c56', rim: ['#7f9ea3', 2.5], f: 900 } : { c: '#2b2058cc', ink: '#e6dcff', rim: ['#a392e0', 2.5], f: 900 },
      label: { c: '#fff4df', felt: 160, ink: '#23465a', r: 10, lip: 4, e: '#cdb48f', sh: ['#3a2a5540', 6, 7], seam: ['#f0705a', 2, 3], f: 800 },
      tool: day() ? { pill: 'pad-cream', ink: '#1d434d', f: 800 } : { pill: 'pad-plum', ink: '#fff6e6', f: 800 },
      gold: { pill: 'pill-gold', ink: '#24414d' },
    })[kind];
    function button(at, { x, y, w, h, text = '', icon, kind = 'line', size = 18, act, name = text, data = {}, el = null, flip = false }) { // el: a button that is already on the page; see also `takes`. flip: its icon after the words
      const mine = !el;
      const box = group(at.box, snap(x + w / 2), snap(y + h / 2)), own = looks(kind, size), id = `b|${kind}|${w}|${h}|${size}|${text}|${icon ? icon.length + icon.slice(-60) : ''}|${day()}`; if (mine) { el = lay(document.createElement('button'), x, y, w, h); el.type = 'button'; el.textContent = text; el.setAttribute('aria-label', name); Object.assign(el.dataset, data); at.ui.append(el); } let dark = false, down = false;
      const paints = (look, lit) => { const r = look.r ?? own.r ?? 999, l = look.lip || 0, thick = Math.min(3, h * .06), // a cushion is one piece, its shadow with it
        m = 14 + (look.sh ? look.sh[1] + look.sh[2] : 0), all = [-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m], X = -w / 2, Y = -h / 2, suffix = (lit ? 'g' : '') + (dark ? 'x' : ''), grey = g => { if (!dark) return; const d = g.getImageData(0, 0, g.canvas.width, g.canvas.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const v = .213 * a[i] + .715 * a[i + 1] + .072 * a[i + 2]; for (let j = 0; j < 3; j++) a[i + j] = (a[i + j] * .3 + v * .7) * .9; } g.putImageData(d, 0, 0); };
        const air = look.pill ? 12 * Math.max(1, (h + thick) / 80) + 1 : 1;
        return [l ? piece(id + 'u' + suffix, all, g => { if (look.sh) shadow(g, look.sh[0], look.sh[1], look.sh[2], () => { shape(g, X, Y, w, h, r); g.fillStyle = look.e; g.fill(); }); shape(g, X, Y + l, w, h, r); g.fillStyle = look.e; g.fill(); grey(g); }) : null,
          piece(id + 'f' + suffix, [X - air, Y - air, w + 2 * air, h + thick + 2 * air], g => { if (look.pill) cushion(g, look.pill, X, Y, w, h, thick, h / 76); else felt(g, X, Y, w, h, r, look.c, look.felt || 0);
            if (look.seam) seam(g, X, Y, w, h, r === 999 ? h / 2 : r, ...look.seam); if (look.rim) { const q = look.rim[1]; shape(g, X + q / 2, Y + q / 2, w - q, h - q, r); g.strokeStyle = look.rim[0]; g.lineWidth = q; g.stroke(); }
            const f = font(size, own.f), long = text ? measure(text, f) : 0, s = icon ? kind === 'tool' ? h * .6 : Math.min(h * .66, 30) : 0, left = -(long + s + (s && long ? 8 : 0)) / 2; if (icon) { const a = art([...read(icon).children], s / 64); g.save(); g.translate(flip ? left + long + 8 : left, -s / 2); a?.paint(g); g.restore(); } if (text) write(g, text, left + (flip ? 0 : s + (s ? 8 : 0)), -(look.lip || 0) * .1, f, look.ink, { align: 'left', under: look.under }); grey(g); })]; };
      if (window.Remote) { const g = looks('gold', size); paints(g, true); } // the remote may come here at any moment
      const low = pic(box, P.Texture.EMPTY), top = pic(box, P.Texture.EMPTY), lit = () => document.activeElement === el && (window.Remote || el.matches(':focus-visible')); let was = '';
      const show = () => { if (box.destroyed) return; const gold = lit() && !dark, key = gold + '|' + dark; if (key !== was) { was = key; const look = gold ? looks('gold', size) : own, [a, b] = paints(look, gold); low.visible = !!a; if (a) face(low, a); face(top, b); } const soft = down && !low.visible; top.y = down ? Math.max(3, (own.lip || 0) - 1) : 0; top.scale.set(soft ? .975 : 1, soft ? .94 : 1); // a cushion gives way
        if (!own.lip) low.y = 0; draw(); };
      const takes = it => { el = it; for (const [t, v] of [['pointerdown', 1], ['pointerup', 0], ['pointercancel', 0], ['pointerleave', 0]]) on(el, t, () => { down = !!v && !dark; if (!box.destroyed) show(); }); for (const t of ['focus', 'blur']) on(el, t, () => { if (!box.destroyed) show(); });
      on(el, 'click', e => { if (!e.detail) { down = true; show(); after(90, () => { down = false; if (!box.destroyed) show(); }); } act?.(el); }); show(); }; takes(el);
      return { el, box, takes, off(v) { dark = el.disabled = !!v; show(); } };
    }

    // The same for anything else that is drawn: shows(lit, down) is called when the real button it gets is pressed, or chosen with the remote or the keyboard.
    const hand = (box, shows) => { let el = null, down = false; const show = () => { if (box.destroyed) return; shows(!!el && document.activeElement === el && (!!window.Remote || el.matches(':focus-visible')), down); draw(); }; return { show, takes(e) { if (el !== e) { el = e; for (const [t, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['pointerleave', false]]) on(e, t, () => { down = v && !e.disabled; show(); }); for (const t of ['focus', 'blur']) on(e, t, show); } show(); }, off() {} }; };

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
    function type(parent, x, y, f, color, { align = 'left', line, thick = 0 } = {}) { // line: [colour, how thick], around every letter
      if (line) { const box = group(parent, x, y), a = type(box, 0, 0, f, line[0], { align, thick: line[1] }), b = type(box, 0, 0, f, color, { align }); return { box, get w() { return b.w; }, ready(l) { a.ready(l); b.ready(l); }, set(t) { a.set(t); b.set(t); } }; }
      const box = group(parent, x, y), tint = hex(color), size = parseFloat(f.match(/([\d.]+)px/)[1]), all = []; let long = 0;
      const one = l => { const id = `t|${f}|${l}${thick ? '|' + thick : ''}`, w = measure(l, f), m = thick / 2; return [piece(id, [-size * .2 - m, -size * .8 - m, w + size * .4 + thick, size * 1.6 + thick], g => write2(g, l, f, thick)), w]; };
      return { box, get w() { return long; }, ready(letters) { for (const l of new Set(letters)) one(l); }, set(text) { const set = [...String(text)].map(one); long = set.reduce((n, [, w]) => n + w, 0); let at = align === 'left' ? 0 : align === 'right' ? -long : -long / 2; set.forEach(([t, w], i) => { const o = all[i] ||= pic(box, t, 0, 0, tint); face(o, t); o.visible = true; o.x = snap(at); at += w; }); all.slice(set.length).forEach(o => { o.visible = false; }); draw(); } };
    }
    const write2 = (g, l, f, thick) => { g.font = f; g.textBaseline = 'alphabetic'; const m = g.measureText('Hx'), y = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; g.fillStyle = g.strokeStyle = '#fff'; if (thick) { g.lineWidth = thick; g.lineJoin = 'round'; g.strokeText(l, 0, y); } g.fillText(l, 0, y); };
    // A thread that runs along a way, its end catching up with its head. way(0 to 1) gives [x, y].
    function strand(parent, name, color, way, ms = 620, { ease = 'soft', met = .55 } = {}) { // met: when its head gets there
      if (calm.matches) return; const t = piece('strand|' + name, [0, -7, 24, 14], g => { g.lineCap = 'butt'; for (const [c, w] of [['#1a0a3e66', 9], [color, 6], ['#ffffff70', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 0); g.stroke(); } }), N = 22, points = Array.from({ length: N }, () => { const [x, y] = way(0); return { x, y }; }), rope = new P.MeshRope({ texture: t, points, textureScale: 0 }); rope.visible = false; parent.addChild(rope);
      run(ms, v => { rope.visible = true; const head = Math.min(1, v / met), tail = Math.max(0, (v - met) / (1 - met)); points.forEach((p, i) => { [p.x, p.y] = way(tail + (head - tail) * i / (N - 1)); }); }, { ease, done: () => rope.destroy() });
    }

    /* ---------- Companions ---------- */
    // Held by the feet, w wide (its drawing is 120 by 140). act and nod: what someone else may move, the whole of it and its head (see frames). look and wins: as in Art.cat.
    const stageRun = run;
    function cat(parent, x, y, w, { i = 0, look = null, mood = 'idle', wins = 0, live = true, moods = [], paws = false } = {}) { // moods: those it will have, painted now. paws: it may clap
      const u = w / 120, id = `c|${i}|${w}|${look || ''}|${wins}|`, top = bodyOf(i, wins, look), kid = (e, c) => [...e.children].find(n => n.classList.contains(c)), bob = kid(top, 'bob'), tail = kid(bob, 'tail'), head = kid(bob, 'head'), parts = [...bob.children], t = parts.indexOf(tail), h = parts.indexOf(head), heads = [...head.children], first = heads.findIndex(n => n.classList.contains('m')), last = heads.findLastIndex(n => n.classList.contains('m'));
      const part = (name, nodes, px, py, skip) => { return known(id + name, () => { const a = art(nodes, u, skip); return a && piece(id + name, [a.box[0] - px * u, a.box[1] - py * u, a.box[2], a.box[3]], g => { g.translate(-px * u, -py * u); a.paint(g); }); }); }, put = (to, t) => t && pic(to, t);
      const run = (ms, f, o = {}) => { const go = stageRun(ms, v => { if (all.destroyed) go?.stop(); else f(v); }, { ...o, done: o.done && (() => { if (!all.destroyed) o.done(); }) }); return go; }; // it may leave before its movements end
      const all = group(parent, snap(x), snap(y)), hold = (to, px, py, qx, qy) => group(to, (px - qx) * u, (py - qy) * u); put(all, part('ground', [kid(top, 'ground')], 60, 138)); const act = group(all), jump = group(act), body = hold(jump, 60, 134, 60, 138);
      put(body, part('back', parts.slice(0, t), 60, 134)); const wag = hold(body, 84, 130, 60, 134); put(wag, part('tail', [tail], 84, 130)); put(body, part('body', parts.slice(t + 1, h), 60, 134)); const neck = hold(body, 60, 96, 60, 134), nod = group(neck); put(nod, part('head', heads.slice(0, first), 60, 96));
      const look1 = hold(nod, 60, 66, 60, 96), eyes = pic(look1, P.Texture.EMPTY), rest = pic(look1, P.Texture.EMPTY); put(nod, part('over', heads.slice(last + 1), 60, 96)); const crown = kid(bob, 'hat'); const worn = crown ? put(nod, part('crown', [crown], 60, 96, ['twinkle', 'halo'])) : null;
      const hands = paws && !calm.matches ? [...kid(bob, 'paws').children].map((n, j) => { const a = art([...n.children], u), t = a && piece(`paw|${i}|${w}|${j}`, a.box, a.paint), o = t && pic(body, t); if (o) o.visible = false; return o; }) : []; let clapping = null;
      const me = { box: all, i, w, look, wins, mood: '', jump, worn, crown: wins => put(nod, part('crown' + wins, [...read(Art.hat(wins)).children], 60, 96, ['twinkle', 'halo'])) }; let calmTo = null; // crown: one more, over what it wears
      me.act = act; me.nod = nod; me.u = u; me.clap = ms => me.pose('clap', ms);
      // The paws come out for a moment: POSES says where each one is on its way.
      me.pose = (name, ms) => { const p = POSES[name]; if (!p || !hands.length || all.destroyed) return; clapping?.(); const moves = hands.map((o, j) => { const way = p[j ? 'r' : 'l']; o.visible = false; return way && run(p.ms || ms, v => { let i = 1; while (i < way.length - 1 && v > way[i][0]) i++; const a = way[i - 1], b = way[i], q = eases.sine(Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0])))), at = n => a[n] + (b[n] - a[n]) * q; o.visible = true; o.position.set((at(1) - 60) * u, (at(2) - 134) * u); o.rotation = at(3) * Math.PI / 180; }, { loop: !!p.loop, ease: 'line' }); }), stop = clapping = () => { if (clapping !== stop) return; clapping = null; off(); for (const m of moves) m?.stop(); if (!all.destroyed) for (const o of hands) o.visible = false; draw(); }, off = after(p.loop ? ms : p.ms, stop); };
      me.jolt = (far = 5) => run(520, v => { jump.x = Math.sin(v * TAU * 2.5) * far * u * (1 - v); }, { ease: 'line', done: () => { jump.x = 0; } });
      const eye = [look1.x, look1.y]; let gone = ''; me.gaze = (a, b) => { const key = a.toFixed(1) + b.toFixed(1); if (key === gone || calm.matches) return; gone = key; to(look1, { x: eye[0] + a * 2.6 * u, y: eye[1] + b * 1.8 * u }, 140); }; // looks that way: a, b from -1 to 1
      me.tilt = (a, ms) => run(ms, v => { jump.rotation = a * Math.min(1, v * 6, (1 - v) * 6); }, { ease: 'line', done: () => { jump.rotation = 0; } });
      me.sink = () => run(520, v => { const q = Math.sin(v * Math.PI); jump.scale.set(1 + .08 * q, 1 - .14 * q); }, { ease: 'line', done: () => jump.scale.set(1) });
      const faces = m => { const e = heads.find(n => n.classList.contains('m-' + m)) || heads[first], lids = [...e.children].find(n => n.classList.contains('lids')); return [lids && part('eyes', [lids], 60, 66), part('m' + m, [...e.children], 60, 66, ['lids'])]; }; moods.forEach(faces);
      me.feel = (m, ms) => { if (all.destroyed) return; if (ms) { calmTo?.(); const was = calmTo ? me.home : me.mood; me.home = was; calmTo = after(ms, () => { calmTo = null; if (!all.destroyed) me.feel(was); }); } if (m === me.mood) return; me.mood = m; const [a, b] = faces(m); eyes.visible = !!a; if (a) face(eyes, a); rest.visible = !!b; if (b) face(rest, b); draw(); };
      me.hop = (far = 16) => { if (calm.matches) return; run(500, v => { const p = v < .35 ? v / .35 : v < .7 ? 1 - (v - .35) / .35 : 0, s = v < .35 ? p : v < .7 ? p - (1 - p) : -(1 - (v - .7) / .3); jump.y = -far * eases.up(p); jump.scale.set(1 - .02 * p + (s < 0 ? -.04 * s : 0), 1 + .04 * p + (s < 0 ? .05 * s : 0)); }, { ease: 'line', done: () => { jump.y = 0; jump.scale.set(1); } }); };
      if (live && !calm.matches) { // never two companions in step
        const o = { loop: true, back: true, idle: true, ease: 'sine' }, late = i * 311 % 1300; run(1300, v => body.scale.set(1 + .015 * v, 1 - .025 * v), { ...o, wait: -late }); run(1100, v => { wag.rotation = .157 * v; }, { ...o, wait: -late }); run(2600, v => { neck.rotation = .0436 * (2 * v - 1); }, { ...o, wait: -late }); run(4300, v => { eyes.scale.y = v > .95 ? Math.max(.08, Math.abs(1 - (v - .95) / .025)) : 1; }, { loop: true, idle: true, ease: 'line', wait: -late * 3 });
      }
      me.feel(mood); return me;
    }

    /* ---------- A winner's name ---------- */
    // One big letter of wool: { text, f, ink }, in the colour it is given; then how the letters come in and hop, each from its `home`: [y, turn].
    const wool = (l, i, font) => { const f = `400 ${l.f}px ${font}`, w = measure(l.text, f) + l.f * .5; return piece(`w|${l.text}|${i % 5}|${l.f}`, [-w / 2, -l.f * .75, w, l.f * 1.65], g => { const out = css('--out') || '#2a1c4d'; g.font = f; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const m = g.measureText('Hx'), y = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; g.lineWidth = .17 * l.f; for (const [dy, c, b] of [[.11, '#0006', .06], [.045, out, 0]]) { g.save(); g.shadowColor = c; g.shadowOffsetY = dy * l.f * k; g.shadowBlur = b * l.f * k; g.strokeStyle = '#fffaf0'; g.strokeText(l.text, 0, y); g.restore(); } g.strokeStyle = '#fffaf0'; g.strokeText(l.text, 0, y); g.fillStyle = l.ink; g.fillText(l.text, 0, y); }); };
    const spell = letters => letters.forEach((o, i) => { const [y, turn] = o.home; if (calm.matches) return; o.alpha = 0; stageRun(600, v => { o.alpha = Math.min(1, v * 2); const q = 1 - v; o.y = y - .8 * o.height * q * .6; o.rotation = turn + .44 * q; o.scale.set(1 - .6 * q); }, { ease: 'bounce', wait: i * 60, done: () => stageRun(3600, v => { const q = v < .12 ? Math.sin(v / .12 * Math.PI) : 0; o.y = y - q * .13 * o.height * .6; }, { loop: true, idle: true, ease: 'line', wait: 1000 + i * 30 }) }); });
    // The pink ribbon under a winner's name: its two ends are folded behind it. r: { text, em, w, h, paint, sign }, sign being a small picture on it.
    function ribbon(r) { const e = r.em, t = 1.9 * e, f = .8 * e, d = .42 * e, w = r.w, h = r.h, X = -w / 2, Y = -h / 2; return piece('ribbon|' + r.text + e.toFixed(1), [X - t - 4, Y - 1.2 * e, w + 2 * t + 8, h + 2.6 * e], g => { for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(X - t, Y + d); g.lineTo(X + f, Y + d); g.lineTo(X + f, Y + h + d); g.lineTo(X - t, Y + h + d); g.lineTo(X - t + .8 * e, Y + d + h / 2); g.closePath(); g.fillStyle = '#b0265a'; g.fill(); g.beginPath(); g.moveTo(X, Y + h); g.lineTo(X + f, Y + h); g.lineTo(X + f, Y + h + d); g.closePath(); g.fillStyle = '#64102f'; g.fill(); g.restore(); } shadow(g, '#3a0a2055', .12 * e, .3 * e, () => felt(g, X, Y, w, h, .35 * e, '#d9356f', 0)); felt(g, X, Y, w, h, .35 * e, '#d9356f', 200); g.fillStyle = '#ff8db4'; g.fillRect(X + .3 * e, Y, w - .6 * e, .1 * e); g.fillStyle = '#a5214f'; g.fillRect(X + .3 * e, Y + h - .14 * e, w - .6 * e, .14 * e); seam(g, X, Y, w, h, .35 * e, '#ffd9e6', 2, .3 * e); r.paint(g); if (r.sign) { g.save(); r.sign(g); g.restore(); } }); }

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
    function board(parent, x, y, w, { n = 4, letters, gold = -1, loose = false, watch = false }) { // loose: one plays on it, so each letter can move by itself. watch: loose, but nobody plays on this one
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
      if (!watch) for (let i = 0; i < letters.length; i++) for (const o of cell(i)) o.visible = false; if (!watch) for (const m of [3, 4, 5, 6, 7]) { const [sheet, kind] = Art.cord(m); for (const e of [1, 2, 't']) cord(kind + e, sheet); }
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
      // Something hits the letter i: it gives way with its tile, k says how much. The place under it is covered by the bare tray meanwhile.
      const hollow = i => { const t = piece(`bd|${w.toFixed(1)}|${n}|tray|${Art.skinned()}`, [-.27 * u, -.27 * u, (n + .54) * u, (n + .54) * u], g => art(nodes(Art.tray(n)), u).paint(g)), q = new P.Texture({ source: t.source, frame: new P.Rectangle(t.frame.x + (i % n + .27) * u, t.frame.y + (Math.floor(i / n) + .27) * u, u, u), defaultAnchor: { x: .5, y: .5 } }); off.push(() => q.destroy()); return q; }, plain = i => known(`${each1}p${i % 3}`, () => { const a = art(nodes(Art.tile(i, 0, 0)), u, ['lit']); return piece(`${each1}p${i % 3}`, a.box, a.paint); }), hit = new Map();
      if (watch) { letters.forEach((_, i) => { const [p, q] = mid(i), a = pic(under, hollow(i), p, q), b = pic(under, plain(i), p, q - .01 * u); a.visible = b.visible = false; hit.set(i, [a, b]); }); }
      me.bump = (i, list, o) => { if (!hit.has(i)) return; const [a, b] = hit.get(i), g = glyphs[i], on = i === gold ? [...rings.children] : []; a.visible = b.visible = true; for (const x of [g, ...on]) frames(x, list, o, [u, u]); const go = frames(b, list, o, [u, u]); go.onfinish = () => { a.visible = b.visible = false; }; };
      let halo = null; me.glow = on => { if (!on === !halo) return; if (!on) { halo.destroy(); halo = null; return draw(); } const s = n * u; halo = all.addChildAt(new P.Sprite({ texture: piece(`halo|${Math.round(w)}`, [-.5 * u, -.5 * u, s + u, s + u], g => { g.shadowColor = '#ffce3a'; g.shadowBlur = .3 * u * k; shape(g, -.2 * u, -.2 * u, s + .4 * u, s + .4 * u, .36 * u); g.fillStyle = '#ffce3a'; g.fill(); g.fill(); }) }), 0); draw(); };
      return me;
    }

    /* ---------- Wool in the air ---------- */
    let sky = null, puffs = null; // puffs: their sheet, kept
    // pom-poms, scraps, hearts and stars: one set of them, used again and again
    const fluff = () => sky && !sky.box.destroyed ? sky : sky = (() => { const box = new P.ParticleContainer({ texture: P.Texture.WHITE, boundsArea: new P.Rectangle(0, 0, W, H), dynamicProperties: { position: true, rotation: true, color: true, vertex: true, uvs: false } }), own = { box, free: [], live: [], go: null }, { s, map } = puffs ||= { s: page(1024, 1024, kept), map: new Map(), n: 0 }; own.of = (kind, color) => { const id = kind + color; if (!map.has(id)) { const i = puffs.n++ % 225, px = i % 15 * 68 + 2, py = Math.floor(i / 15) * 68 + 2; send(s, Fx.sprite(kind, color), px, py); map.set(id, tile(s, px, py, 64, 64, .5, .5)); } return map.get(id); }; root.box.addChild(box); off.push(() => { if (sky === own) sky = null; }); return own; })();
    // Paints now what will fly later: pom-poms of these kinds and colours, fireworks of these pairs of colours.
    const ready = ({ kinds = ['pom', 'scrap', 'star'], colors = Art.wools, works = [] }) => { const go = f => warming ? warming.push(f) : f(); for (const c of colors) for (const n of kinds) go(() => fluff().of(n, c)); for (const [a, b] of works) go(() => { raw('trail' + a, Fx.trail(a), 240, 9); raw('ring' + a + b, Fx.ring(a, b)); }); };
    const rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.floor(Math.random() * l.length)];
    function toss(list) { // each: x, y, vx, vy, size, life, g(ravity), drag, sway, spin, kind, color
      if (calm.matches) return; const f = fluff(); root.box.addChild(f.box); for (const b of list) { if (f.live.length > 2000) break; const t = f.of(b.kind, b.color), p = f.free.pop() || new P.Particle({ texture: t, anchorX: .5, anchorY: .5 }); p.texture = t; b.p = p; b.a = rnd(0, 6); b.ph = rnd(0, 6); p.scaleX = p.scaleY = 0; f.live.push(b); f.box.addParticle(p); } f.box.texture = f.live[0].p.texture; f.box.update(); let was = 0;
      if (!f.go || f.go.over) f.go = run(1e9, () => { const dt = was ? Math.min(.04, (now - was) / 1000) : .016; was = now; let gone = false; for (const b of f.live) { b.life -= dt; if (b.life <= 0 || b.y > H + 60) { gone = b.out = true; continue; } b.vy += b.g * dt; b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt; b.x += (b.vx + Math.sin(now / 300 + b.ph) * b.sway) * dt; b.y += b.vy * dt; b.a += b.spin * dt; const s = b.size * Math.min(1, b.life * 4) / (64 / k); b.p.x = b.x; b.p.y = b.y; b.p.rotation = b.a; b.p.scaleX = s; b.p.scaleY = b.kind === 'scrap' ? s * Math.cos(now / 160 + b.ph) : s; } if (gone) { const out = f.live.filter(b => b.out); f.live = f.live.filter(b => !b.out); f.box.removeParticle(...out.map(b => b.p)); for (const b of out) f.free.push(b.p); if (!f.live.length) f.go.over = true; } }, { ease: 'line' });
    }
    const bit = (x, y, a, v, o) => ({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rnd(14, 30), g: 900, drag: 1.2, sway: 0, spin: rnd(-6, 6), life: rnd(.7, 1.3), ...o });
    const burst = (x, y, n = 14, colors = Art.wools, kinds = ['pom', 'scrap'], power = 1) => toss(Array.from({ length: n }, () => bit(x, y, rnd(0, TAU), rnd(120, 520) * power, { kind: any(kinds), color: any(colors) })));
    const cannon = (side, n = 50) => toss(Array.from({ length: n }, () => bit(side < 0 ? -10 : W + 10, H * .85, side < 0 ? rnd(-1.35, -.7) : rnd(-2.44, -1.8), rnd(500, 1300), { kind: any(['pom', 'scrap', 'star']), color: any(Art.wools), life: rnd(1.6, 3), size: rnd(18, 38) })));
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
    // row(a, b, make): with make, what the row holds is made only when it comes near, or little by little while nothing scrolls. So a long page opens as fast as
    // a short one. make gets the row; nothing of it may be needed before (`all()` makes the whole list at once).
    function scroller(at, x, y, w, h, long) {
      const el = lay(document.createElement('div'), x, y, w, h), inner = document.createElement('div'), box = group(at.box, x, y), rows = [], mine = turn; el.className = 'scroller'; inner.style.cssText = `position:relative;height:${long}px`; el.append(inner); at.ui.append(el); let moved = -1e9, going = false;
      const make = l => { if (l.make) { const f = l.make; l.make = null; f({ box: l.o, ui: inner }); } }, near = (l, far) => l.b > el.scrollTop - far && l.a < el.scrollTop + h + far, see = () => { const s = el.scrollTop; box.y = snap(y - s); for (const l of rows) { l.o.visible = l.b > s - y - 40 && l.a < s + H - y + 40; } draw(); };
      // A few thousandths of a second in each image: what is in sight first, then what comes near and, once nothing scrolls, all the rest. Thrown fast over rows that
      // are not made yet, the list shows them an image or two later rather than stopping under the finger.
      const wait = () => { if (going || warming || !rows.some(l => l.make)) return; going = true; requestAnimationFrame(function step() {
        if (over || turn !== mine) return; if (!resting) { const from = performance.now(), mid = el.scrollTop + h / 2, still = from - moved > 160, left = rows.filter(l => l.make && (still || near(l, h / 2))).sort((p, q) => Math.abs(p.a - mid) - Math.abs(q.a - mid)); while (left.length && performance.now() - from < 5) make(left.shift()); draw(); if (still && !left.length) { going = false; return; } } requestAnimationFrame(step); }); };
      on(el, 'scroll', () => { moved = performance.now(); see(); }, { passive: true });
      return { box, ui: inner, el, all() { rows.forEach(make); }, get left() { return rows.filter(l => l.make).length; }, row(a, b, f) { const o = group(box), l = { o, a, b, make: f }; rows.push(l); o.visible = b > 0 && a < h + 40; if (f) { if (warming || near(l, 60)) make(l); else wait(); } return { box: o, ui: inner }; } };
    }

    // Behind the window of the room: a cloud drifts, snow or leaves fall, butterflies fly. The same ways as on the page (pages.css).
    const FALL = [[0, 0], [16, 155], [-10, 310], [14, 465], [0, 620]], FLY = [[0, 0], [60, -30], [20, 50], [-70, 10], [-30, -40]], along = (l, v, ease = q => q) => { const i = Math.min(3, Math.floor(v * 4)), q = ease(v * 4 - i); return [0, 1].map(c => l[i][c] + (l[i + 1][c] - l[i][c]) * q); };
    function outdoors(box) {
      const o = outside(W, H); if (!o) return; const view = group(box, o.x, o.y), glass = new P.Graphics(); view.scale.set(o.z); for (const p of o.panes) glass.poly(p).fill(0xffffff); view.addChild(glass); const air = group(view); air.mask = glass;
      const all = o.all.map(t => { const a = paint.art([t.e], o.z * t.k), hold = group(air, t.x, t.y); if (a) pic(hold, piece(`out|${document.body.dataset.place}|${t.kind}|${t.i}|${o.z.toFixed(4)}`, a.box, g => a.paint(g))).scale.set(1 / o.z); return { ...t, hold }; }), soft = q => q * q * (3 - 2 * q);
      const put = (kind, v) => { for (const t of all) if (t.kind === kind) { const [x, y] = kind === 'fall' ? along(FALL, (v + t.i * 1.7 / 13) % 1) : kind === 'cloud' ? [34 * t.k * v, 0] : along(FLY, Math.abs(1 - (v * 2 + t.i * 6 / 17) % 2), soft); t.hold.position.set(t.x + x, t.y + y); } };
      for (const [kind, ms, more] of [['cloud', 14000, { back: true, ease: 'sine' }], ['fall', 13000, { ease: 'line' }], ['flutter', 34000, { ease: 'line' }]]) if (all.some(t => t.kind === kind)) { put(kind, .3); if (!Fx.still.matches && !document.body.classList.contains('calm')) run(ms, v => put(kind, v), { loop: true, idle: true, ...more }); }
      return view;
    }
    // The garland of the room: its pompoms, each on its own hook, over the thread that the picture behind already shows (paint.hung).
    function garland(box, hung) {
      const view = outdoors(box);
      const poms = (hung?.poms || []).map(({ e, x, y }, i) => { const z = hung.z, a = paint.art([e], z), hold = group(box, hung.x + x * z, hung.y + (y - 9) * z); if (a) pic(hold, piece(`hang|${i}|${z.toFixed(4)}`, [a.box[0] - x * z, a.box[1] - (y - 9) * z, a.box[2], a.box[3]], g => { g.translate(-x * z, -(y - 9) * z); a.paint(g); })); return { hold, i }; }), rest = () => Fx.still.matches || !poms.length;
      let swing = null; const sway = () => { if (rest()) return; swing?.stop(); swing = run(2600, v => { for (const p of poms) p.hold.rotation = Math.sin((v * 2 - 1) * Math.PI / 2 + p.i * .7) * .07; }, { loop: true, back: true, idle: true, ease: 'sine' }); }; sway();
      return { shiver() { if (rest()) return; swing?.stop(); run(1700, v => { for (const p of poms) p.hold.rotation = Math.sin(v * Math.PI * 7 + p.i) * .3 * (1 - v); }, { ease: 'line', done: sway }); },
        light(v) { const c = ['6c', '60', '92'].reduce((n, h) => n * 256 + Math.round(parseInt(h, 16) + (255 - parseInt(h, 16)) * v), 0); for (const p of poms) for (const o of p.hold.children) o.tint = c; if (view) view.tint = c; draw(); } }; // 1: as always, 0: the room is dark
    }
    // A movement written as the styles write one: a list of { transform, opacity, offset }. o rests at 0, 0 of its parent unless it stood elsewhere when it
    // first moved; size: what its percentages are of, px: what one of its pixels is worth. Each new movement of o takes the place of the one before.
    function frames(o, list, { duration = 300, delay = 0, easing = 'linear', iterations = 1, direction, idle } = {}, size = [0, 0], px = 1) {
      if (o.destroyed) return { onfinish: null, cancel() {} }; // its screen has just gone
      const home = o.home1 ||= [o.x, o.y], keys = spaced(list).map(f => ({ at: f.offset, ease: f.easing && curve(f.easing), alpha: f.opacity, ...moved(f.transform, size, px) })), ease = curve(easing), back = direction === 'alternate', seen = keys.filter(k => k.alpha !== undefined);
      const mix = (a, b, v, k) => a[k] + (b[k] - a[k]) * v, part = (l, v) => { let i = 1; while (i < l.length - 1 && v > l[i].at) i++; const a = l[i - 1], b = l[i]; v = b.at > a.at ? (v - a.at) / (b.at - a.at) : 1; return [a, b, a.ease ? a.ease(Math.min(1, v)) : v]; };
      const put = v => { const [a, b, q] = part(keys, v); o.position.set(home[0] + mix(a, b, q, 'x'), home[1] + mix(a, b, q, 'y')); o.rotation = mix(a, b, q, 'turn'); o.scale.set(mix(a, b, q, 'w'), mix(a, b, q, 'h')); if (seen.length > 1) { const [a, b, q] = part(seen, v); o.alpha = mix(a, b, q, 'alpha'); } }, rest = () => { o.position.set(...home); o.rotation = 0; o.scale.set(1); if (seen.length > 1) o.alpha = 1; };
      o.going?.cancel(); const me = { onfinish: null, cancel() { go?.stop(); if (!o.destroyed && o.going === me) { o.going = null; rest(); } } }; o.going = me; const loop = iterations === Infinity;
      const go = run(loop ? duration : duration * iterations, v => { if (o.destroyed) return go?.stop(); if (!loop && iterations > 1) { const n = Math.min(iterations - 1, Math.floor(v * iterations)); v = v * iterations - n; if (back && n % 2) v = 1 - v; } put(ease(v)); }, { ease: 'line', wait: delay, loop, back: loop && back, idle, done: () => { if (o.destroyed || o.going !== me) return; o.going = null; rest(); me.onfinish?.(); } }); return me;
    }
    // Writing of letters that are not known yet, with a line of another colour around them.
    const figure = (parent, name, markup, size, px = 0, py = 0, mood) => { const a = drawing(markup, size, mood); return pic(parent, piece(`${name}|${size.toFixed(1)}`, [-size / 2 - 2, -a.h / 2 - 2, size + 4, a.h + 4], g => a.paint(g, 0, 0)), px, py); };
    /* ---------- The clock of a round: wool that is used up, its ball at the end ---------- */
    function dial(parent, { x, y, d }) {
      const C = day() ? { disc: ['#2f6b78', '#1d4650'], well: '#12333b', hoop: '#7fb8b0' } : { disc: ['#58418f', '#3a2a6c'], well: '#1d1440', hoop: '#7a62c4' }, F = s => font(s), z = d / 200, box = group(parent, x, y), sets = {}; let now = null, said = '', goal = 1, held = 1;
      pic(box, piece(`disc|${d}`, [-d / 2 - 4, -d / 2 - 4, d + 8, d * 1.06 + 12], g => { const r = d / 2, disc = (dy, rr, c) => { g.beginPath(); g.arc(0, dy, rr, 0, 7); g.fillStyle = c; g.fill(); }; disc(d * .055, r, C.well); disc(0, r + 2, C.hoop); const G = g.createRadialGradient(0, -d * .12, 0, 0, -d * .12, d * .8); G.addColorStop(0, C.disc[0]); G.addColorStop(.72, C.disc[1]); disc(0, r, G); }));
      const make = last => {
        const all = group(box), ring = [[last ? '#ffc65c' : '#f08fbb', 15, [], 1], [last ? '#d98222' : '#c9578f', 15, [1.6, 5.2], 1], [last ? '#fff0b8' : '#ffd0e3', 3, [3.4, 3.4], .75]], id = `${d}|${last}`;
        pic(all, piece('dial|' + id, [-d / 2, -d / 2, d, d], g => { for (const [c, w, dash, a] of ring) { g.globalAlpha = a; g.beginPath(); g.arc(0, 0, 84 * z, -Math.PI / 2, Math.PI * 1.5); g.strokeStyle = c; g.lineWidth = w * z; g.setLineDash(dash.map(v => v * z)); g.stroke(); } }));
        const hw = 9 * z, points = Array.from({ length: 73 }, () => ({ x: 0, y: -84 * z })), rope = all.addChild(new P.MeshRope({ texture: piece('spent|' + id, [0, -hw - 1, 8, 2 * hw + 2], g => { g.fillStyle = C.well; g.fillRect(0, -hw, 8, 2 * hw); }), points, textureScale: 0 })), turn = group(all), b = 48 * z;
        pic(turn, piece('dialball|' + id, [-b / 2, -b / 2, b, b], g => g.drawImage(im(last ? 'ball-gold' : 'ball-pink'), -b / 2, -b / 2, b, b)), 0, -84 * z); const size = d * (last ? .62 : .33), low1 = type(all, 0, size * .05, F(size), '#000', { align: 'center' }), top = type(all, 0, 0, F(size), last ? '#ffd65c' : '#fff6e6', { align: 'center' }); low1.box.alpha = .33; for (const t of [low1, top]) t.ready(last ? '0123456789' : '0123456789:');
        return { all, text(t) { low1.set(t); top.set(t); }, turn(v) { const a = (1 - v) * Math.PI * 2; rope.visible = a > .01; points.forEach((p, i) => { const q = a * i / 72 - Math.PI / 2; p.x = Math.cos(q) * 84 * z; p.y = Math.sin(q) * 84 * z; }); turn.rotation = a; } };
      };
      for (const l of [false, true]) { sets[l] = make(l); sets[l].all.visible = false; }
      return { box, set(text, left, last) { const s = sets[!!last], fresh = s !== now; if (fresh) { if (now) now.all.visible = false; now = s; s.all.visible = true; s.turn(held); } if (fresh || text !== said) { s.text(text); said = text; } if (left !== goal) { const a = held; goal = left; run(Math.abs(left - a) < .1 ? 950 : 1, v => { if (goal !== left) return; held = a + (left - a) * v; now.turn(held); }, { ease: 'line' }); } draw(); } }; // it runs on from one second to the next
    }
    const S = { garland, frames, figure, dial, W, H, k, root: null, gl, app, ui, to, run, after, draw, clear, back, warm, aside, cover, piece, raw, pic, face, group, type, strand, wool, spell, ribbon, turnTo, button, hand, panel, sewn, cat, spool, board, burst, confetti, cannon, toss, ready, rocket, zone, scroller, snap, watch: f => { seen = f; }, sheets: () => kept.pages.length + brief.pages.length + walls.size, painted: () => painted - ahead, dots: () => [kept, brief, wallStore].flatMap(s => s.pages).reduce((n, p) => n + p.pixelWidth * p.pixelHeight, 0), get now() { return now; }, lost: () => gl.isContextLost(),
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
  // A card that is violet by night, with a light edge.
  function plate(g, w, h, r = 28) { if (day()) return card(g, 0, 0, w, h); shadow(g, '#0d062a66', 14, 18, () => { shape(g, 0, 8, w, h, r); g.fillStyle = '#1c1240'; g.fill(); }); shape(g, 0, 8, w, h, r); g.fillStyle = '#1c1240'; g.fill(); felt(g, 0, 0, w, h, r, '#30225f', 256); shape(g, 1.5, 1.5, w - 3, h - 3, r - 1.5); g.strokeStyle = '#9b86e6'; g.lineWidth = 3; g.stroke(); }
  // A title on its cloth label, hung by two threads; x, y: its middle; hang: how long the threads are. Gives back its size.
  function title(g, text, x, y, size, hang = .94 * size, { cloth = '#fff4dc', lip = '#c9a876', ink = day() ? '#1d434d' : '#46308f', thread = '#e0527f' } = {}) {
    const f = font(size), w = measure(text, f) + 1.7 * size, h = 1.05 * size + .7 * size, r = .42 * size; g.save(); g.translate(x, y); g.rotate(-1.2 * Math.PI / 180); g.translate(-w / 2, -h / 2);
    for (const at of [.16 * w, .84 * w - 3]) for (let v = .16 * size; v > -hang; v -= 6) { g.fillStyle = '#fff3dc'; g.fillRect(at, v - 4, 3, 4); g.fillStyle = '#d9b98a'; g.fillRect(at, v - 6, 3, 2); }
    shadow(g, '#1b0f4466', .3 * size, .4 * size, () => { shape(g, 0, 0, w, h, r); g.fillStyle = lip; g.fill(); }); shape(g, 0, .14 * size, w, h, r); g.fillStyle = lip; g.fill(); felt(g, 0, 0, w, h, r, cloth, 220); seam(g, 0, 0, w, h, r, thread, 2.5, 4.5); write(g, text, w / 2, h / 2 - .05 * size, f, ink); g.restore(); return [w, h];
  }
  // The place behind the game as it stands now, with what lives in it, from the page itself. places(): the pictures it takes.
  const lays = (now = document.body.dataset.scene) => { return [...document.querySelectorAll('#room > .lay')].filter(e => e.classList.contains(now)); }, living = (now = document.body.dataset.scene) => [...document.querySelectorAll(`#room > .alive > .lay.${now} img`)], fileOf = e => getComputedStyle(e).backgroundImage.match(/([\w-]+)\.webp/)?.[1];
  const sceneryFiles = now => [...lays(now).map(fileOf), ...living(now).map(e => e.getAttribute('src').slice(0, -5)), ...['sky', 'garland'].flatMap(n => sheetsIn(document.querySelector('#room > .' + n)?.innerHTML || ''))].filter(Boolean);
  // The thread of the garland and its lamps, where the room has them. lit: the lamps are on.
  function hung(lit) {
    const g0 = document.querySelector('#room > .garland'); if (!g0 || getComputedStyle(g0).display === 'none') return null;
    const [vx, vy, vw] = g0.getAttribute('viewBox').split(' ').map(Number), r = g0.getBoundingClientRect(), z = r.width / vw, x = r.left - vx * z, y = r.top - vy * z, bulb = lit ?? +getComputedStyle(g0.querySelector('.bulb')).opacity, all = [...g0.children], lines = all.filter(e => e.matches('.string,.bulb'));
    return { x, y, z, key: [x, y, z, bulb], poms: all.filter(e => e.localName === 'g').map(e => { const [x, y] = e.getAttribute('transform').match(/-?[\d.]+/g).map(Number); return { e, x, y }; }), paint(g) { g.save(); g.translate(x, y); paint.art(lines, z, [], n => n.matches('.bulb') ? { a: bulb } : null)?.paint(g); g.restore(); } };
  }
  // The room behind a screen of this stage (day, night or party), to be painted now or while another one is on view: its light comes from the stage and
  // not from the page, which is still in the light of the screen before. key: the same one each time, or the picture is painted again.
  function behind(stage, W, H) {
    const d = document.body.dataset, now = lightOf(stage), lamps = hung(now === 'day' ? 0 : now === 'party' || !d.place ? 1 : .75);
    return { now, hung: lamps, key: JSON.stringify(['play', now, d.place, W, H, lamps?.key]), paint(g) { scenery(g, W, H, now, true); lamps?.paint(g); } };
  }
  // What moves behind the window: the cloud, snow, leaves or butterflies. z and x, y: where the window's picture stands. panes: the glass, as corners.
  function outside(W, H, now = document.body.dataset.scene) {
    const sky = document.querySelector('#room > .sky'); if (!sky) return null; const [, , vw, vh] = sky.getAttribute('viewBox').split(' ').map(Number), z = Math.max(W / vw, H / vh);
    const panes = [...sky.querySelectorAll('clipPath path')].flatMap(p => p.getAttribute('d').split('Z').filter(Boolean).map(d => { let x = 0, y = 0; return [...d.matchAll(/([MVL])([^MVL]+)/g)].flatMap(([, c, n]) => { const l = n.trim().split(' ').map(Number); if (c === 'V') y = l[0]; else [x, y] = l; return [x, y]; }); }));
    const seen = new Set(), all = [...sky.querySelectorAll('.cloud,.fall,.flutter')].filter(e => { const l = e.closest('.lay'), id = e.outerHTML; if (l && !l.classList.contains(now) || seen.has(id)) return false; seen.add(id); return true; }).map(e => { const box = e.matches('.cloud') && e.parentNode.getAttribute('transform').match(/-?[\d.]+/g).map(Number); return { e, kind: e.classList[0], i: +(e.getAttribute('style')?.match(/--i:(\d+)/)?.[1] || 0), x: box ? box[0] : 0, y: box ? box[1] : 0, k: box ? box[2] : 1 }; });
    return panes.length && all.length ? { x: (W - vw * z) / 2, y: H - vh * z, z, panes, all } : null;
  }
  // now: another light than the one that is on. still: without what `outside` tells, which the stage shows itself
  function scenery(g, W, H, now = document.body.dataset.scene, still = false) {
    for (const e of lays(now)) { const p = im(fileOf(e)), z = Math.max(W / p.naturalWidth, H / p.naturalHeight); g.drawImage(p, (W - p.naturalWidth * z) / 2, H - p.naturalHeight * z, p.naturalWidth * z, p.naturalHeight * z); }
    for (const e of living(now)) { const r = e.getBoundingClientRect(), o = +getComputedStyle(e).opacity; if (r.width && o) { g.globalAlpha = o; g.drawImage(im(e.getAttribute('src').slice(0, -5)), r.left, r.top + H - innerHeight, r.width, r.height); } } g.globalAlpha = 1;
    const sky = document.querySelector('#room > .sky'); if (!sky) return; const [, , vw, vh] = sky.getAttribute('viewBox').split(' ').map(Number), z = Math.max(W / vw, H / vh);
    g.save(); g.translate((W - vw * z) / 2, H - vh * z); art([...sky.children], z, ['twinkle'], n => { const c = n.classList; if (c.contains('lay')) return c.contains(now) ? null : false; const s = getComputedStyle(n); if (c.contains('snowhill')) return { fill: s.fill, a: +s.opacity }; if (c.contains('firlights')) return now === 'day' ? false : { a: 1 }; if (c.contains('cloud') || c.contains('fall') || c.contains('flutter')) return still ? false : s.transform === 'none' ? null : { m: new DOMMatrix(s.transform) }; return null; })?.paint(g); g.restore();
  }
  // The room, as it stands behind every screen.
  const room = (g, W, H) => { const p = im(room.file(W, H)), z = Math.max(W / p.naturalWidth, H / p.naturalHeight), w = p.naturalWidth * z, h = p.naturalHeight * z; g.drawImage(p, (W - w) / 2, H - h, w, h); if (!day()) { g.fillStyle = '#170d3366'; g.fillRect(0, 0, W, H); } };
  room.file = (W, H) => `room-${day() ? 'day' : 'night'}-${H > W ? 'tall' : 'wide'}`;
  return { get age() { return age; }, spent, chosen, next, open, load, need, have: names => names.every(n => pictures.get(n)?.im.naturalWidth), sheetsIn, paint: { ...paint, figure, cloth, card, plate, title, room, scenery, sceneryFiles, outside, hung, behind }, css, day, hex };
})();
window.Knit = Knit;
