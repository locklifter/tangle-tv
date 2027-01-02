// "What shall we play?", drawn by knit.js on the stage of hall.js: three cards, the wheels of the other choices and the buttons. bigscreen.js (`optionsOf`) says what
// there is to choose; `layout` says where everything goes, in page units: all of it is always in sight, without scrolling.
//   m: { kind: 'options', seats: [], title, ways: [{ name, say, on, vs, cats: [[companion, what it wears]] }], wheels: [{ key, title, text }], name: title of the field for a name, or '', back, go, off, more }
//   In the page, data-at is way0…, <key>-1 and <key>1 for the two sides of a wheel, name, back, next, more.
const Options = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), tv = !!window.TANGLE_SERVER?.tv, PADS = ['pad-coral', 'pad-violet', 'pad-green'];
  const files = m => [...new Set(['felt', 'stitch', ...PADS, ...P().sceneryFiles(lightOf('day')), ...Knit.sheetsIn(m.ways.flatMap(w => w.cats.map(([c, look]) => Art.cat(c, 'happy', 0, look))).join(''))])];

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down, gear]) {
    const wide = W > H * 1.05, mid = W / 2, at = { W, H, wide, spots: {}, wheels: [] }, n = m.wheels.length + (m.name ? 1 : 0), spot = (n, x, y, w, h, more) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), ...more }; };
    const size = (s, room) => fit(m.title, s, room / (1 + 1.7 * s / long(m.title, s)));
    // The wheels in rows, each under its name; the last row stands in the middle. Each half of a wheel can be pressed, its name too.
    const turns = (x, y, w, cols, k, f, [name, high, gap]) => { const gx = (wide ? 18 : 10) * k, one = Math.min((w - gx * (cols - 1)) / cols, 300 * k), line = name + high + gap; for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), many = Math.min(cols, n - r * cols), px = x + w / 2 - (many * one + (many - 1) * gx) / 2 + i % cols * (one + gx), py = y + r * line, it = m.wheels[i]; at.wheels.push({ x: px, y: py, w: one, name, high, title: it ? it.title : m.name }); if (it) { spot(it.key + '-1', px, py, one / 2, name + high + 4 * k); spot(it.key + '1', px + one / 2, py, one / 2, name + high + 4 * k); } else spot('name', px, py + name, one, high, { size: 19 * f }); } };
    if (wide) {
      const k = at.k = Math.min(W / 1280, H / 720), f = at.f = k, w = Math.min(W - 76 * k, 1206 * k), x = mid - w / 2, cols = n <= 4 ? n : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols), full = rows > 1 || m.full, ch = (full ? 172 : 268) * k, ph = (34 + 90 * rows) * k, go = 64 * k, lh = Math.max(40, 52 * k), sum = 138 * k + ch + 22 * k + ph + 22 * k + go, y0 = Math.max(0, H - down - 30 * k - sum) * .45, s = size(44 * k, 2 * (gear - mid) - 30 * k);
      at.title = { x: mid, y: y0 + 80 * k, size: s, hang: y0 + 80 * k }; let y = y0 + 138 * k; const cw = (w - 56 * k) / 3; m.ways.forEach((_, i) => spot('way' + i, x + i * (cw + 28 * k), y, cw, ch)); at.way = full ? { cat: 72 * k, foot: 108 * k, name: 136 * k, size: 28 * k } : { cat: 112 * k, foot: 182 * k, name: 208 * k, size: 30 * k, say: 240 * k, small: 17 * k };
      y += ch + 22 * k; at.card = [x, y, w, ph]; turns(x + 30 * k, y + 18 * k, w - 60 * k, cols, k, f, [26 * k, 52 * k, 12 * k]); y += ph + 22 * k; const gw = Math.max(400 * k, long(m.go, 27 * k) + 70 * k), side = t => long(t, 18 * k, 900) + 54 * k; spot('next', mid - gw / 2, y, gw, go); spot('back', x, y + (go - lh) / 2, side(m.back), lh); spot('more', x + w - side(m.more), y + (go - lh) / 2, side(m.more), lh); at.big = 27 * k; at.small = 18 * k; return at;
    }
    // Upright: two wheels a row. On a short screen the title goes beside the buttons at the top.
    const rows = Math.ceil(n / 2), full = rows > 2, top = up + 58, tall = (full ? 92 : 132) + 12 + 24 + 66 * rows + 14 + 58 + 12 + 44 + 14, room = H - down - top, short = room < tall + 66, k = at.k = Math.max(.6, Math.min(W / 400, 1.6, room / (tall + (short ? 0 : 66)))), f = at.f = Math.max(k, .84), w = Math.min(W - 24 * k, 600 * k), x = mid - w / 2, rest = Math.max(0, room - (tall + (short ? 0 : 66)) * k), s = short ? size(25 * k, gear - 26) : size(32 * k, w);
    let y = top + rest * .3; at.title = short ? { x: (gear - 2) / 2, y: up + 30, size: s, hang: up + 30 } : { x: mid, y: y + 26 * k, size: s, hang: y + 26 * k }; if (!short) y += 66 * k;
    const ch = (full ? 92 : 132) * k, cw = (w - 20 * k) / 3; m.ways.forEach((_, i) => spot('way' + i, x + i * (cw + 10 * k), y, cw, ch)); at.way = full ? { cat: 46 * k, foot: 60 * k, name: 75 * k, size: 17 * k } : { cat: 50 * k, foot: 68 * k, name: 84 * k, size: 17 * k, say: 109 * k, small: 12.5 * f }; y += ch + 12 * k + rest * .08;
    const ph = (24 + 66 * rows) * k; at.card = [x, y, w, ph]; turns(x + 15 * k, y + 13 * k, w - 30 * k, 2, k, f, [19 * k, 40 * k, 7 * k]); y += ph + 14 * k + rest * .08; spot('next', x, y, w, 58 * k); y += 70 * k; const lh = Math.max(40, 44 * k), side = t => Math.min(w * .48, long(t, 16 * f, 900) + 42 * k); spot('back', x, y, side(m.back), lh); spot('more', x + w - side(m.more), y, side(m.more), lh); at.big = fit(m.go, 27 * k, w - 50 * k); at.small = 16 * f; return at;
  }

  /* ---------- What is painted ---------- */
  const same = m => JSON.stringify([m.title, m.ways.map(w => [w.name, w.say, w.cats]), m.wheels.map(w => [w.key, w.title]), m.name, m.back, m.go, m.off, m.more, document.body.dataset.scene, document.body.dataset.place, Art.skinned()]);
  function build(S, m, at, was) {
    const { W, H } = S, { k, f, spots } = at, root = S.root.box, place = P().behind('day', W, H), day = Knit.day(), id = (...a) => a.map(v => typeof v === 'number' ? v.toFixed(1) : v).join('|'), ink = day ? '#23465a' : '#fff6e6', soft = day ? '#4a626b' : '#e9defd', hits = new Map(), calm = Fx.still.matches;
    S.back(place.paint, '', Knit.next('back'), place.key); S.garland(root, place.hung).light(1); const desk = S.group(root), ui = { box: S.group(root), ui: S.root.ui };
    const hit = (name, look) => { const h = S.hand(look.box, look.show); hits.set(name, h); return h.show; };

    S.pic(desk, Hall.label(S, 'options', m.title, at.title), at.title.x, at.title.y);
    const ways = m.ways.map((w, i) => {
      const r = spots['way' + i], g1 = at.way, o = S.group(ui.box, S.snap(r.x + r.w / 2), S.snap(r.y + r.h / 2)), X = -r.w / 2, Y = -r.h / 2, edge = 14 * k + 2, line = (at.wide ? 7 : 5) * k; let on = false;
      const ring = S.pic(o, S.piece(id('wayring', r.w, r.h), [X - 2 * line, Y - 2 * line, r.w + 4 * line, r.h + 4 * line], g => { P().shape(g, X - .7 * line, Y - .7 * line, r.w + 1.4 * line, r.h + 1.4 * line + 3 * k, 27 * k); g.strokeStyle = '#ffd75e'; g.lineWidth = 1.6 * line; g.stroke(); }));
      const chosen = S.pic(o, S.piece(id('waychosen', r.w, r.h), [X - 2 * line, Y - 2 * line, r.w + 4 * line, r.h + 4 * line], g => { P().shape(g, X - .5 * line, Y - .5 * line, r.w + line, r.h + line + 3 * k, 26 * k); g.strokeStyle = '#fffaf0'; g.lineWidth = line; g.stroke(); }));
      const cloth = S.pic(o, S.piece(id('way', i, r.w, r.h, w.name, w.say, g1.size), [X - edge, Y - edge, r.w + 2 * edge, r.h + 2 * edge + 4], g => {
        P().cushion(g, PADS[i], X, Y, r.w, r.h, 3, k); const room = r.w - 20 * k; P().write(g, w.name, 0, Y + g1.name, F(fit(w.name, g1.size, room)), '#fff', { under: ['#0004', .05 * g1.size] }); if (!g1.say) return;
        let s = g1.small, lines = [w.say]; if (long(w.say, s, 800) > room) { lines = P().lines(w.say, F(s, 800), room); while (s > 8 && (lines.length > 2 || Math.max(...lines.map(t => long(t, s, 800))) > room)) { s *= .95; lines = P().lines(w.say, F(s, 800), room); } } lines.forEach((t, j) => P().write(g, t, 0, Y + g1.say + (j - (lines.length - 1) / 2) * 1.15 * s, F(s, 800), '#fff'));
      }));
      // Its companions side by side, two against two when there is room.
      const all = at.wide || w.cats.length < 4 ? w.cats : [w.cats[0], w.cats[2]], vs = w.vs, half = all.length / 2, gap = vs ? .5 : 0, c = Math.min(g1.cat, (r.w - 14 * k) / ((all.length - 1) * .84 + 1 + gap)), x0 = -((all.length - 1) * .84 + gap) * c / 2, pets = S.group(o), cats = all.map(([cat, look], j) => S.cat(pets, x0 + (j * .84 + (vs && j >= half ? gap : 0)) * c, Y + g1.foot, S.snap(c), { i: cat, look, mood: 'happy', moods: ['happy', 'love'], live: false }));
      if (vs) S.pic(pets, S.piece(id('vs', c), [-.5 * c, -.4 * c, c, .8 * c], g => P().write(g, 'VS', 0, 0, F(.42 * c), '#ffe27a', { under: ['#0005', 2 * k] })), 0, Y + g1.foot - .5 * c);
      const b = (at.wide ? 27 : 15) * k, tick = S.pic(o, S.piece(id('waytick', b), [-b - 2, -b - 2, 2 * b + 4, 2 * b + 8], g => { g.beginPath(); g.arc(0, 2.5 * k, b, 0, 7); g.fillStyle = '#d9a432'; g.fill(); g.beginPath(); g.arc(0, 0, b, 0, 7); g.fillStyle = '#ffd75e'; g.fill(); g.beginPath(); g.moveTo(-.38 * b, .02 * b); g.lineTo(-.1 * b, .32 * b); g.lineTo(.42 * b, -.3 * b); g.strokeStyle = '#24515c'; g.lineWidth = .24 * b; g.lineCap = g.lineJoin = 'round'; g.stroke(); }), at.wide ? r.w / 2 - 38 * k : r.w / 2 - 7 * k, at.wide ? Y + 38 * k : Y + 6 * k);
      // On a TV the frame says where the remote is, and a cream edge with the tick says what is chosen; elsewhere the frame does.
      const show = hit('way' + i, { box: o, show(lit, down) { tick.visible = on; ring.visible = lit || on && !tv; chosen.visible = tv && on && !lit; o.scale.set(down ? .97 : 1); } });
      return { set(v, fresh) { if (v === on && !fresh) return; on = v; show(); if (v && !fresh && !calm) { cats.forEach((c1, j) => S.after(j * 70, () => { if (!c1.box.destroyed) { c1.hop(c * .14); c1.feel('love', 900); } })); S.frames(tick, [{ transform: 'scale(0) rotate(-60deg)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); } } };
    });

    const [cx, cy, cw, ch] = at.card; S.pic(desk, S.piece(id('optioncard', cw, ch), [-20, -20, cw + 40, ch + 70], g => P().plate(g, cw, ch)), cx, cy);
    const wheels = at.wheels.map((r, i) => {
      const it = m.wheels[i], ty = r.y + r.name / 2 - 1 * k, ls = fit(r.title, (at.wide ? 17 : 14.5) * (at.wide ? k : f), r.w - 4 * k, 800), lw = long(r.title, ls, 800) + 4; S.pic(desk, S.piece(id('optionname', r.title, ls), [-lw / 2, -ls, lw, 2 * ls], g => P().write(g, r.title, 0, 0, F(ls, 800), soft)), r.x + r.w / 2, ty); const y = r.y + r.name, h = r.high, rr = .4 * h;
      if (!it) { S.pic(desk, S.piece(id('optionfield', r.w, h), [-4, -4, r.w + 8, h + 8], g => { P().shape(g, 0, 0, r.w, h, rr); g.fillStyle = '#24515c'; g.fill(); P().shape(g, 3, 3, r.w - 6, h - 6, rr - 3); g.fillStyle = '#fffaf0'; g.fill(); }), r.x, y); return null; }
      const box = S.group(ui.box, S.snap(r.x + r.w / 2), S.snap(y + h / 2)); S.pic(box, S.piece(id('wheel', r.w, h), [-r.w / 2 - 2, -h / 2 - 2, r.w + 4, h + 12], g => { const l = 5 * k; P().shape(g, -r.w / 2, -h / 2 + l, r.w, h, rr); g.fillStyle = Knit.css('--tintlip'); g.fill(); P().shape(g, -r.w / 2, -h / 2, r.w, h, rr); g.fillStyle = Knit.css('--tint'); g.fill(); }));
      const a = Math.min(h * .92, r.w * .25), vs = (at.wide ? 25 : 20) * k, far = r.w / 2 - a / 2 - 2 * k, room = r.w - 2 * a - 8 * k; let said = null, o = null;
      for (const d of [-1, 1]) { const arm = S.group(box, d * far, 0), gold = S.pic(arm, S.piece(id('wheelgold', a), [-a / 2 - 6, -a / 2 - 6, a + 12, a + 16], g => P().cloth(g, { w: a, h: a, r: .36 * a, c: '#ffd45c', e: '#b06f08', lip: 3 * k, felt: 200 }))), mark = dark => S.piece(id('wheelarrow', d, a, dark), [-a / 2, -a / 2, a, a], g => { const q = .17 * a; g.beginPath(); g.moveTo(-d * q * .8, -q); g.lineTo(d * q, 0); g.lineTo(-d * q * .8, q); g.closePath(); g.fillStyle = dark ? '#24414d' : ink; g.strokeStyle = g.fillStyle; g.lineJoin = 'round'; g.lineWidth = .07 * a; g.fill(); g.stroke(); }), arrow = S.pic(arm, mark(false)); if (window.Remote) mark(true); hit(it.key + d, { box: arm, show(lit, down) { gold.visible = lit; S.face(arrow, mark(lit)); arm.x = d * (far + (down ? 3 * k : 0)); } }); }
      return { set(t, d = 0) { if (t === said) return; const s = fit(t, vs, room), w = long(t, s) + 4; said = t; if (o) o.destroy(); o = S.pic(box, S.piece(id('optionsaid', t, s), [-w / 2, -s, w, 2 * s], g => P().write(g, t, 0, 0, F(s), ink))); if (d && !calm) S.frames(o, [{ transform: `translateX(${d * 16 * k}px) scale(.8)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' }); } };
    });
    const button = (name, text, kind, size) => { const r = spots[name], b = S.button(ui, { ...r, text, kind, size: fit(text, size, r.w - 30 * k, kind === 'hot' ? undefined : 900), el: document.createElement('button') }); let had = null; hits.set(name, { takes(e) { if (had !== e) { had = e; b.takes(e); } }, off: b.off }); };
    button('back', m.back, 'line', at.small); button('next', m.go, 'hot', at.big); button('more', m.more, 'line', at.small);

    const put = (m, fresh) => { ways.forEach((w, i) => w.set(!!m.ways[i].on, fresh)); m.wheels.forEach((w, i) => wheels[i].set(w.text, fresh ? 0 : 1)); }; put(m, true); const sure = same(m);
    return {
      // Another choice on the same page: only what has changed moves.
      change(next) { if (same(next) !== sure) return false; put(next); S.draw(); return true; },
      page(box) { for (const e of box.querySelectorAll('[data-at]')) { const r = spots[e.dataset.at]; e.hidden = !r; if (!r) continue; Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', fontSize: r.size ? r.size + 'px' : '' }); const h = hits.get(e.dataset.at); h?.takes(e); h?.off(!!e.disabled); } },
    };
  }
  Hall.add(['options'], { files, layout, build });
  return { layout };
})();
window.Options = Options;
