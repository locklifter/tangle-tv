// The screens of a party before it is played, drawn by knit.js: the TV's front page, the lobby, the announcement of a round and its count-down (a phone's too, with its own companion). bigscreen.js and home.js say what there is to show; troupe.js shows the companions. Everything has its place from `layout`, in page units.
//   Hall.open(m, { lost, still, from })   from: see Knit.open
//   m: { kind: 'home' 'lobby' 'announce' 'count', seats: [{ pid, name, cat, look, wins, c, ink, side }], ... }
//     home: { say, buttons: [texts], version: { say, press } }   lobby: { title, say, code, url, site: how it is written, aid: [texts], plan: [texts], tune, leave, go }   announce: { over, text, tone, say, powers, lives }   count: { title, say, go: what follows 1 }
//   What can be pressed is a real button of the page that carries data-at, the name of its place; the drawing shows it.
const Hall = (() => {
  // Other files may bring screens of their own, for the same stage (porch.js, recap.js): for each kind { files, layout, build }. What `build` gives then has page(box) too, and may have change(m): true if it could show m by itself.
  const others = {}, of = m => others[m.kind] || { files, layout, build };
  const P = () => Knit.paint, quick = Fx.still, TILES = ['#d9604c', '#b97d10', '#2f8a70', '#6f64c4'], DOTS = ['#7468c9', '#e0a032', '#3fa587', '#4b97cc', '#d9604c'];
  const TONES = { fight: ['#ff8a5e', '#b2492a', '#4a1420', '#ffe3cf'], coop: ['#9fe0bd', '#4f9c79', '#17463c', '#f5fff4'], gold: ['#ffd75e', '#bd8a1c', '#5a3a06', '#fff8dc'], flash: ['#8fe3ea', '#3f98a3', '#0f4550', '#f2ffff'], big: ['#ffb3d1', '#c06a90', '#5c1a3a', '#fff3f8'] };
  const stageOf = m => ['count', 'announce'].includes(m.kind) ? 'night' : 'day';
  const files = m => [...new Set(['felt', 'stitch', ...P().sceneryFiles(lightOf(stageOf(m))), ...Troupe.files(m.seats), ...Knit.sheetsIn((m.kind === 'home' ? Art.logo() : '') + Art.ball() + (m.powers || []).map(Art.power).join(''))])];
  const F = (s, w) => P().font(s, w), long = (t, f) => P().measure(t, f), fit = (t, size, room, w) => Math.min(size, size * room / Math.max(1, long(t, F(size, w))));

  /* ---------- Where everything goes ---------- */
  // The companions in rows, the last one on `floor`. gap: between two teams.
  function row(m, W, floor, w, far, size, { edge = 14, most = 8, high = 1.5 } = {}) {
    const n = m.seats.length, rows = Math.ceil(n / most), out = [];
    for (let r = 0; r < rows; r++) { const l = m.seats.slice(r * most, r * most + most), cut = l.findIndex((s, i) => i && s.side !== l[i - 1].side), all = l.length + (cut > 0 ? .3 : 0), dx = Math.min(far, (W - 2 * edge) / all), x0 = W / 2 - dx * (all - 1) / 2; l.forEach((s, i) => out.push({ ...s, x: x0 + dx * (i + (cut > 0 && i >= cut ? .3 : 0)), y: floor - (rows - 1 - r) * w * high, w, tag: [size, dx - 6] })); }
    return out;
  }
  function layout(m, W, H, [up, down, gear]) {
    const wide = W > H * 1.05, k = wide ? Math.min(W / 1280, H / 720) : Math.max(.74, Math.min(W / 411, H / 800, 1.7)), at = { W, H, k, wide, spots: {} }, mid = W / 2, spot = (n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; };
    if (m.kind === 'home') {
      const u = Math.min(W / 960, H / 540), top = (H - 540 * u) / 2, foot = H - top - 84 * u, n = m.seats.length, big = 166 * u, small = 142 * u, sum = big + (n - 1) * small + (n - 1) * 14 * u; let x = mid - sum / 2;
      at.logo = { x: mid, y: top + 20 * u, w: 560 * u }; at.say = { x: mid, y: top + 207 * u, size: 18 * u, room: W * .92 };
      at.seats = m.seats.map(s => { const w = s.first ? big : small, o = { ...s, x: x + w / 2, y: foot - 27 * u - .11 * (w - small), w, tag: [16 * u, w * .98] }; x += w + 14 * u; return o; });
      const size = 25 * u, h = 58 * u, ws = m.buttons.map(b => long(b, F(size)) + 2.8 * size), all = ws.reduce((a, b) => a + b, (ws.length - 1) * 16 * u); let bx = mid - all / 2; m.buttons.forEach((b, i) => { spot('b' + i, bx, H - top - 20 * u - h, ws[i], h); bx += ws[i] + 16 * u; }); at.big = size; if (m.version?.say) { const f = 14 * Math.max(1, u / 1.34), x = mid - 452 * u, room = 164 * u, lines = P().lines(m.version.say, F(f, 800), room - 1.4 * f), h = lines.length * 1.25 * f + .35 * f, y = top + 12 * u; at.version = { x, y, f, lines, h, w: Math.max(...lines.map(t => long(t, F(f, 800)))) + 1.4 * f }; if (m.version.press) spot('version', x, y + h + 6 * u, Math.min(room, long(m.version.press, F(f, 900)) + 2.4 * f), 2.3 * f); } return at;
    }
    if (m.kind === 'lobby') {
      const n = m.seats.length, aid = m.aid.length, seats = (w, far, floor, f, o) => { at.seats = row(m, W, floor, w, far, f, o); at.cushions = n ? [] : Array.from({ length: wide ? 5 : 4 }, (_, i, { length } = { length: wide ? 5 : 4 }) => [mid + (i - (length - 1) / 2) * far, floor, w]); };
      if (wide) {
        const full = Math.min(W - 76 * k, 1206 * k), x0 = mid - full / 2, right = 386 * k, gap = 26 * k, left = full - right - gap, y = Math.max(up + 74 * k, 74), h = (aid ? 318 : 298) * k, px = x0 + left + gap, q = m.url ? 236 * k : 0, tx = x0 + 44 * k + q + (left - q - 44 * k) / 2, room = left - q - 90 * k, low = aid ? 0 : 17 * k;
        at.cards = [[x0, y, left, h], [px, y, right, h]]; at.qr = { x: x0 + 42 * k, y: y + (h - q) / 2, w: q }; at.title = { x: tx, y: y + 27 * k, size: fit(m.title, 34 * k, room * .86), hang: 46 * k }; at.say = { x: tx, y: y + 84 * k + low, size: fit(m.say, 17 * k, room, 700) };
        const tile = Math.min(74 * k, room / 4.5); at.code = { x: tx, y: y + 153 * k + low * 1.2, w: tile, gap: tile * .2, size: tile * .78 }; at.url = { x: tx, y: y + 219 * k + low * 1.4, size: fit(m.site, 17 * k, room, 800) };
        const f = 17 * k, ws = m.aid.map(t => long(t, F(f, 900)) + 2.6 * f), all = ws.reduce((a, b) => a + b, (aid - 1) * 12 * k); let ax = tx - all / 2; ws.forEach((w, i) => { spot('aid' + i, ax, y + 241 * k, w, 42 * k); ax += w + 12 * k; });
        const in0 = px + 30 * k, wide1 = right - 60 * k, two = m.plan.slice(0, 4), tight = m.plan.length > 5; at.plan = { size: 19 * k, rows: [...two.map((t, i) => [t, in0 + (i % 2 ? wide1 - Math.max(...two.filter((_, j) => j % 2).map(t => long(t, F(19 * k, 800)) + 23 * k)) : 0), y + (tight ? 32 + 28 * (i >> 1) : 40 + 33 * (i >> 1)) * k, i % 2 ? wide1 * .5 : wide1 * .56]), ...m.plan.slice(4).map((t, i) => [t, in0, y + (tight ? 88 + 25 * i : 106 + 29 * i) * k, wide1])] };
        const few = m.plan.length > 4 ? m.plan.length - 4 : 0, go = (tight ? 58 : 66) * k, gy = y + h - (tight ? 24 : 30) * k - go, dh = (tight ? 40 : 46) * k, dy = tight ? y + (96 + 25 * few) * k - 12 * k : Math.max(y + (92 + 29 * few) * k + 8 * k, (gy + y + (88 + 29 * few) * k - dh) / 2), a = long(m.tune, F(18 * k, 900)) + 46 * k, rest = wide1 - a - 12 * k; spot('tune', in0, dy, a, dh); spot('leave', in0 + a + 12 * k, dy, rest, dh); spot('next', in0, gy, wide1, go); at.small = Math.min(18 * k, fit(m.leave, 18 * k, rest - 26 * k, 900)); at.big = fit(m.go, 29 * k, wide1 - 44 * k);
        const under = y + h, floor = Math.min(H - down - 92 * k, under + .7 * (H - down - 92 * k - under) + 40 * k), far = n > 6 ? 151 * k : 218 * k; seats(Math.min(150 * k, (floor - under) / .98, (W - 30 * k) / Math.max(5, n) * .97), far, floor, 20 * k); at.pill = 16.5 * k; return at;
      }
      // Upright: the invitation, what is played, the companions and, always in sight, the button that starts.
      const e = 12 * k, w = Math.min(W - 2 * e, 620 * k), x0 = mid - w / 2, go = 60 * k, gy = H - down - 14 * k - go, rows = Math.ceil(n / 4) || 1, f = 13.5 * k, cw = Math.min(rows > 1 ? 66 * k : 84 * k, (W - 2 * e) / 4 * .9), crowd = rows * cw * 1.22 + rows * 42 * k, planH = (70 + 28 * Math.ceil(m.plan.length / 2)) * k;
      const top = Math.max(up + 56 * k, 56), room = gy - 12 * k - crowd - planH - 12 * k - top, h = Math.max(190 * k, Math.min(room, w * .47 + 62 * k)), y = top + Math.max(0, room - h) * .5, q = Math.min(w * .47, h - 44 * k), tx = x0 + 20 * k + q + (w - q - 28 * k) / 2, tr = w - q - 50 * k;
      at.cards = [[x0, y, w, h], [x0, y + h + 12 * k, w, planH]]; at.qr = { x: x0 + 20 * k, y: y + (h - q) / 2 + 6 * k, w: q }; at.title = { x: Math.min(mid, gear - 20), y: y + 4 * k, size: fit(m.title, 25 * k, w * .6), hang: 26 * k }; at.say = { x: tx, y: y + h / 2 - 48 * k, size: 13 * k, room: tr };
      const tile = Math.min(44 * k, tr / 4.45); at.code = { x: tx, y: y + h / 2 + 16 * k, w: tile, gap: tile * .15, size: tile * .78 }; at.url = { x: tx, y: y + h / 2 + 56 * k, size: fit(m.site, 13 * k, tr, 800) }; if (aid && h > 230 * k) { const ws = m.aid.map(t => long(t, F(13 * k, 900)) + 24 * k), all = ws.reduce((a, b) => a + b, (aid - 1) * 6 * k), z = Math.min(1, tr / all); let ax = tx - all * z / 2; ws.forEach((b, i) => { spot('aid' + i, ax, y + h / 2 + 74 * k, b * z, 34 * k); ax += (b + 6 * k) * z; }); }
      const py = y + h + 12 * k, in0 = x0 + 22 * k, wi = w - 44 * k; at.plan = { size: 15 * k, rows: m.plan.map((t, i) => i < 4 ? [t, in0 + (i % 2 ? wi * .55 : 0), py + (26 + 25 * (i >> 1)) * k, wi * .45] : [t, in0 + (i % 2 ? wi * .55 : 0), py + (76 + 25 * (i - 4 >> 1)) * k, wi * .45]) };
      const dh = 38 * k, dy = py + planH - dh - 16 * k, a = wi * .4; spot('tune', in0, dy, a, dh); spot('leave', in0 + a + 10 * k, dy, wi - a - 10 * k, dh); spot('next', x0, gy, w, go); at.small = 15 * k; at.big = fit(m.go, 25 * k, w - 50 * k);
      seats(cw, (W - 2 * e) / 4, gy - 12 * k - 42 * k, f, { edge: e, most: 4, high: 1.22 + 42 * k / cw }); at.pill = 12 * k; return at;
    }
    // Announcements: in the middle, between the two halves of the curtain.
    const n = m.seats.length, side = wide ? .16 * H + .02 * W : .09 * W, room = W - 2 * side - 2 * (wide ? 50 : 22) * k, rows = wide ? 1 : Math.ceil(n / 4), f = (wide ? 20 : 14) * k, cw = Math.min((wide ? 140 : n < 2 ? 130 : rows > 1 ? 66 : 80) * k, room / Math.min(wide ? 8 : 4, Math.max(n, 1)) * .96), floor = wide ? H - 88 * k : H * .8, many = cw * 1.22 + 32 * k;
    at.seats = row(m, W, floor, cw, wide ? (n > 6 ? 143 : 190) * k : room / (n < 2 ? 2 : 4), f, { edge: side + 30 * k, most: wide ? 8 : 4, high: many / cw }); const over = floor - (rows - 1) * many - cw * 1.3, top = up + (wide ? .11 * H : .13 * H);
    if (m.kind === 'count') { const size = fit(m.title, (wide ? 38 : 26) * k, room * .9), s2 = fit(m.say, (wide ? 18 : 13.5) * k, room * .9, 700), h = size * 1.15 + s2 * 1.5 + 30 * k, w = Math.max(long(m.title, F(size)), long(m.say, F(s2, 700))) + 92 * k * (wide ? 1 : .7), d = Math.min(wide ? .41 * H : .33 * H, room * .85, over - top - h - 12 * k); at.label = { x: mid, y: top + h / 2 - 12 * k, w, h, size, s2 }; at.ball = { x: mid, y: top + h + d / 2 + Math.max(0, over - top - h - d) * .35, d }; return at; }
    const size = fit(m.text, (wide ? 70 : 42) * k, room * .86), lines = P().lines(m.say, F((wide ? 25 : 20) * k, 800), room * .97), line = (wide ? 32 : 26) * k, extra = m.powers?.length ? (wide ? 84 : 62) * k : m.lives !== undefined ? (wide ? 56 : 44) * k : 0, s0 = (wide ? 27 : 19) * k, tall = s0 * 2.1 + size * 2 + lines.length * line + extra + 30 * k, y = top + Math.max(0, over - top - tall) * .58;
    return Object.assign(at, { over: { x: mid, y: y + s0, size: s0 }, title: { x: mid, y: y + s0 * 2.1 + size * .9, size, hang: y + s0 + size }, say: { x: mid, y: y + s0 * 2.1 + size * 2 + line * .7, size: (wide ? 25 : 20) * k, line, lines }, bits: { x: mid, y: y + tall - extra / 2, size: Math.min(extra * .88, room / 5.6) } });
  }

  /* ---------- What is painted ---------- */
  const strip = (...a) => Troupe.strip(...a);
  const label = (S, name, text, t, look) => { const { size } = t, top = Math.max(t.hang || 0, 1.2 * size), w = long(text, F(size)) + 4 * size; return S.piece(`sign|${name}|${text}|${size.toFixed(1)}|${look?.cloth || ''}`, [-w / 2, -top - size, w, top + 3.2 * size], g => P().title(g, text, 0, 0, size, top, look)); };
  function codes(g, text, x, y, w) { // the code that phones read: dark squares on white, in a frame of cloth
    const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), b = .035 * w, r = .09 * w; P().shape(g, x - b, y + b * .8, w + 2 * b, w + 2 * b, r); g.fillStyle = '#3c8f79'; g.fill(); P().shape(g, x - b, y - b, w + 2 * b, w + 2 * b, r); g.fillStyle = '#63b9a0'; g.fill(); P().shape(g, x, y, w, w, r * .7); g.fillStyle = '#fff'; g.fill();
    const t = g.getTransform(), dots = Math.max(1, Math.floor(w * .87 * t.a / n)), left = Math.round(t.a * (x + w / 2) + t.e - n * dots / 2), top = Math.round(t.d * (y + w / 2) + t.f - n * dots / 2); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(left + c * dots, top + r * dots, dots, dots); g.restore();
  }
  function build(S, m, at) {
    const { W, H } = S, { k } = at, root = S.root.box, place = P().behind(stageOf(m), W, H), { hung } = place, by = Knit.next('back');
    S.back(place.paint, '', by, place.key); const garland = S.garland(root, hung), sky = S.group(root), signs = S.group(root), desk = S.group(root), low = S.group(root), crowd = S.group(root), air = S.group(root), ui = { box: desk, ui: S.root.ui };
    garland.light(1); const buttons = new Map(), pills = new Map();
    if (at.version) { const v = at.version; S.pic(signs, S.piece(`version|${v.lines.join('|')}|${Math.round(v.w)}|${Knit.day()}`, [0, 0, v.w, v.h], g => { P().shape(g, 0, 0, v.w, v.h, .8 * v.f); g.fillStyle = `color-mix(in srgb, ${Knit.css('--halo')} 86%, transparent)`; g.fill(); v.lines.forEach((t, i) => P().write(g, t, .7 * v.f, .175 * v.f + (i + .5) * 1.25 * v.f, F(v.f, 800), Knit.css('--fg'), { align: 'left' })); }), v.x, v.y); }
    if (m.kind === 'home') { const l = at.logo, art = P().figure(Art.logo(), l.w); S.pic(signs, S.piece(`logo|${Math.round(l.w)}`, [-l.w / 2, 0, l.w, art.h], g => art.paint(g, 0, art.h / 2)), l.x, l.y); strip(S, air, 'say', m.say, at.say.x, at.say.y, fit(m.say, at.say.size, at.say.room, 800)); }
    if (m.kind === 'lobby') {
      const card = ([x, y, w, h], name, inside) => S.pic(desk, S.piece(`card|${name}|${[w, h].map(Math.round)}|${Knit.day()}`, [-20, -20, w + 40, h + 70], g => { P().plate(g, w, h); g.translate(-x, -y); inside(g); }), x, y), ink = Knit.day() ? Knit.css('--ink') || '#23465a' : '#fff6e6';
      card(at.cards[0], 'ticket' + m.code + m.url + m.say, g => {
        if (m.url) codes(g, m.url + '#join-' + m.code, at.qr.x, at.qr.y, at.qr.w); const s = at.say; (s.room ? P().lines(m.say, F(s.size, 700), s.room) : [m.say]).forEach((t, i, l) => P().write(g, t, s.x, s.y + (i - (l.length - 1)) * s.size * 1.25, F(s.size, 700), ink)); P().write(g, m.site, at.url.x, at.url.y, F(at.url.size, 800), ink);
        const c = at.code; [...m.code.toUpperCase()].forEach((l, i) => { const x = c.x + (i - 1.5) * (c.w + c.gap), h = c.w * 1.08; g.save(); g.translate(x, c.y); g.rotate([-3, 2, -2, 3][i] * Math.PI / 180); P().cloth(g, { w: c.w, h, r: c.w * .27, c: TILES[i], lip: .09 * c.w, e: `color-mix(in oklab, ${TILES[i]}, #000 30%)`, seam: '#ffffff80', felt: 200 }); P().write(g, l, 0, 0, F(c.size), '#fff', { under: ['#0003', .05 * c.size] }); g.restore(); });
      });
      card(at.cards[1], 'plan' + m.plan.join(), g => at.plan.rows.forEach(([t, x, y, room], i) => { const d = .72 * at.plan.size, c = DOTS[i % 5], s = fit(t, at.plan.size, room - 1.3 * d, 800); P().shape(g, x, y - d / 2 + 2.5, d, d, .26 * d); g.fillStyle = `color-mix(in oklab, ${c}, #000 24%)`; g.fill(); P().shape(g, x, y - d / 2, d, d, .26 * d); g.fillStyle = c; g.fill(); P().write(g, t, x + 1.55 * d, y, F(s, 800), ink, { align: 'left' }); }));
      S.pic(desk, label(S, 'join', m.title, at.title), at.title.x, at.title.y); for (const [x, y, w] of at.cushions) S.pic(low, S.piece(`nobody|${Math.round(w)}`, [-w / 2, -.11 * w, w, .22 * w], g => { g.beginPath(); g.ellipse(0, 0, w * .47, w * .11, 0, 0, 7); g.fillStyle = '#fffaf0a0'; g.fill(); g.clip(); g.beginPath(); g.rect(-w, -w, 2 * w, 2 * w); g.ellipse(0, -.05 * w, w * .47, w * .11, 0, 0, 7); g.fillStyle = '#0000002e'; g.fill('evenodd'); }), x, y);
    }
    let count = null;
    if (m.kind === 'count') {
      const l = at.label; S.pic(signs, S.piece(`banner|${m.title}|${m.say}|${Math.round(l.w)}|${Knit.day()}`, [-l.w / 2 - 20, -l.h / 2 - 20, l.w + 40, l.h + 70], g => { const day = Knit.day(); P().cloth(g, { w: l.w, h: l.h, r: 22 * k, c: day ? Knit.css('--cream') : '#30225f', e: day ? Knit.css('--lip') : '#1c1240', lip: 7 * k, drop: '#1b0f4455', rim: [day ? Knit.css('--rim') : '#9b86e6', 3], seam: day ? '#e58a78' : '#6d58bd', felt: 256 }); const ink = day ? Knit.css('--ink') : '#fff6e6', y = -l.h / 2 + 13 * k + l.size * .5; P().write(g, m.title, 0, y, F(l.size), ink); P().write(g, m.say, 0, y + l.size * .6 + l.s2 * .75, F(l.s2, 700), ink); }), l.x, l.y);
      const b = at.ball, z = b.d * .62, box = S.group(signs, b.x, b.y), ball = P().figure(`<svg viewBox="-9 -8.5 117 117">${Art.ball()}</svg>`, b.d); S.pic(box, S.piece(`countball|${Math.round(b.d)}`, [-b.d / 2 - 12, -b.d / 2 - 12, b.d + 24, b.d + 30], g => P().shadow(g, '#1b0f4455', 7 * k, 9 * k, () => ball.paint(g, 0, 0)))); const t = S.type(box, 0, 0, F(z), '#fff', { align: 'center', line: [Knit.css('--out') || '#2a1c4d', z * .17] }); for (const w of ['321', m.go]) t.ready(w); let said = '';
      count = text => { if (text === said) return; said = text; t.set(text); t.box.scale.set(Math.min(1, b.d * .86 / Math.max(1, t.w))); if (text) S.frames(box, [{ transform: 'scale(.5) rotate(-25deg)' }, { transform: 'scale(1.06) rotate(3deg)', offset: .7 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); S.draw(); };
    }
    if (m.kind === 'announce') {
      const [cloth, lip, ink, thread] = TONES[m.tone] || TONES.coop, o = at.over, t = S.pic(signs, label(S, 'round', m.text, at.title, { cloth, lip, ink, thread }), at.title.x, at.title.y); const w = long(m.over, F(o.size)) + 1.9 * o.size, h = 1.75 * o.size;
      S.pic(signs, S.piece(`which|${m.over}|${o.size.toFixed(1)}`, [-w / 2 - 6, -h / 2 - 6, w + 12, h + 24], g => { P().cloth(g, { w, h, r: .5 * o.size, c: '#46308f', e: '#2b1d5c', lip: 4 * k, drop: '#1b0f4455', seam: '#b9a3f0' }); P().write(g, m.over, 0, 0, F(o.size), '#fff4dc'); }), o.x, o.y); at.say.lines.forEach((l, i) => strip(S, signs, 'long' + i, l, at.say.x, at.say.y + i * at.say.line, at.say.size));
      const b = at.bits, z = b.size; (m.powers || []).forEach((n, i, l) => { const bad = Fight.tricks.includes(n), p = S.pic(signs, S.piece(`power|${n}|${Math.round(z)}`, [-z / 2 - 3, -z / 2 - 3, z + 6, z + 14], g => { P().cloth(g, { w: z, h: z, r: .26 * z, c: bad ? '#ff8a5e' : '#8fdcb6', e: bad ? '#b2492a' : '#3f9a76', lip: 5 * k, seam: '#ffffff90' }); P().figure(Art.power(n), z * .68).paint(g, 0, 0); }), b.x + (i - (l.length - 1) / 2) * z * 1.22, b.y); S.frames(p, [{ transform: 'scale(.2)' }, { transform: 'scale(1.12)', offset: .7 }, { transform: 'none' }], { duration: 420, delay: 500 + i * 120, easing: 'ease-out' }); });
      if (m.lives !== undefined) { const d = z * .9, ball = P().figure(`<svg viewBox="-9 -8.5 117 117">${Art.ball('ball-coral')}</svg>`, d), one = S.piece(`life|${d.toFixed(1)}`, [-d / 2 - 2, -d / 2 - 2, d + 4, d + 8], g => P().shadow(g, '#0003', 3 * k, 0, () => ball.paint(g, 0, 0))); [0, 1, 2].forEach(i => { const o = S.pic(signs, one, b.x + (i - 1) * d * 1.14, b.y); if (i >= m.lives) { o.alpha = .3; o.tint = 0x999999; } }); }
      S.frames(t, [{ transform: 'translateY(-40px) rotate(-7deg)' }, { transform: 'translateY(6px) rotate(3deg)', offset: .55 }, { transform: 'rotate(-1deg)', offset: .8 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
    }
    const troupe = Troupe.open(S, at.seats, { low, crowd, air, sky }); troupe.letters(m.says || '');
    // Under a name: whether that phone is there and ready. good: in green, with a tick.
    const pill = (pid, text, good) => {
      const s = troupe.one(pid), id = text + '|' + !!good, had = pills.get(pid); if (!s || (had?.id || '|false') === id) return; had?.o?.destroy(); if (!text) { pills.delete(pid); return S.draw(); } let f = at.pill || 15 * k; const wide = f => long(text, F(f, 800)) + f * (good ? 2.5 : 1.5); f = Math.min(f, f * s.tag0 / wide(f)); const w = wide(f), h = 1.6 * f;
      const o = S.pic(s.tag, S.piece(`pill|${id}|${f.toFixed(1)}`, [-w / 2, -h / 2, w, h + 4], g => { P().shape(g, -w / 2, -h / 2 + 2.5, w, h, h / 2); g.fillStyle = good ? '#14633f' : '#0003'; g.fill(); P().shape(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = good ? '#1f8a5b' : '#fffaf0'; g.fill(); const x = -w / 2 + .8 * f; if (good) { g.strokeStyle = '#fff'; g.lineWidth = .19 * f; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + .24 * f, .24 * f); g.lineTo(x + .68 * f, -.26 * f); g.stroke(); } P().write(g, text, good ? x + 1 * f : 0, 0, F(f, 800), good ? '#fff' : '#24515c', { align: good ? 'left' : 'center' }); }), 0, s.foot + h / 2 + 2 * k); pills.set(pid, { id, o }); S.draw();
    };
    return { troupe, count, pill, ui, buttons, garland };
  }

  // The same out of sight, on the stage of another drawing (S): a count, say.
  async function prepare(m, still, S) { await need(m); if (still()) await S.warm(() => of(m).build(S, m, of(m).layout(m, S.W, S.H, edges()))); }
  const edges = () => { const e = Object.assign(document.createElement('i'), { style: 'position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom) 0' }); document.body.append(e); const s = getComputedStyle(e), out = [parseFloat(s.paddingTop) || 0, parseFloat(s.paddingBottom) || 0]; e.remove(); const all = [...document.querySelectorAll('header button')].map(b => b.getBoundingClientRect()).filter(r => r.width && r.left > innerWidth / 2); return [...out, Math.min(innerWidth, ...all.map(r => r.left))]; };
  /* ---------- The tabs of a phone, over every page ---------- */
  // start.js (`paintTabs`) says what they are (`tabsNow`) and keeps the real buttons in #tabs. Their places and colours are read from those, which are out of sight
  // (class `inked`) exactly while this drawing of them is on view: a touch on the bar stops there, and never reaches what is drawn under it.
  const ICONS = () => Knit.sheetsIn(['play', 'hat', 'shop', 'house', 'bars'].map(n => Art.icon(n)).join(''));
  let barred = null, pressed = null; // barred: the stage that is on view
  function tabs(me = barred) {
    const nav = document.querySelector('#tabs'); if (!me || !nav) return; let drawn = false;
    try {
      const S = me.S, box = S.top(), R = nav.getBoundingClientRect();
      if (window.tabsNow && !nav.hidden && R.height) {
        const day = Knit.day(), cream = Knit.css('--cream') || '#fff6e4', buttons = [...nav.children], { width: w, height: h } = R;
        box.visible = !document.body.classList.contains('prizing'); // a prize has the screen to itself
        S.pic(box, S.piece(`tabs|bar|${Math.round(w)}|${Math.round(h)}|${cream}`, [-24, -24, w + 48, h + 48], g => {
          const edge = y => { g.beginPath(); g.roundRect(0, y, w, h - y, [24, 24, 0, 0]); };
          P().shadow(g, day ? '#3a2a5540' : '#0d062a66', -4, 18, () => { edge(0); g.fillStyle = day ? Knit.css('--rim') || cream : '#9b86e6'; g.fill(); });
          edge(3); g.save(); g.clip(); g.fillStyle = day ? cream : '#30225f'; g.fillRect(0, 0, w, h); P().multiply(g, () => { g.fillStyle = P().weave(g, 'felt', 0, 0, 256); g.fillRect(0, 0, w, h); }); g.restore();
        }), S.snap(R.left), S.snap(R.top));
        window.tabsNow.forEach((t, i) => {
          const b = buttons[i]; if (!b) return; const r = b.getBoundingClientRect(), s = getComputedStyle(b), icon = b.querySelector('svg').getBoundingClientRect(), said = b.querySelector('span').getBoundingClientRect(), size = parseFloat(s.fontSize), ring = document.activeElement === b && b.matches(':focus-visible'), mx = r.left + r.width / 2, my = r.top + r.height / 2;
          const name = `tabs|${t.icon.length}|${t.label}|${t.chosen}|${t.dot}|${ring}|${Math.round(r.width)}|${Math.round(r.height)}|${size}|${s.color}|${cream}`;
          S.pic(box, S.piece(name, [-r.width / 2 - 6, -r.height / 2 - 6, r.width + 12, r.height + 12], g => {
            if (t.chosen || ring) { P().shape(g, -r.width / 2, -r.height / 2, r.width, r.height, 16); if (t.chosen) { g.fillStyle = s.backgroundColor; g.fill(); } if (ring) { g.strokeStyle = Knit.css('--ink') || '#23465a'; g.lineWidth = 3; g.stroke(); } }
            P().figure(t.icon, icon.width).paint(g, icon.left + icon.width / 2 - mx, icon.top + icon.height / 2 - my);
            g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; P().write(g, t.label, 0, said.top + said.height / 2 - my, P().font(size, +s.fontWeight), s.color); g.letterSpacing = '0px';
            if (t.dot) { const x = 17, y = -r.height / 2 + 10; g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.fillStyle = cream; g.fill(); g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#e2593f'; g.fill(); }
          }), S.snap(mx), S.snap(my + (pressed === i ? 2 : 0)));
        });
        drawn = true;
      }
    } catch (e) { console.warn('hall', e); me.S.top(); }
    nav.classList.toggle('inked', drawn);
  }
  const unbarred = me => { if (barred !== me) return; barred = null; document.querySelector('#tabs')?.classList.remove('inked'); };
  { const nav = document.querySelector('#tabs'), press = i => { if (pressed !== i) { pressed = i; tabs(); } };
    nav.addEventListener('pointerdown', e => press([...nav.children].indexOf(e.target.closest('button')))); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) nav.addEventListener(n, () => press(null));
    for (const n of ['focusin', 'focusout']) nav.addEventListener(n, () => requestAnimationFrame(() => tabs()));
    let away = false; new MutationObserver(() => { const to = document.body.classList.contains('prizing'); if (to !== away) { away = to; tabs(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); }

  const need = async m => { await Knit.load(); await Knit.need(...of(m).files(m), ...ICONS()); await document.fonts.ready; };
  async function open(m, { lost, still, from }) {
    const t0 = performance.now(); await need(m); if (!still()) return null; const holder = document.createElement('div'); holder.id = 'stage'; holder.className = 'getting'; document.getElementById('room').after(holder); let S; try { S = await Knit.open(holder, { lost, from }); } catch (e) { holder.remove(); throw e; }
    let d = null, gone = false; const leave = () => { S.close(); holder.remove(); if (!document.querySelector('#stage')) document.body.classList.remove('drawn'); }; if (!still()) { leave(); return null; }
    const make = m => { const was = me.m; me.m = m; me.at = of(m).layout(m, S.W, S.H, edges()); d = of(m).build(S, m, me.at, was); me.troupe = d.troupe; me.ink = d.ink || d.troupe?.ink || null; };
    const me = {
      S, m, at: null, troupe: null, ink: null, count: t => d.count?.(t), pill: (...a) => d.pill(...a), feel: (...a) => d.feel?.(...a), begin: o => d.begin?.(o), get demo() { return d.demo; }, get own() { return d; },
      // The next screen on the same stage: what it lacks is painted out of sight first, then it takes the place of this one within one image.
      async become(m, still) { if (d.change && me.m.kind === m.kind && still() && !gone && d.change(m)) { me.m = m; return true; } await me.ready(m, still); if (!still() || gone) return false; const had = me.m.kind === 'lobby' && m.kind === 'lobby' && new Set(me.m.seats.map(s => s.pid)); S.clear(); make(m); if (barred === me) tabs(me); if (had && !quick.matches) for (const s of m.seats) if (!had.has(s.pid)) { const t = d.troupe.one(s.pid); S.frames(t.stand, [{ transform: 'translateY(-60px) scale(.3)' }, { transform: 'scale(1.1,.9)', offset: .6 }, { transform: 'scale(.97,1.04)', offset: .8 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); } return true; },
      ready: (m, still) => prepare(m, () => still() && !gone, S),
      // The page over the drawing: its buttons, and where the companions are.
      page(box) {
        if (d.page) return d.page(box);
        for (const e of box.querySelectorAll('[data-at]')) { const r = me.at.spots[e.dataset.at]; e.hidden = !r; if (!r) continue; Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); const hot = e.matches('.hot'), text = e.textContent.trim(), had = d.buttons.get(e.dataset.at); if (had?.text === text) had.takes(e); else { had?.box.destroy({ children: true }); const quiet = e.dataset.act === 'leave'; d.buttons.set(e.dataset.at, Object.assign(S.button(d.ui, { ...r, text, kind: hot ? 'hot' : quiet ? 'leave' : 'line', size: hot ? me.at.big : /^aid/.test(e.dataset.at) ? Math.min(me.at.wide ? 17 * me.at.k : 13 * me.at.k, me.at.small) : me.at.small || me.at.big * .8, el: e }), { text })); } d.buttons.get(e.dataset.at).off(e.disabled); }
        box.querySelectorAll('.seat').forEach(d.troupe.bind);
      },
      show() { document.body.classList.add('drawn'); holder.className = ''; barred = me; tabs(me); me.took ??= Math.round(performance.now() - t0); }, close() { if (gone) return; gone = true; unbarred(me); leave(); }, give() { if (gone) return null; gone = true; unbarred(me); holder.remove(); return S; },
    }; try { make(m); } catch (e) { me.close(); throw e; } return me; // a stage that is left open weighs on the TV
  }
  return { open, tabs: () => tabs(), edges, prepare, layout, row, label, add(kinds, maker) { for (const k of kinds) others[k] = maker; } };
})();
window.Hall = Hall;
