// The journey, drawn by knit.js on the stage of hall.js: its map, a page of its own, and the end of one of its boards, which ledger.js puts above the board and its words.
// pages.js says what there is to show.
//   m: { kind: 'map', title, sum, cat, look, back, on: there is a world before, after, stops: [{ n, stars, shut }], at: the chosen one, or -1, next: { title, lines, go }, mine: what the button of a place that was won says }
//   end: { pic: { cat, look, mood }, title, stars, reached: [number, words], coins, goal, path: { did, stars, say, now, next, far, lost }, prize: { title, say }, buttons: [{ at, text, act, id, hot }], wear: { icons, text } }
const Trail = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ink = () => Knit.day() ? '#23465a' : '#fff6e6';
  const halo = () => `color-mix(in srgb, ${Knit.css('--halo')} 84%, transparent)`, headArt = (f, mood) => Art.head(f.cat, mood, f.look);
  const FELTS = [['#f0705a', '#a83c2b'], ['#f5a93c', '#a9680f'], ['#4fbd98', '#23775b'], ['#5fb0ea', '#2b6da3'], ['#a58bee', '#6348b0'], ['#ff8fb2', '#b94a72']], CROWN = ['#8b74e6', '#4b3799'];
  // The path goes up on a phone held upright and across on a wide screen: same stops, two drawings. In hundredths of its place.
  const TALL = [[14, 91], [44, 78], [84, 65], [60, 47], [18, 41], [16, 22], [52, 11], [87, 9]], WIDE = [[6, 76], [17, 40], [30, 68], [43, 32], [57, 64], [69, 28], [81, 60], [94, 32]];
  const ways = (at, up) => at.slice(1).map(([x, y], n) => { const i = n + 1, [a, b] = at[n]; return up && Math.abs(a - x) < 30 && Math.abs(b - y) > 12 ? [a + (i === 3 ? 14 : -14), b - (b - y) * .4, x + (i === 3 ? 30 : -12), y + (b - y) * .2, x, y] : [(a + x) / 2, b, (a + x) / 2, y, x, y]; });
  const tabsHigh = (H, down) => { const e = document.querySelector('#tabs'), r = e && !e.hidden ? e.getBoundingClientRect() : null; return r?.height ? H - r.top : down; };
  // Wool laid along a way: its edge, then its threads across.
  const wool = (g, way, k) => { g.lineCap = 'round'; g.lineJoin = 'round'; P().shadow(g, '#1c103855', 6 * k, 5 * k, () => { g.strokeStyle = '#a84468'; g.lineWidth = 19 * k; g.stroke(way); }); g.lineCap = 'butt'; g.strokeStyle = '#ff9db4'; g.lineWidth = 14 * k; g.setLineDash([7 * k, 2.5 * k]); g.stroke(way); g.setLineDash([]); };
  // A disc of felt, sewn all around, `d` wide around the middle.
  const disc = (g, d, [c, e], { seam = '#fffc', line = 2.5, inset = 8, lip = 5 } = {}) => { const z = d / 66, r = d / 2; P().shadow(g, '#1c103855', 6 * z, 5 * z, () => { g.beginPath(); g.arc(0, lip * z, r, 0, 7); g.fillStyle = e; g.fill(); }); g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.fillStyle = c; g.fillRect(-r, -r, d, d); P().multiply(g, () => { g.fillStyle = P().weave(g, 'felt', -r, -r, 200); g.fillRect(-r, -r, d, d); }); const G = g.createRadialGradient(-.15 * d, -.2 * d, .1 * d, 0, 0, r); G.addColorStop(0, '#ffffff30'); G.addColorStop(.7, '#fff0'); G.addColorStop(1, '#1c103830'); g.fillStyle = G; g.fillRect(-r, -r, d, d); g.restore();
    const q = r - inset * z, n = Math.round(2 * Math.PI * q / (11 * z)), a = 2 * Math.PI * q / n; g.beginPath(); g.arc(0, 0, q, 0, 2 * Math.PI); g.strokeStyle = seam; g.lineWidth = line * z; g.setLineDash([.62 * a, .38 * a]); g.stroke(); g.setLineDash([]); };
  const number = (g, t, size) => P().write(g, String(t), 0, -.02 * size, F(size), '#fff', { under: ['#0006', .07 * size] });
  const three = (g, n, x, y, z) => [0, 1, 2].forEach(i => { g.save(); g.translate(x + (i - 1) * 1.02 * z, y); Porch.star(g, z, i < n); g.restore(); });

  /* ---------- The map ---------- */
  const files = m => [...new Set(['felt', 'stitch', 'pill-hot', ...P().sceneryFiles(), ...Knit.sheetsIn(Art.cat(m.cat, 'happy', 0, m.look) + Art.crownIcon(3) + Art.lock(0))])];
  function layout(m, W, H, [up, down]) {
    const wide = W > H, flat = H < 520, k = m.tv ? Math.min(W / 960, H / 540) : wide ? 1 : clamp(W / 411, .78, 1.15), full = Math.min(W - 28 * k, wide ? 760 * k : 520), x0 = (W - full) / 2, mid = W / 2, low = tabsHigh(H, down), at = { W, H, k, f: k, spots: {}, wide };
    const size = fit(m.title, 31 * k, full - 190 * k), ty = up + (flat ? 38 : H < 640 ? 70 : 102) * k, ay = wide ? ty : Math.max(ty, up + 54 + 24 * k); at.title = { lines: [m.title], size, x: mid, y: ty, hang: (flat ? 18 : wide ? 26 : 44) * k };
    // The arrows stay clear of the buttons at the top.
    const aw = 62 * k, ah = 48 * k; at.spots.before = { x: x0, y: ay - ah / 2, w: aw, h: ah }; at.spots.after = { x: x0 + full - aw, y: ay - ah / 2, w: aw, h: ah };
    const half = (long(m.title, size) + 1.7 * size) / 2; at.sum = flat ? { x: mid + half + 62 * k, y: ty } : { x: mid, y: ty + 46 * k };
    const top = flat ? ty + 30 * k : ty + 66 * k, pad = 20 * k, goW = m.next.go ? Math.min(.44 * full, long(m.next.go, 22 * k) + 62 * k) : 0, room = full - 2 * pad - (goW ? goW + 10 * k : 0), ts = 15.5 * k; at.says = m.next.lines.flatMap(t => P().lines(t, F(ts, 700), room));
    const ch = Math.max(goW ? 62 * k : 0, (m.next.title ? 29 * k : 0) + at.says.length * 1.28 * ts) + 30 * k, cy = H - low - ch - (flat ? 8 : 14) * k; at.card = [x0, cy, full, ch]; at.ts = ts; at.pad = pad; if (goW) at.spots.go = { x: x0 + full - pad * .8 - goW, y: cy + ch / 2 - 29 * k, w: goW, h: 56 * k };
    let end = cy - 12 * k; if (m.mine) { const s = 16 * k, bw = Math.min(full, long(m.mine, s, 900) + 46 * k), bh = 44 * k; at.mine = s; at.spots.mine = { x: mid - bw / 2, y: end - bh, w: bw, h: bh }; end -= bh + 8 * k; }
    // The path has what is left.
    const high = Math.max(90 * k, end - top - (wide ? 6 : 20) * k), plan = wide ? WIDE : TALL, tall1 = wide ? Math.min(high, 340 * k) : Math.min(high, 520 * k), py = top + (high - tall1) / 2, d = Math.min(66 * k, wide ? .34 * tall1 : .2 * tall1), put = ([x, y]) => [x0 + x / 100 * full, py + y / 100 * tall1]; at.d = d; at.path = [x0 - 30 * k, py - 30 * k, full + 60 * k, tall1 + 60 * k]; at.points = plan.map(put); at.way = ways(plan, !wide).map(w => [...put(w), ...put(w.slice(2)), ...put(w.slice(4))]);
    at.stops = at.points.map(([x, y], i) => { const z = i === 7 ? 1.33 * d : i === m.at ? 1.27 * d : d; at.spots['knot' + i] = { x: x - z / 2 - 3, y: y - z / 2 - 3, w: z + 6, h: z + 6, round: true }; return { x, y, d: z }; });
    if (m.at >= 0) { const q = at.stops[m.at], w = Math.min(96 * k, 1.45 * d); if (wide) at.cat = { x: q.x, y: q.y - .3 * q.d, w: w * .84 }; else { const side = plan[m.at][0] > 70 ? -1 : 1, last = m.at === 7; at.cat = { x: q.x + side * .78 * w, y: q.y + (last ? 1.15 : .22) * w, w }; } }
    return at;
  }
  function build(S, m, at) {
    const K = Porch.kit(S, m, at), { desk, ui, crowd, id } = K, { k } = at, [px, py, pw, ph] = at.path; K.sign(at.title);
    { const s = 19 * k, w = long(m.sum, s) + 2.9 * s, h = 1.75 * s; S.pic(ui, S.piece(id('sum', m.sum, s), [-w / 2, -h / 2, w, h], g => { P().shape(g, -w / 2, -h / 2, w, h, .5 * s); g.fillStyle = halo(); g.fill(); g.save(); g.translate(-w / 2 + 1.15 * s, 0); Porch.star(g, 1.05 * s, true); g.restore(); P().write(g, m.sum, .5 * s, 0, F(s), Knit.css('--fg')); }), at.sum.x, at.sum.y); }
    S.pic(desk, S.piece(id('way', at.wide, pw, ph), [0, 0, pw, ph], g => { g.translate(-px, -py); const w = new Path2D(); w.moveTo(...at.points[0]); for (const c of at.way) w.bezierCurveTo(...c); wool(g, w, at.d / 66); }), px, py);
    at.stops.forEach((q, i) => {
      const s = m.stops[i], on = i === m.at, z = q.d, o = S.group(desk, S.snap(q.x), S.snap(q.y)), last = i === 7, under = s.stars ? .36 * at.d : 0; S.pic(o, S.piece(id('knot', i, z, s.stars, s.shut, on), [-.75 * z, -.62 * z, 1.5 * z, 1.35 * z + under + 8], g => {
        const [c, e] = last ? CROWN : FELTS[i % 6]; disc(g, z, [s.shut && !last ? `color-mix(in oklab, ${c}, #c3b8d6 40%)` : c, e], on ? { seam: '#ffe27a', line: 3, inset: 8.5 } : last ? { seam: '#ffd75e' } : {});
        if (last) P().figure(Art.crownIcon(3), .6 * z).paint(g, 0, -.01 * z); else number(g, s.n, (on ? .43 : .42) * z); if (s.shut) P().figure(Art.lock(0), .4 * at.d).paint(g, .36 * z, .36 * z);
        if (s.stars) { const u = .29 * at.d, y = z / 2 + .25 * at.d, w = 3.5 * u; P().shape(g, -w / 2, y - .62 * u, w, 1.24 * u, .6 * u); g.fillStyle = Knit.day() ? '#fffaf0' : '#2b2058e0'; g.fill(); three(g, s.stars, 0, y, u); } }));
      K.hit('knot' + i, o, 3 * k); K.hits.get('knot' + i).off = () => {}; // a closed one has its lock
    });
    K.card(at.card, 26 * k); const [x, y, w, h] = at.card, high = (m.next.title ? 29 * k : 0) + at.says.length * 1.28 * at.ts; S.pic(desk, S.piece(id('next', JSON.stringify(m.next), w, h), [0, 0, w, h], g => { let v = (h - high) / 2; if (m.next.title) { P().write(g, m.next.title, at.pad, v + 13 * k, F(23 * k), ink(), { align: 'left' }); v += 29 * k; } at.says.forEach((s, i) => P().write(g, s, at.pad, v + (i + .5) * 1.28 * at.ts, F(at.ts, 700), ink(), { align: 'left' })); }), x, y);
    if (m.next.go) K.button('go', m.next.go, 'hot', 22 * k); if (m.mine) K.button('mine', m.mine, 'line', at.mine); K.button('before', '‹', 'line', 30 * k); K.button('after', '›', 'line', 30 * k);
    const cat = at.cat && K.pet(crowd, at.cat); return { hits: K.hits, page: K.page, ink: K.ink, cat };
  }

  /* ---------- The end of a board ---------- */
  // Above the board: first what moves (the companion, its sign, the stars), then the rest, on the ledger's pen `c`.
  function top(e, W, up, k) { const mid = W / 2, size = 31 * k, lines = P().lines(e.title, F(size), Math.min(W - 90 * k, 420 * k)), cat = { x: mid, y: up + 146 * k, w: 112 * k }, sh = lines.length * 1.1 * size + .65 * size, y = cat.y + sh / 2 - 2 * k, z = 60 * k; return { cat, sign: { lines, size, x: mid, y, hang: 40 * k }, stars: [-1, 0, 1].map(i => ({ x: mid + i * 1.05 * z, y: y + sh / 2 + 15 * k + z / 2, size: z })), end: y + sh / 2 + 15 * k + z + 10 * k }; }
  function rest(c, e) {
    const { w, k, t, put } = c, mid = w / 2; let y = 0;
    { const big = 27 * k, s = 17 * k, cs = 16 * k, a = long(e.reached[0], big), b = long(e.reached[1], s, 800), one = a + 6 * k + b + 1.5 * s, h = 38 * k, cw = e.coins ? long(e.coins, cs, 900) + 48 * k : 0, both = one + (cw ? 9 * k + cw : 0), stack = both > w, x = stack ? mid - one / 2 : mid - both / 2;
      put(0, h, g => { P().shape(g, x, 0, one, h, .5 * h); g.fillStyle = halo(); g.fill(); P().write(g, e.reached[0], x + .75 * s, h / 2, F(big), Knit.css('--fg'), { align: 'left' }); P().write(g, e.reached[1], x + .75 * s + a + 6 * k, h / 2 + 1.5 * k, F(s, 800), Knit.css('--fg'), { align: 'left' }); });
      if (cw) { const cx = stack ? mid - cw / 2 : x + one + 9 * k, cy = stack ? h + 7 * k : 0; put(cy, cy + h + 6 * k, g => { P().shape(g, cx, cy + 4 * k, cw, h - 3 * k, .5 * h); g.fillStyle = '#b57a12'; g.fill(); P().shape(g, cx, cy, cw, h - 3 * k, .5 * h); g.fillStyle = '#ffd45c'; g.fill(); const d = 24 * k; g.drawImage(P().im('button'), cx + 9 * k, cy + (h - 3 * k - d) / 2, d, d); P().write(g, e.coins, cx + 38 * k, cy + (h - 3 * k) / 2, F(cs, 900), '#33245e', { align: 'left' }); }); if (stack) y += h + 7 * k; } y += h + 8 * k; }
    if (e.goal) y = c.strip(P().lines(e.goal, F(15 * k, 700), w - 30 * k), mid, y, 15 * k) + 12 * k; else y += 4 * k;
    const q = e.path, y0 = y, stop = (g, x, v, d, n, felt) => { g.save(); g.translate(x, v); disc(g, d, felt, { seam: '#ffffffbf', line: 2, inset: 7 }); number(g, n, .48 * d); g.restore(); }, glow = (g, x, v, r) => { const G = g.createRadialGradient(x, v, 0, x, v, r); G.addColorStop(0, '#ffd76a99'); G.addColorStop(1, '#ffd76a00'); g.fillStyle = G; g.fillRect(x - r, v - r, 2 * r, 2 * r); }, plate = (a, h) => put(a - 4, a + h + 14 * k, g => { g.save(); g.translate(0, a); P().plate(g, w, h, 22 * k); g.restore(); }), GREEN = ['#2fa577', '#14694a'], PINK = ['#ff4583', '#9b1750'], FAR = ['#6a58a8', '#40317a'], good = Knit.day() ? '#1d7a55' : '#8ff0c4';
    if (q.next === undefined) { // nothing after it: this stop alone, won or still to win
      const h = 92 * k, s = 16 * k, room = w - 60 * k - 52 * k - 58 * k - 28 * k - (q.stars ? 74 * k : 0), l = P().lines(q.say, F(s, 800), room), lw = Math.max(...l.map(x => long(x, s, 800))), all = 52 * k + 14 * k + 58 * k + 14 * k + (q.stars ? 74 * k : 0) + lw, x = mid - all / 2, v = y0 + h / 2; plate(y0, h); put(y0, y0 + h, g => { P().figure(headArt(e.pic, e.pic.mood), 56 * k, e.pic.mood).paint(g, x + 26 * k, v); if (q.lost) glow(g, x + 95 * k, v, 50 * k); stop(g, x + 95 * k, v, 58 * k, q.did, q.lost ? PINK : GREEN); if (q.stars) three(g, q.stars, x + 138 * k + 30 * k, v, 20 * k); l.forEach((t1, i) => P().write(g, t1, x + all - lw, v + (i - (l.length - 1) / 2) * 1.2 * s, F(s, 800), q.lost ? t.ink : good, { align: 'left' })); }); y += h;
    } else {
      const h = 152 * k, v = y0 + 60 * k, a = 56 * k, far = q.far !== undefined, n = w - (far ? 128 : 70) * k, z = w - 44 * k, s = 14.5 * k; plate(y0, h); put(y0, y0 + h, g => {
        const way = new Path2D(); way.moveTo(a, v + 6 * k); way.bezierCurveTo(a + .33 * (n - a), v + 30 * k, a + .68 * (n - a), v + 30 * k, n, v + 2 * k); g.lineCap = 'round'; for (const [c1, l, d] of [['#7a4a12', 13, []], ['#ffc24a', 9, []], ['#fff2c4', 2.5, [7, 6]]]) { g.strokeStyle = c1; g.lineWidth = l * k; g.setLineDash(d.map(x => x * k)); g.stroke(way); } g.setLineDash([]);
        glow(g, n, v, 58 * k); stop(g, a, v, 54 * k, q.did, GREEN); stop(g, n, v, 68 * k, q.next, PINK); if (far) { g.fillStyle = Knit.day() ? '#a79ac9' : '#8674c4'; for (const i of [0, 1, 2]) { g.beginPath(); g.arc(n + 43 * k + i * 9 * k, v, 3 * k, 0, 7); g.fill(); } stop(g, z + 6 * k, v, 38 * k, q.far, FAR); }
        P().figure(headArt(e.pic, 'love'), 62 * k, 'love').paint(g, (a + n) / 2, v - 2 * k); three(g, q.stars, a, v + 41 * k, 19 * k); P().write(g, q.say, a, v + 65 * k, F(fit(q.say, s, 92 * k, 800), 800), good); const l = P().lines(q.now, F(s, 800), 150 * k); l.forEach((x, i) => P().write(g, x, Math.min(n, w - 14 * k - long(x, s, 800) / 2), v + 53 * k + i * 1.15 * s, F(s, 800), t.ink)); }); y += h;
    }
    y += 16 * k; const pill = (b, x, v, bw, bh, hot) => { const s = (hot ? 25 : 17.5) * k; put(v - 12, v + bh + 16, g => { P().cushion(g, hot ? 'pill-hot' : Knit.day() ? 'pill-mint' : 'pill-lilac', x, v, bw, bh); P().write(g, b.text, x + bw / 2, v + bh / 2, F(fit(b.text, s, bw - 34 * k, hot ? 'round' : 900), hot ? 'round' : 900), hot || !Knit.day() ? '#fff' : '#1d434d', hot ? { under: ['#8f1748', .06 * s] } : {}); }); c.press(b.at, x, v, bw, bh, bh / 2); };
    if (e.prize) { const a = y, pad = 18 * k, l = P().lines(e.prize.say, F(15.5 * k, 700), w - 2 * pad), lt = P().lines(e.prize.title, F(22 * k), w - 2 * pad), h = pad + lt.length * 26 * k + l.length * 20 * k + 12 * k + 44 * k + pad; plate(a, h); lt.forEach((x, i) => c.text(x, mid, a + pad + (i + .5) * 26 * k, 22 * k, { align: 'center' })); l.forEach((x, i) => c.text(x, mid, a + pad + lt.length * 26 * k + (i + .5) * 20 * k, 15.5 * k, { weight: 700, align: 'center' })); const bw = Math.min(w - 2 * pad, long(e.prize.go.text, 17.5 * k, 900) + 46 * k); pill(e.prize.go, mid - bw / 2, a + h - pad - 44 * k, bw, 44 * k); y += h + 16 * k; }
    { const [first, ...more] = e.buttons; pill(first, 0, y, w, 58 * k, true); y += 72 * k; const gap = 11 * k, bw = (w - gap * (more.length - 1)) / more.length; more.forEach((b, i) => pill(b, i * (bw + gap), y, bw, 46 * k)); y += 60 * k; }
    if (e.wear) { const a = y, h = 54 * k, s = 15.5 * k, iw = 42 * k, all = e.wear.icons.length * iw + 8 * k + long(e.wear.text, s, 800), x = mid - all / 2; plate(a, h); put(a, a + h, g => e.wear.icons.forEach((n, i) => P().figure(Art.wearIcon(n), 36 * k).paint(g, x + (i + .5) * iw, a + h / 2))); c.text(e.wear.text, x + all, a + h / 2, s, { weight: 800, align: 'right', room: w - e.wear.icons.length * iw - 30 * k }); c.press('wear', 0, a, w, h, 22 * k); y += h + 16 * k; }
    return y;
  }
  const art = e => Art.cat(e.pic.cat, e.pic.mood, 0, e.pic.look) + headArt(e.pic, e.pic.mood) + (e.wear ? e.wear.icons.map(n => Art.wearIcon(n)).join('') : '');
  // What moves. Gives begin(), which makes the won stars jump in.
  function live(S, K, e, at, box) {
    const cat = K.pet(box, at.cat, { i: e.pic.cat, look: e.pic.look, mood: e.pic.mood, moods: [e.pic.mood, 'happy'] }); K.sign(at.sign, box); const stars = at.stars.map((s, i) => { const o = S.group(box, s.x, s.y), on = i < e.stars, z = s.size; S.pic(o, S.piece(K.id('star', on, z), [-z / 2 - 3, -z / 2 - 3, z + 6, z + 10], g => Porch.star(g, z, on))); return { o, on }; });
    return { cat, begin() { if (!Fx.still.matches) stars.forEach(({ o, on }, i) => on && S.frames(o, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.4)', offset: .5 }, { transform: 'none' }], { duration: 520, delay: 250 + i * 280 })); } };
  }
  Hall.add(['map'], { files, layout, build });
  return { layout, top, rest, art, live };
})();
window.Trail = Trail;
