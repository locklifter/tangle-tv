// A party played together, drawn by knit.js on the stage of hall.js: the end of a level (what each one brought, the scarf, the words nobody found) and the end of the
// party. bigscreen.js (`levelOf`, `togetherOf`) says what there is to show; `layout` says where everything goes, in page units.
//   m: { kind: 'level', seats, title, letters, size, gold, head, words: [{ w, say, path }], lives, goal, have, parts: as in Troupe.shared, cards: [{ pid, c, name, pts, unit, count, fact, word }], note, go, stop, leave, digits }
//      { kind: 'together', seats, title, note, counts: { pid: text }, go, stats, leave, digits }
const Together = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), ink = () => Knit.day() ? '#24414d' : '#fff';
  const files = m => [...new Set(['felt', 'stitch', ...P().sceneryFiles(lightOf('party')), ...Troupe.files(m.seats), ...(m.kind === 'level' ? [...[3, 4, 5, 6, 7].map(n => Art.cord(n)[0]), ...Knit.sheetsIn(Art.tray(m.size) + Art.tile(0, 0, 0) + Art.glyph('A', 0, 0) + Art.ball() + m.parts.map(p => Art.head(p.cat, 'happy', p.look)).join(''))] : [])])].filter(Boolean);

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down, gear]) {
    const wide = W > H * 1.05, mid = W / 2, at = { W, H, wide, spots: {} }, spot = (n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; }, n = m.seats.length, title = (size, room) => fit(m.title, size, room - 1.7 * size);
    const k = at.k = wide ? Math.min(W / 1280, H / 720) : Math.max(.7, Math.min(W / 411, H / (W > .6 * H ? 1000 : 800), 1.6)), f = Math.max(k, .82), low = H - down, w = wide ? Math.min(W - 76 * k, 1206 * k) : Math.min(W - 24 * k, 600 * k), x = mid - w / 2;
    if (m.kind === 'together') {
      if (wide) {
        const spare = H - 720 * k, y = up + spare * .2, size = title(44 * k, 2 * (gear - mid) - 30 * k), far = Math.min(232 * k, w / n), cw = Math.min(182 * k, far * .94), floor = y + 492 * k + spare * .2, go = 64 * k, lh = Math.max(40, 50 * k), ws = [m.go, m.stats, m.leave].map((t, i) => i ? long(t, 19 * k, 900) + 54 * k : Math.max(230 * k, long(t, 27 * k) + 70 * k)), all = ws.reduce((a, b) => a + b, 32 * k), by = floor + 88 * k;
        at.title = { x: mid, y: y + 84 * k, size, hang: y + 84 * k }; at.note = { x: mid, y: y + 168 * k, size: fit(m.note, 22 * k, w - 60 * k, 800) }; at.seats = Hall.row(m, W, floor, cw, far, 21 * k, { edge: x }); at.under = 18 * k; at.big = 27 * k; at.small = 19 * k; let bx = mid - all / 2; ['next', 'stats', 'leave'].forEach((s, i) => { spot(s, bx, by + (i ? (go - lh) / 2 : 0), ws[i], i ? lh : go); bx += ws[i] + 16 * k; }); return at;
      }
      const go = 62 * k, lh = Math.max(40, 46 * k), ly = low - 14 * k - lh, gy = ly - 12 * k - go, half = (w - 10 * k) / 2, rows = Math.ceil(n / 4), size = title(30 * k, W - 20 * k), top = Math.max(up + 56 * k, 56), head = top + 2.2 * size + (m.note ? 46 * f : 0), room = gy - 16 * k - head, one = room / rows, cw = Math.min(.9 * w / Math.min(4, Math.max(2, n)), 170 * k, (one - 56 * f) / 1.42), pack = rows * (1.42 * cw + 56 * f);
      at.title = { x: mid, y: top + .95 * size, size, hang: top + size }; at.note = { x: mid, y: head - 18 * f, size: fit(m.note, 17 * f, w - 30 * k, 800) }; at.seats = Hall.row(m, W, gy - 16 * k - (room - pack) * .5 - 50 * f, cw, w / Math.min(4, Math.max(2, n)), 14.5 * f, { edge: x, most: 4, high: 1.42 + 56 * f / cw }); at.under = 13.5 * f;
      spot('next', x, gy, w, go); spot('stats', x, ly, half, lh); spot('leave', x + half + 10 * k, ly, half, lh); at.big = 26 * k; at.small = Math.min(fit(m.stats, 16 * f, half - 30 * k, 900), fit(m.leave, 16 * f, half - 30 * k, 900)); return at;
    }
    if (wide) {
      const spare = H - 720 * k, y = up + 20 * k + spare * .25, b = 288 * k, X = x + b + 34 * k, R = w - b - 34 * k, size = title(31 * k, R * .54), tw = long(m.title, size) + 1.7 * size, z = 42 * k, left = X + tw + 26 * k, right = Math.min(X + R, gear - 18 * k), sum = 3.3 * z + 158 * k, q = Math.max(0, right - left - sum) / 2, many = n > 4, cols = many ? Math.ceil(n / 2) : n, gap = 12 * k, ch = many ? 60 * k : 112 * k, cw = (R - gap * (cols - 1)) / cols;
      at.board = { x, y, w: b }; at.panel = { x, y: y + b + 16 * k, w: b, h: 126 * k }; at.tell = { wide: false, k: b / 300, panel: at.panel }; at.title = { x: X + tw / 2, y: y + 30 * k, size, hang: y + 30 * k };
      at.shared = { balls: { x: left + q + 1.65 * z, y: y + 32 * k, size: z }, tally: { x: left + q + 3.3 * z + 88 * k, y: y + 32 * k, size: 27 * k, w: 140 * k }, scarf: { x: X + 14 * k, y: y + 126 * k, w: 42 * k, h: R - 28 * k, flat: true, fringe: true } };
      const cy = y + 162 * k; at.cards = m.cards.map((c, i) => ({ ...c, x: X + i % cols * (cw + gap), y: cy + Math.floor(i / cols) * (ch + 9 * k), w: cw, h: ch, many })); let by = cy + (many ? 2 * ch + 9 * k : ch) + 16 * k; if (m.note) { at.note = { x: X + long(m.note, fit(m.note, 18 * k, R - 40 * k, 700), 700) / 2 + 15 * k, y: by + 14 * k, size: fit(m.note, 18 * k, R - 40 * k, 700) }; by += 40 * k; }
      const sh = Math.max(40, 48 * k), go = Math.max(244 * k, long(m.go, 25 * k) + 66 * k), lw = long(m.leave, 17 * k, 900) + 50 * k, sw = m.stop ? long(m.stop, 17 * k, 900) + 50 * k : 0; spot('next', X, by, go, 58 * k); if (sw) spot('stop', X + go + (R - go - lw - sw) / 2, by + 29 * k - sh / 2, sw, sh); spot('leave', X + R - lw, by + 29 * k - sh / 2, lw, sh); at.big = 25 * k; at.small = 17 * k;
      const far = Math.min(154 * k, w / n); at.seats = Hall.row(m, W, H - down - 70 * k - spare * .15, Math.min(n > 6 ? 112 * k : 126 * k, far * .9), far, 18 * k, { edge: x }); at.under = 14 * k; return at;
    }
    // Upright: what each one brought stands under their name, and the reasons are left out.
    const go = 56 * k, lh = Math.max(40, 42 * k), ly = low - 12 * k - lh, gy = ly - 9 * k - go, half = m.stop ? (w - 10 * k) / 2 : w, rows = Math.ceil(n / 4), cw = Math.min((rows > 1 ? 45 : 74) * k, w / 4 * .86), hat = m.seats.some(s => s.wins || s.look?.[0]) ? 1.52 : 1.24, each1 = hat * cw + 50 * f, top = Math.max(up + 50 * k, 52), size = title(25 * k, W - 20 * k), z = 30 * k, ry = top + 2.1 * size + 16 * k, sy = ry + 50 * k, y = sy + 24 * k, note = m.note ? 42 * f : 0, free = gy - 12 * k - rows * each1 - note - y, beside = free < 300 * k;
    at.title = { x: mid, y: top + .9 * size, size, hang: top + size }; at.shared = { balls: { x: mid - 62 * k, y: ry, size: z }, tally: { x: mid + 62 * k, y: ry, size: 21 * k, w: 130 * k }, scarf: { x: x + 13 * k, y: sy, w: 30 * k, h: w - 26 * k, flat: true, fringe: true } };
    if (beside) { const b = Math.min(free, w * .44), by = y + (free - b) / 2; at.board = { x, y: by, w: b }; at.panel = { x: x + b + 10 * k, y: by, w: w - b - 10 * k, h: b }; } else { const ph = Math.min(150 * k, free * .36), b = Math.min(w * .86, free - ph - 12 * k), by = y + (free - b - ph - 12 * k) / 2; at.board = { x: mid - b / 2, y: by, w: b }; at.panel = { x, y: by + b + 12 * k, w, h: ph }; }
    at.tell = { wide: false, k: beside ? Math.max(.62, Math.min(k, at.panel.w / 260)) : k, panel: at.panel }; at.cards = []; if (m.note) at.note = { x: mid, y: y + free + note * .66, size: fit(m.note, 14.5 * f, w - 24 * k, 700) };
    at.seats = Hall.row(m, W, gy - 12 * k - 50 * f, cw, w / 4, 13 * f, { edge: x, most: 4, high: each1 / cw }); at.under = 12.5 * f; spot('next', x, gy, w, go); if (m.stop) spot('stop', x, ly, half, lh); spot('leave', x + w - half, ly, half, lh); at.big = fit(m.go, 25 * k, w - 50 * k); at.small = Math.min(...[m.stop, m.leave].filter(Boolean).map(t => fit(t, 15.5 * f, half - 30 * k, 900))); return at;
  }

  /* ---------- What is painted ---------- */
  function build(S, m, at) {
    const { W, H } = S, { k } = at, root = S.root.box, place = P().behind('party', W, H), { hung } = place, day = Knit.day(), by = Knit.next('back');
    S.back(place.paint, '', by, place.key); const garland = S.garland(root, hung), sky = S.group(root), low = S.group(root), desk = S.group(root), crowd = S.group(root), air = S.group(root); garland.light(1);
    S.pic(desk, Hall.label(S, m.kind, m.title, at.title), at.title.x, at.title.y); if (m.note) Troupe.strip(S, desk, 'note', m.note, at.note.x, at.note.y, at.note.size, m.kind === 'level' ? 700 : 800);
    const troupe = Troupe.open(S, at.seats, { low, crowd, air, sky }), base = { troupe, buttons: new Map(), ui: { box: desk, ui: S.root.ui }, garland }; troupe.digits(at.under, m.digits);
    if (m.kind === 'together') return { ...base, pill: (pid, t) => troupe.under(pid, [[t || m.counts[pid], at.under]]), begin() {} };

    const board = S.board(desk, at.board.x, at.board.y, at.board.w, { n: m.size, letters: m.letters, gold: m.gold ?? -1 }), teller = Recap.teller(S, desk, m, at.tell, board), shared = Troupe.shared(S, desk, at.shared, m, k); shared.set(m);
    // What each one brought: points, words and, where there is room, what was special about it.
    const cards = at.cards.map(c => { const o = S.group(desk, c.x + c.w / 2, c.y + c.h / 2), gold = day ? '#a85205' : '#ffd45c', soft = day ? '#4a626b' : '#e9defd'; S.pic(o, S.piece(`panel|part|${JSON.stringify([c.pid, c.name, c.pts, c.count, c.fact, c.word, c.c])}|${Math.round(c.w)}|${day}`, [-c.w / 2 - 4, -c.h / 2 - 4, c.w + 8, c.h + 16], g => {
      g.translate(-c.w / 2, -c.h / 2); P().shape(g, 0, 5 * k, c.w, c.h, 16 * k); g.fillStyle = day ? '#d9c19b' : '#180f3c'; g.fill(); P().felt(g, 0, 0, c.w, c.h, 16 * k, day ? '#fffaf0' : '#30225f', 256); P().shape(g, 1.5 * k, 1.5 * k, c.w - 3 * k, c.h - 3 * k, 14.5 * k); g.strokeStyle = c.c; g.lineWidth = 3 * k; g.stroke();
      const mid = c.w / 2, room = c.w - 22 * k, line = (t, y, s, w, color) => P().write(g, t, mid, y, F(fit(t, s, room, w), w), color); line(c.name, (c.many ? 18 : 20) * k, (c.many ? 16 : 18) * k, undefined, ink());
      const big = (c.many ? 23 : 30) * k, s = (c.many ? 14 : 16) * k, a = long(c.pts, big), b = long(c.unit, s, 800), d = long(c.count, s, 800), all = a + 5 * k + b + 12 * k + d, q = Math.min(1, room / all); g.save(); g.translate(mid, (c.many ? 41 : 48) * k); g.scale(q, q); const x0 = -all / 2; P().write(g, c.pts, x0, 0, F(big), gold, { align: 'left' }); P().write(g, c.unit, x0 + a + 5 * k, 3 * k, F(s, 800), ink(), { align: 'left' }); P().write(g, c.count, x0 + a + b + 17 * k, 3 * k, F(s, 800), ink(), { align: 'left' }); g.restore();
      if (c.fact) { line(c.fact, (c.word ? 74 : 84) * k, 14 * k, 700, soft); if (c.word) line(c.word, 94 * k, 17 * k, undefined, ink()); } }), 0, 0); return { ...c, o }; });
    const brought = new Map(m.cards.map(c => [c.pid, [[`${c.pts} ${c.unit}`, at.under * 1.1, '#ffd45c'], [c.count, at.under]]]));
    return { ...base, cards, shared, board, words: teller.words,
      pill(pid, t) { troupe.under(pid, t ? [[t, at.under]] : at.wide ? [] : brought.get(pid) || []); },
      begin(o) { if (o.fresh && !Fx.still.matches) cards.forEach((c, i) => S.frames(c.o, [{ transform: 'translateY(26px) scale(.7)', opacity: 0 }, { transform: 'translateY(-5px) scale(1.04)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 400, delay: 500 + i * 120, easing: 'ease-out' })); teller.begin(o); },
    };
  }
  Hall.add(['level', 'together'], { files, layout, build });
  return { layout };
})();
window.Together = Together;
