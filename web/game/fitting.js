// The wardrobe, drawn by knit.js on the stage of hall.js: the companion before its mirror, and a drawer with a tab for each kind of thing. closet.js (`closetOf`) says what there is to
// show; `layout` where everything goes, in page units; what is in the list, from the top of the list.
//   m: { kind: 'closet', cat, look, glad: one more each time something is put on, title, done, note, things: [all there is], tabs: [{ i, name, x: a thing, or none for a face, on }],
//        racks: [{ title, kind: 'small' 'spools' 'long' 'boards', cells }], rx: null or { hint, five: [ids], slot, all: [{ id, name, say }] } }
//   cell: { id, x, got, on, name, how, tier, tag, now, need }
//   What can be pressed is a real button of the page that carries data-at, the name of its place. Another tab, or something put on, changes only the drawer and the companion (`change`).
const Fitting = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ink = () => Knit.day() ? '#23465a' : '#fff6e6';
  const files = m => [...new Set(['felt', 'stitch', 'wood', ...P().sceneryFiles(), ...Stall.pictures([...m.things, ...m.tabs.filter(t => t.x).map(t => t.x)], m.cat, m.look), ...Knit.sheetsIn(Art.cat(m.cat, 'love', 0, m.look) + Art.head(m.cat, 'happy'))])];
  // What is not won yet: only its shape, in the colour of the drawer.
  function shade(g, w, h, draw) {
    const t = g.getTransform().a, c = document.createElement('canvas'), q = c.getContext('2d'), day = Knit.day(); c.width = Math.ceil((w + 8) * t); c.height = Math.ceil((h + 12) * t); q.setTransform(t, 0, 0, t, (w / 2 + 4) * t, (h + 4) * t); draw(q); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = day ? '#b5d8cb' : '#6a59a8'; q.fillRect(0, 0, c.width, c.height);
    g.save(); g.shadowColor = day ? '#fffdf4' : '#cdbcff'; for (const [x, y] of [[1.3, 0], [-1.3, 0], [0, -1.3], [0, 1.3]]) { g.shadowOffsetX = x * t; g.shadowOffsetY = y * t; g.drawImage(c, -w / 2 - 4, -h - 4, c.width / t, c.height / t); } g.restore();
  }

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down]) {
    const tabs = document.querySelector('#tabs'), bar = tabs && !tabs.hidden ? tabs.getBoundingClientRect() : null, foot = bar?.height ? Math.min(H, bar.top) : H - down, wide = W > H * 1.05, k = wide ? clamp(Math.min(W / 1180, H / 720), .68, 1.15) : clamp(Math.min(W / 411, H / 800), .78, 1.5), at = { W, H, k, f: k, up, down, wide, spots: {}, cells: [], planks: [], words: [] };
    const spot = (n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; }, size = 24 * k, sign = long(m.title, size) + 1.7 * size, hat = m.look?.[0] ? 1.42 : 1.14, all = Math.min(W - 40 * k, 1160 * k), left = (W - all) / 2, pad = (wide ? 20 : 12) * k;
    const top = wide ? up + 58 : Math.round(up + (H - up) * .42), dx = wide ? left + all * .4 : 0, dw = wide ? all * .6 : W, end = wide ? foot - 12 : H; at.drawer = [dx, top, dw, end - top]; at.title = { x: 12 * k + sign / 2, y: up + 30 * k, size, lines: [m.title], hang: 24 * k };
    const mid = wide ? left + all * .19 : W / 2, floor = wide ? Math.min(foot - 30 * k, H * .8) : top - 22 * k; at.cat = { x: mid, y: floor, w: Math.min(wide ? all * .33 : .58 * W, 330 * k, (floor - up - (wide ? 66 : 20) * k) / hat) }; at.rug = { x: mid, y: floor - at.cat.w * .03, w: at.cat.w * 1.2 }; spot('mirror', mid - at.cat.w / 2, floor - at.cat.w * 1.1, at.cat.w, at.cat.w * 1.1);
    if (m.done) { const w = long(m.done, 17 * k, 900) + 40 * k; spot('done', (wide ? left + all : W - 12 * k) - w, wide ? top + 14 * k : up + 58 * k, w, 44 * k); }
    const tx = dx + pad, tw = dw - 2 * pad - (wide && m.done ? at.spots.done.w + 4 * k : 0), gap = 6 * k, one = Math.min(96 * k, (tw - gap * (m.tabs.length - 1)) / m.tabs.length), x0 = wide ? tx : tx + (tw - m.tabs.length * (one + gap) + gap) / 2, th = 60 * k; m.tabs.forEach((t, i) => spot('rack' + t.i, x0 + i * (one + gap), top + 14 * k, one, th));
    const ly = Math.round(top + 14 * k + th + 11 * k), x = pad, w = dw - 2 * pad; at.list = [dx, ly, dw, end - ly - (wide ? 12 * k : 0)]; let y = 8 * k; const write = (t, size, w2, color) => { const l = P().lines(t, F(size, w2), w); at.words.push({ x, y: y + size * .65, size, lines: l, w: w2, soft: color }); y += l.length * size * 1.3 + 8 * k; };
    if (m.note) write(m.note, 15 * k, 700, true);
    if (m.rx) {
      write(m.rx.hint, 15.5 * k, 700, true); const g5 = 8 * k, a = Math.min(92 * k, (w - 4 * g5) / 5), h5 = a * .84; m.rx.five.forEach((_, i) => spot('slot' + i, x + i * (a + g5), y, a, h5)); y += h5 + 16 * k;
      const cols = clamp(Math.floor(w / (118 * k)), 3, 6), g = 9 * k, cw = (w - (cols - 1) * g) / cols, ch = 104 * k; m.rx.all.forEach((_, i) => spot('pick' + i, x + i % cols * (cw + g), y + Math.floor(i / cols) * (ch + 13 * k), cw, ch)); y += Math.ceil(m.rx.all.length / cols) * (ch + 13 * k);
    }
    for (const r of m.racks) {
      if (r.title) { at.words.push({ x, y: y + 12 * k, size: 21 * k, lines: [r.title] }); y += 34 * k; }
      const cols = r.kind === 'small' ? clamp(Math.floor(w / (118 * k)), 3, 6) : r.kind === 'spools' ? clamp(Math.floor(w / (105 * k)), 3, 5) : clamp(Math.floor(w / (165 * k)), 2, 4), art = { small: 86, spools: 84, long: 58, boards: 132 }[r.kind] * k, one = w / cols, room = one - 8 * k;
      for (let i = 0; i < r.cells.length; i += cols) {
        const row = r.cells.slice(i, i + cols).map(c => { const s = c.got ? fit(c.name, 15.5 * k, room) : 0, ls = 12.5 * k, how = P().lines(c.how, F(ls, 800), room); return { c, s, ls, how, high: (s ? s * 1.1 + 9 * k : 0) + how.length * 1.18 * ls + (!c.got && c.need > 1 ? 20 * k + 1.2 * ls : 0) }; }), under = 42 * k + Math.max(...row.map(c => c.high)) + 6 * k;
        at.planks.push({ x, y: y + art, w: one * row.length, a: y, b: y + art + 50 * k }); row.forEach((c, j) => { spot('w' + c.c.id, x + j * one, y, one, art + under); at.cells.push({ ...c, art, one, x: x + (j + .5) * one, y: y + art, a: y, b: y + art + under }); }); y += art + under + 14 * k;
      } y += 6 * k;
    }
    at.long = Math.round(Math.max(y + (wide ? 0 : H - foot) + 8 * k, 10)); return at;
  }

  /* ---------- What is painted ---------- */
  function build(S, m, at) {
    const { W, H } = S, { k } = at, t = Porch.kit(S, m, at), { id, day } = t, { spots } = at, place = () => [Knit.day(), document.body.dataset.place, files(now).sort()].join(); let now = m, pet = null, was = '', here = '';
    const wipe = o => { for (const c of o.removeChildren()) c.destroy({ children: true }); };
    function companion() {
      const a = at.cat, as = JSON.stringify([now.cat, now.look, a]); if (as !== was) { was = as; wipe(t.low); wipe(t.crowd); const r = at.rug; S.pic(t.low, S.piece(id('mat', r.w), [-r.w / 2 - 4, -r.w * .11 - 4, r.w + 8, r.w * .22 + 20], g => { const oval = (dy, c) => { g.beginPath(); g.ellipse(0, dy, r.w / 2, r.w * .1, 0, 0, 7); g.fillStyle = c; g.fill(); }; oval(7 * k, day ? '#1d6650' : '#1a1238'); oval(0, day ? '#3fa587' : '#6f64c4'); P().multiply(g, () => { g.beginPath(); g.ellipse(0, 0, r.w / 2, r.w * .1, 0, 0, 7); g.fillStyle = P().weave(g, 'felt', 0, 0, 200); g.fill(); }); g.beginPath(); g.ellipse(0, 0, r.w / 2 - 9 * k, r.w * .1 - 6 * k, 0, 0, 7); g.strokeStyle = '#ffffff80'; g.lineWidth = 2 * k; g.setLineDash([7 * k, 5 * k]); g.stroke(); }), r.x, r.y); pet = t.pet(t.crowd, a, { i: now.cat, look: now.look, mood: 'idle', moods: ['idle', 'love'] }); }
    }
    // The drawer, and what lies in it.
    function drawer() {
      wipe(t.ui); t.hits.clear(); const { ui } = t, tint = day ? '#d8eee2' : '#5a4699', lip = day ? '#a8d5bf' : '#1a1238', dark = day ? '#24515c' : '#ffd75e', lit = day ? '#fffaf0' : '#24414d', [dx, dy, dw, dh] = at.drawer;
      S.pic(ui, S.piece(id('drawer', at.wide, dw, dh), at.wide ? [-20, -20, dw + 40, dh + 70] : [0, -14, dw, dh + 14], g => { if (at.wide) return P().plate(g, dw, dh); P().shadow(g, '#1c103844', -2, 10, () => { P().shape(g, 0, 0, dw, dh + 60, 32 * k); g.fillStyle = '#fff'; g.fill(); }); P().felt(g, 0, 0, dw, dh + 60, 32 * k, day ? Knit.css('--cream') : '#30225f', 256); P().shape(g, 2, 2, dw - 4, dh + 60, 31 * k); g.strokeStyle = day ? '#fff' : '#9b86e6'; g.lineWidth = 4; g.stroke(); }), dx, dy);
      t.sign(at.title); if (now.done) t.slab('done', now.done, { pill: 'pill-mint' }, g => P().write(g, now.done, 0, 0, F(17 * k, 900), '#1d434d'));
      for (const r of now.tabs) t.slab('rack' + r.i, [r.i, r.name, r.on, now.cat, r.x?.n].join(), { c: r.on ? dark : tint, e: r.on ? day ? '#163740' : '#b06f08' : lip, r: 17 * k, drop: '#0000' }, (g, w, h) => { const s = 33 * k, y = -h / 2 + 6 * k; if (r.x) { g.save(); g.translate(0, y + s); Stall.thing(g, r.x, Math.min(s * 1.25, w - 8 * k), s, now.cat, now.look); g.restore(); } else t.figure(g, Art.head(now.cat, 'happy'), s * 1.1, 0, y + s / 2, 'happy'); P().write(g, r.name, 0, h / 2 - 10.5 * k, F(fit(r.name, 12 * k, w - 5 * k, 800), 800), r.on ? lit : ink()); });
      // The list slides under the tabs: nothing of it is seen outside its part of the drawer.
      const [lx, ly, lw, lh] = at.list, clip = new PIXI.Graphics().rect(lx, ly - 4 * k, lw, lh + 4 * k).fill(0xffffff), box = S.group(ui); ui.addChild(clip); box.mask = clip; const list = S.scroller({ box, ui: S.root.ui }, lx, ly, lw, lh, at.long, { el: document.querySelector('#closet .scroller') });
      const press = (r, name, tag, paints, edge = [6, 10, 6, 8]) => { const s = spots[name], o = S.group(r.box, S.snap(s.x + s.w / 2), S.snap(s.y + s.h / 2)); S.pic(S.group(o, 0, 0), S.piece(id('kept', name, tag, s.w, s.h), [-s.w / 2 - edge[0], -s.h / 2 - edge[1], s.w + edge[0] + edge[2], s.h + edge[1] + edge[3]], g => paints(g, s.w, s.h))); return t.hit(name, o, 4 * k); };
      for (const l of at.words) list.row(l.y - l.size, l.y + l.lines.length * l.size * 1.3, r => { const w = Math.max(...l.lines.map(x => long(x, l.size, l.w))); S.pic(r.box, S.piece(id('told', l.lines.join('/'), l.size), [-4, -l.size, w + 8, (l.lines.length + 1) * 1.3 * l.size], g => l.lines.forEach((x, i) => P().write(g, x, 0, i * 1.3 * l.size, F(l.size, l.w), l.soft ? day ? '#4d6570' : '#cfc4ee' : ink(), { align: 'left' }))), l.x, l.y); });
      for (const p of at.planks) list.row(p.a, p.b, r => Stall.plank(S, r.box, p.x, p.y, p.w, k));
      for (const c of at.cells) list.row(c.a, c.b, r => press(r, 'w' + c.c.id, [c.c.got, c.c.on, c.c.now, c.c.need, c.c.name, c.c.how, now.cat].join(), g => {
        const s = spots['w' + c.c.id], { x, got, on, tier } = c.c; g.translate(c.x - s.x - s.w / 2, c.y - s.y - s.h / 2); const w = Math.min(c.one - 12 * k, x.slot === 4 ? 130 * k : 100 * k + (x.slot === 5 ? 60 * k : 0)), h = c.art - 8 * k, put = q => Stall.thing(q, x, w, h, now.cat, now.look); g.save(); g.translate(0, 2 * k); if (got) put(g); else shade(g, w, h, put); g.restore(); if (!got) P().shadow(g, '#1c103880', 3 * k, 2 * k, () => P().figure(Art.lock(tier), 42 * k).paint(g, 0, 8 * k));
        if (tier) { const s = 11.5 * k, w = long(c.c.tag, s, 900) + 14 * k, h = 20 * k; g.save(); g.translate(Math.min(c.one * .5 - w / 2, c.one * .27), -c.art + 13 * k); g.rotate(.07); P().cloth(g, { w, h, r: 6 * k, c: tier > 1 ? '#ffcf4f' : '#3f86cf', e: tier > 1 ? '#b57a12' : '#245489', lip: 2.5 * k, drop: '#1c103844', felt: 140 }); P().write(g, c.c.tag, 0, 0, F(s, 900), tier > 1 ? '#3b2c3f' : '#fff'); g.restore(); }
        let y = 42 * k; if (got) { const nw = long(c.c.name, c.s); if (on) { P().shape(g, -nw / 2 - 9 * k, y - 3 * k, nw + 18 * k, c.s * 1.1 + 7 * k, 10 * k); g.fillStyle = dark; g.fill(); } P().write(g, c.c.name, 0, y + .55 * c.s, F(c.s), on ? lit : ink()); y += c.s * 1.1 + 9 * k; } c.how.forEach((l, i) => P().write(g, l, 0, y + (i + .5) * 1.18 * c.ls, F(c.ls, 800), ink())); y += c.how.length * 1.18 * c.ls;
        if (!got && c.c.need > 1) { Stall.bar(g, -c.one * .38, y + 5 * k, c.one * .76, 11 * k, c.c.now / c.c.need, !day); P().write(g, `${c.c.now}/${c.c.need}`, 0, y + 20 * k + .6 * c.ls, F(c.ls, 800), ink()); }
      }));
      if (now.rx) {
        const face = (g, one, w, y) => { g.save(); g.translate(0, y); Porch.reaction(g, one, now.cat, now.look, w); g.restore(); }, look = JSON.stringify([now.cat, now.look]);
        now.rx.five.forEach((one, i) => { const s = spots['slot' + i], on = i === now.rx.slot; list.row(s.y - 10, s.y + s.h + 14, r => press(r, 'slot' + i, [one, on, look].join(), (g, w, h) => { P().cloth(g, { w, h, r: 17 * k, c: on ? '#ffe08a' : tint, e: on ? '#b06f08' : lip, lip: 4 * k, felt: 200 }); if (on) { P().shape(g, -w / 2, -h / 2, w, h, 17 * k); g.strokeStyle = day ? '#24515c' : '#fff6e6'; g.lineWidth = 3.5 * k; g.stroke(); } face(g, one, Math.min(w * .92, h * 1.1), 0); })); });
        now.rx.all.forEach((one, i) => { const s = spots['pick' + i]; list.row(s.y - 10, s.y + s.h + 14, r => press(r, 'pick' + i, [one.id, one.name, one.say, look].join(), (g, w, h) => { P().cloth(g, { w, h, r: 17 * k, c: tint, e: lip, lip: 4 * k, felt: 200 }); face(g, one.id, Math.min(w * .9, 78 * k), -h / 2 + 37 * k); P().write(g, one.name, 0, h / 2 - 28 * k, F(fit(one.name, 15 * k, w - 8 * k)), ink()); if (one.say) P().write(g, one.say, 0, h / 2 - 11.5 * k, F(12 * k, 800), ink()); })); });
      }
      list.see();
    }
    companion(); drawer(); here = place();
    // What is not won yet can't be pressed, but is not paler for it.
    return { hits: t.hits, page(box) { t.page(box); for (const [n, h] of t.hits) if (n[0] === 'w') h.off(false); }, get pet() { return pet; },
      change(next) { const had = now; now = next; if (place() !== here) { now = had; return false; } const to = layout(next, W, H, [at.up, at.down]); for (const n of Object.keys(spots)) delete spots[n]; Object.assign(spots, to.spots); Object.assign(at, to, { spots }); companion(); drawer(); if (next.glad !== had.glad) { pet.feel('love', 1800); pet.hop(at.cat.w * .07); } S.draw(); return true; } };
  }
  Hall.add(['closet'], { files, layout, build });
  return { layout };
})();
window.Fitting = Fitting;
