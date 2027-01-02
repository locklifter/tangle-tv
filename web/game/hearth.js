// The household, drawn by knit.js on the stage of hall.js. family.js (`houseOf`) says what there is to show; `layout` where everything goes, in page units. The TV has two pages of two
// plates, chosen by two tabs; a phone or a computer has one long page that scrolls, its drawing following (`.house .scroller`, with the real buttons in it).
//   m: { kind: 'house', tv, tab: 0 or 1, title, back (a phone without tabs), away: null or { say, go }, none: null or the sentence when there is nothing, pet: who, tabs: [2],
//        week: { title, say, line, none, pet, players: [who + { rank, label, points, aria, words, share }] }, beats: { title, none, to, duels: [{ a: who, b: who, wins: [text, text], share }] },
//        records: { title, list: [{ title, big, name, small, faces: [who] }] }, today: { title, rows: [row], none, lines: [[text, soft]] }, yesterday: { title, rows, none } }
//   who: { name, cat, look }   row: who + { place, score (null: a secret), on, wait (what is said instead) }
//   What can be pressed is a real button of the page that carries data-at: tab0, tab1, again, back. Another tab, or new results, change only what is on the room (`change`).
const Hearth = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ink = () => Knit.day() ? '#23465a' : '#fff6e6', soft = () => Knit.day() ? '#5a6f76' : '#cfc4ee', winner = () => Knit.day() ? '#a8480f' : '#ffe08a';
  // By place: the thread of the spool (its colour and its skin), and the rank tag.
  const METAL = [['#ffc02e', 4, '#ffd45e', '#a3660d'], ['#b9c4ea', 5, '#c3cdfa', '#4d5fae'], ['#f0915a', 6, '#f0a078', '#8a3d18']], PATCH = ['#e8813a', '#35b48c', '#f0604c', '#6f8cf5', '#e8a01e', '#e56aa6'];
  const BALL = () => `<svg viewBox="-9 -8.5 117 117">${Art.ball()}</svg>`, tall = p => p.wins || p.look?.[0] ? 1.42 : 1.14; // a companion with its hat, for one that is 1 wide
  const everyone = m => [m.pet, m.week?.pet, ...(m.week?.players || []), ...(m.beats?.duels || []).flatMap(d => [d.a, d.b]), ...(m.records?.list || []).flatMap(r => r.faces), ...(m.today?.rows || []), ...(m.yesterday?.rows || [])].filter(Boolean);
  const files = m => [...new Set(['felt', 'stitch', 'disc', 'tag', 'rim', 'foot', 'spool', 'spool-gold', 'spool-silver', 'spool-bronze', ...P().sceneryFiles(), ...Knit.sheetsIn(everyone(m).map(p => Art.cat(p.cat, 'happy', p.crown || 0, p.look) + Art.head(p.cat, 'idle', p.look)).join('') + Art.ball() + Art.hat(4))])];
  // A text on one line: as big as size, smaller to stay in room, and cut short below least. cuts: what was cut, for the tests.
  const one = (t, size, room, w, least = size * .65, cuts) => { let s = fit(t, size, room, w); if (s >= least) return [t, s]; s = least; const all = t; while (t.length > 1 && long(t + '…', s, w) > room) t = t.slice(0, -1).trimEnd(); cuts?.push(all); return [t + '…', s]; };
  const wrap = (t, s, room, w) => P().lines(t, F(s, w), room);

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, edges) {
    const [up, down] = edges, at = { W, H, edges, tv: m.tv, spots: {} }, spot = (n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; };
    if (m.tv) { // in units of a 960 by 540 screen, in the middle of the screen
      const u = at.k = Math.min(W / 960, H / 540), x0 = at.x0 = (W - 960 * u) / 2, y0 = at.y0 = (H - 540 * u) / 2, X = v => x0 + v * u, Y = v => y0 + v * u;
      /* the tabs stop before the header's buttons */ const nav = document.querySelector('header nav')?.getBoundingClientRect(); let end = Math.min(846, nav?.width ? (nav.left - x0) / u - 8 : 846); if (!m.away && !m.none) { const w = m.tabs.map(t => long(t, 17, 900) + 34); let x = end - w[0] - w[1] - 7; w.forEach((b, i) => { spot('tab' + i, X(x), Y(22), b * u, 44 * u); x += b + 7; }); end -= w[0] + w[1] + 7; }
      const size = Math.min(34 * u, fit(m.title, 34, end - 88 - 20, 900) * u * .9 + 34 * u * .1), sw = long(m.title, size) + 1.7 * size; at.title = { x: X(88) + sw / 2, y: Y(44), size, lines: [m.title], hang: Y(44) };
      at.top = Y(92); at.high = 420 * u; const wide = m.tab ? 620 : 536; at.plates = m.away || m.none ? [[X(24), 912 * u]] : [[X(24), wide * u], [X(24 + wide + 16), (912 - wide - 16) * u]];
      if (m.away) spot('again', X(480) - 110 * u, Y(360), 220 * u, 52 * u);
      return at;
    }
    const wide = W >= 700, k = at.k = wide ? 1 : clamp(W / 411, .8, 1.15), tabs = document.querySelector('#tabs'), bar = tabs && !tabs.hidden ? tabs.getBoundingClientRect() : null, low = bar?.height ? H - bar.top : down, cw = Math.min(W - 24 * k, 640), x = (W - cw) / 2;
    Object.assign(at, { wide, x, cw, low }); const big = wide ? clamp(W * .042, 36, 60) : 36 * k, size = Math.min(big, fit(m.title, big, W - 110)); let y = up + Math.max(90 * k, 82, size * 1.6); at.title = { x: W / 2, y, size, hang: y }; y += size * 1.2;
    const week = m.week;
    if (!m.away && !m.none) { const t = week.line, s = fit(t, 17 * k, Math.min(cw, W - 24) - 26 * k, 800), lines = s >= 12.5 ? [t] : wrap(t, 14.5 * k, Math.min(cw, W - 24) * .7, 800), ls = s >= 12.5 ? s : 14.5 * k, h = lines.length * 1.28 * ls + .5 * ls; at.line = { x: W / 2, y: y + h / 2, size: ls, lines }; y += h + 12 * k; }
    if (m.back) { spot('back', W / 2 - 80 * k, y, 160 * k, 46 * k); y += 60 * k; }
    if (m.away || m.none) { // a companion on a plate, and what is to be said
      const pad = 22 * k, pw = Math.min(cw, 460), lines = wrap(m.away ? m.away.say : m.none, 17 * k, pw - 2 * pad, 800), cat = Math.min(150 * k, pw * .45), h = pad * 2 + cat * tall(m.pet) + 14 * k + lines.length * 23 * k + (m.away ? 70 * k : 0); at.empty = { x: (W - pw) / 2, y: y + 8 * k, w: pw, h, cat, lines, pad }; if (m.away) spot('again', W / 2 - 100 * k, at.empty.y + h - pad - 52 * k, 200 * k, 52 * k); y = at.empty.y + h; at.long = Math.round(y + low + 14); return at;
    }
    // The podium: second, first, third.
    const p = week.players.slice(0, 3);
    if (p.length) {
      const all = Math.min(cw, 566), gap = 8 * k, unit = Math.min(170, (all - 2 * gap) / 3.28), order = [1, 0, 2].filter(i => p[i]), widths = order.map(i => i ? unit : unit * 1.28), sum = widths.reduce((a, b) => a + b, (order.length - 1) * gap), heights = [148, 112, 98], cats = [.86, .92, .9];
      let px = W / 2 - sum / 2; at.podium = order.map((i, n) => { const w = widths[n], c = { i, x: px + w / 2, w, high: heights[i] * k, cat: w * cats[i], tag: [24, 24, 22][i] * k, linen: [96, 62, 52][i] * k }; px += w + gap; return c; });
      const top = Math.max(...at.podium.map(c => c.cat * tall({ ...p[c.i], wins: c.i ? 0 : 4 }) + c.high - 12 * k)); at.foot = y + top + 10 * k; y = at.foot + 20 * k;
    }
    const plate = (name, h) => { at[name] = { x, y, w: cw, h }; y += h + 20 * k; };
    if (week.players.length > 3) { at.row = 60 * k; plate('league', (week.players.length - 3) * at.row + 24 * k); }
    { const list = m.records.list, cols = wide ? 3 : 2, gx = 14 * k, w = (cw - 12 * k - gx * (cols - 1)) / cols; at.patches = []; y += 14 * k;
      for (let i = 0; i < list.length; i += cols) {
        const row = list.slice(i, i + cols), full = !wide && row.length < cols, pw = full ? cw - 12 * k : w, parts = row.map(r => { const room = pw - 20 * k, ts = 14 * k, title = wrap(r.title, ts, room, 800), name = wrap(r.name, 14 * k, room, 800).slice(0, 2); return { r, title, name, ts, high: title.length * 1.2 * ts + 28 * k + name.length * 17 * k + (r.small ? 17 * k : 0) }; }), h = Math.max(122 * k, ...parts.map(c => 34 * k + c.high + 14 * k)), left = W / 2 - (row.length * pw + (row.length - 1) * gx) / 2;
        parts.forEach((c, j) => at.patches.push({ ...c, n: i + j, x: left + j * (pw + gx), y: y + 20 * k, w: pw, h })); y += h + 42 * k;
      } y -= 4 * k; }
    { const s = 15 * k, room = cw - 36 * k, t = m.today, rows = t.rows.length, lines = t.lines.map(([text, faded]) => ({ lines: wrap(text, s, room, faded ? 700 : 800), faded })); const h = 18 * k + 30 * k + rows * 46 * k + lines.reduce((a, l) => a + l.lines.length * 1.35 * s + 8 * k, 0) + 14 * k; at.lineSize = s; at.todayLines = lines; plate('today', h); }
    { const d = m.beats.duels, lines = d.length ? null : wrap(m.beats.none, 15 * k, cw - 36 * k, 700); at.beatsNone = lines; plate('beats', 18 * k + 30 * k + (lines ? lines.length * 20 * k + 10 * k : d.length * 78 * k) + 10 * k); }
    at.long = Math.round(y - 20 * k + low + 14); return at;
  }

  /* ---------- What is painted ---------- */
  function build(S, m, at) {
    const { W, H } = S, t = Porch.kit(S, m, at), { id, day } = t, { spots } = at; let now = m, list = null, boxes = [], cuts = [], here = '';
    const place = m => JSON.stringify([Knit.day(), document.body.dataset.place, Art.skinned(), files(m).sort()]), wipe = o => { for (const c of o.removeChildren()) c.destroy({ children: true }); };
    const cut = (text, size, room, w, least) => one(text, size, room, w, least, cuts);
    // A picture with writing on it, w by h from x, y. items: [text, x, y (its middle), size, weight, colour, align], from the same corner. paints: what is under the writing. boxes: where each text is, for the tests.
    function sheet(parent, tag, x, y, w, h, items, paints, edge = [20, 20, 20, 50]) {
      const ox = S.snap(x), oy = S.snap(y);
      for (const [text, ix, iy, s, wt, , align] of items) { const l = long(text, s, wt); boxes.push({ t: text, x: ox + ix - (align === 'left' ? 0 : align === 'right' ? l : l / 2), y: oy + iy - s / 2, w: l, h: s }); }
      return S.pic(parent, S.piece(id('row', tag, w, h, JSON.stringify(items)), [-edge[0], -edge[1], w + edge[0] + edge[2], h + edge[1] + edge[3]], g => { paints?.(g); for (const [text, ix, iy, s, wt, c, align = 'center', under] of items) P().write(g, text, ix, iy, F(s, wt), c, { align, under }); }), ox, oy);
    }
    const plate = (parent, x, y, w, h, r = 26 * at.k) => sheet(parent, 'plate', x, y, w, h, [], g => P().plate(g, w, h, r));
    const figure = (g, markup, size, x, y, mood) => P().figure(markup, size, mood).paint(g, x, y);
    const face = (g, who, size, x, y, mood = 'idle') => figure(g, Art.head(who.cat, mood, who.look), size, x, y, mood);
    const ball = (g, x, y, d) => figure(g, BALL(), d, x, y);
    const pet = (parent, who, x, y, w, mood, wins = 0) => S.cat(parent, x, y, w, { i: who.cat, look: who.look, wins, mood, moods: [mood] });

    // A tab: gold when it is open; where the remote is, gold with a dark edge.
    function tab(i) {
      const r = spots['tab' + i], on = now.tab === i, k = at.k, o = S.group(t.ui, S.snap(r.x + r.w / 2), S.snap(r.y + r.h / 2)), text = now.tabs[i];
      const look = (kind, edge) => S.pic(o, S.piece(id('row', 'tab', text, kind, edge, r.w, r.h), [-r.w / 2 - 8, -r.h / 2 - 8, r.w + 16, r.h + 22], g => { P().cushion(g, kind, -r.w / 2, -r.h / 2, r.w, r.h, 3, k); if (edge) { P().shape(g, -r.w / 2 + 3 * k, -r.h / 2 + 3 * k, r.w - 6 * k, r.h - 6 * k, r.h / 2); g.strokeStyle = '#24414d'; g.lineWidth = 3 * k; g.stroke(); } P().write(g, text, 0, -k, F(fit(text, 17 * k, r.w - 16 * k, 900), 900), kind === 'pill-gold' ? '#24414d' : day ? '#1d434d' : '#fff'); }));
      const plain = look(on ? 'pill-gold' : day ? 'pill-mint' : 'pill-lilac'), lit = look('pill-gold', true); boxes.push({ t: text, x: r.x, y: r.y, w: r.w, h: r.h });
      const h = S.hand(o, (chosen, down) => { lit.visible = chosen; plain.visible = !chosen; o.scale.set(down ? .97 : 1); }); h.show(); t.hits.set('tab' + i, h);
    }
    const press = (at1, name, text, size) => { const r = spots[name], b = S.button({ box: at1.box, ui: S.root.ui }, { ...r, text, kind: 'hot', size: fit(text, size, r.w - 30), el: document.createElement('button') }); let had = null; t.hits.set(name, { takes(e) { if (had !== e) { had = e; b.takes(e); } }, off: b.off }); boxes.push({ t: text, ...r }); };

    // Where a spool stands with its companion on it. c: { x, w, high, cat, tag (from its top), linen (its height) }.
    function reel(parent, p, c, foot, n, em, words, sizes) {
      const [colour, skin] = METAL[n], room = c.w * .81 * .86, top = c.tag - .4 * em;
      const sp = S.spool(parent, c.x, foot, em, { c: colour, skin, metal: '', digits: '', plan: { w: c.w, low: c.high - .4 * em, range: 0, tag: [top, c.w * .81, c.linen], sum: [0, em], name: [0, em], count: [0, em], riders: [] } }); sp.set(1);
      const [points, ps] = cut(p.points, sizes[0], room, 900, sizes[0] * .35), [name, ns] = cut(p.name, sizes[1], room, 900), lines = [[points, ps], [name, ns]]; if (words) lines.push(cut(p.words, words, room, 800));
      const tallness = lines.reduce((a, [, s]) => a + s * 1.08, 0); let y = c.linen / 2 - tallness / 2;
      const items = lines.map(([text, s], i) => { const row = [text, c.w * .41, y + s * .54, s, i < 2 ? 900 : 800, i < 2 ? '#33245e' : '#a3155a']; y += s * 1.08; return row; });
      // on the label, above the thread and under the foot
      sheet(sp.lift, 'label' + JSON.stringify(items), -c.w * .41, top, c.w * .81, c.linen, [], g => items.forEach(([text, x, y, s, wt, col]) => P().write(g, text, x, y, F(s, wt), col)), [4, 4, 4, 4]);
      for (const [text, , iy, s, wt] of items) { const l = long(text, s, wt); boxes.push({ t: text, x: c.x - l / 2, y: foot - c.high + c.tag + iy - s / 2, w: l, h: s }); } return sp;
    }
    // Wool stretched between two: as much of it on the side of a as a has won.
    const tug = (g, x, y, w, h, share, a, b, r) => { const to = w * share; P().shadow(g, '#12062a80', 0, 3, () => { P().shape(g, x, y, w, h, r); g.fillStyle = a; g.fill(); }); g.save(); P().shape(g, x, y, w, h, r); g.clip(); g.fillStyle = a; g.fillRect(x, y, to, h); g.fillStyle = b; g.fillRect(x + to, y, w - to, h); const s = h / 2.6; for (const [c, dy, n] of [['#ffffff66', 0, s * .36], ['#200a4055', s * .42, s * .18]]) { g.strokeStyle = c; g.lineWidth = n; for (let row = -s; row < h + s; row += s) { g.beginPath(); for (let v = 0, i = 0; v <= w + s; v += s / 2, i++) g.lineTo(x + v, y + row + dy + (i % 2 ? s * .55 : 0)); g.stroke(); } } g.fillStyle = '#1a083826'; g.fillRect(x, y + h - .2 * h, w, .2 * h); g.restore(); };
    // A patch of dyed felt. Its own key says all that is painted on it.
    const patch = (g, w, h, c, k) => { const d = `color-mix(in oklab, ${c} ${day ? 72 : 64}%, ${day ? '#2a3a58' : '#2a1658'})`, r = 20 * k; P().shadow(g, '#1c103866', 10 * k, 7 * k, () => { P().shape(g, 0, 0, w, h, r); g.fillStyle = d; g.fill(); }); P().shape(g, 0, 5 * k, w, h, r); g.fillStyle = `color-mix(in oklab, ${d}, #000 38%)`; g.fill(); P().felt(g, 0, 0, w, h, r, c, 200); g.save(); P().shape(g, 0, 0, w, h, r); g.clip(); g.globalAlpha = day ? .28 : .36; g.fillStyle = day ? '#2a3a58' : '#2a1658'; g.fillRect(0, 0, w, h); g.restore(); P().shape(g, 8 * k, 8 * k, w - 16 * k, h - 16 * k, r - 6 * k); g.strokeStyle = `color-mix(in oklab, ${c}, #fff 45%)`; g.lineWidth = 2.5 * k; g.setLineDash([7 * k, 5 * k]); g.stroke(); g.setLineDash([]); };

    /* ---------- The TV: two plates ---------- */
    function onTV() {
      const { k: u, top, high } = at, sx = at.plates[0][0];
      t.sign(at.title); { const w = long(at.title.lines[0], at.title.size) + 1.7 * at.title.size; boxes.push({ t: at.title.lines[0], x: at.title.x - w / 2, y: at.title.y - at.title.size * .8, w, h: at.title.size * 1.6 }); }
      at.plates.forEach(([x, w]) => plate(t.desk, x, top, w, high));
      if (now.away || now.none) { // a companion on the plate, and what is to be said
        const w = at.plates[0][1], cat = 176 * u, cx = sx + w / 2, feet = top + (now.away ? 190 : 250) * u; pet(t.crowd, now.pet, cx, feet, cat, 'happy');
        const s = 19 * u, lines = wrap(now.away ? now.away.say : now.none, s, w - 120 * u, 800); lines.forEach((l, i) => sheet(t.ui, 'nothing', cx - w / 2, feet + 20 * u + i * 26 * u, w, 26 * u, [[l, w / 2, 13 * u, s, 800, ink()]])); if (now.away) press({ box: t.ui }, 'again', now.away.go, 22 * u); return;
      }
      tab(0); tab(1); now.tab ? records() : ranking();
    }
    // The title of a plate, and the place under it.
    const head = (x, y, text, w, u) => { const [s, size] = cut(text, 23 * u, w, undefined); sheet(t.ui, 'head', x, y + 18 * u, w, 28 * u, [[s, 0, 14 * u, size, undefined, ink(), 'left']]); };
    // A companion or a ball, and a sentence under it, in the middle of a room.
    const nothing = (x, y, w, h, who, text, u) => { const s = 18 * u, lines = wrap(text, s, w - 20 * u, 800), c = 150 * u, all = c * 1.16 + 16 * u + lines.length * 24 * u, y0 = y + (h - all) / 2, cx = x + w / 2; if (who) pet(t.crowd, who, cx, y0 + c * 1.14, c * .95, 'idle'); else sheet(t.ui, 'bigball', cx - c / 2, y0, c, c, [], g => ball(g, c / 2, c / 2, c)); lines.forEach((l, i) => sheet(t.ui, 'none', x, y0 + c * 1.16 + 16 * u + i * 24 * u, w, 24 * u, [[l, w / 2, 12 * u, s, 800, ink()]])); };

    function ranking() {
      const { k: u, top, high, plates: [[lx, lw], [rx, rw]] } = at, wk = now.week, inner = lw - 44 * u;
      head(lx + 22 * u, top, wk.title, inner, u); { const [say, s] = cut(wk.say, 15 * u, inner, 700); sheet(t.ui, 'say', lx + 22 * u, top + 51 * u, inner, 19 * u, [[say, 0, 9.5 * u, s, 700, soft(), 'left']]); }
      const best = wk.players.slice(0, 3), rest = wk.players.slice(3, 8), rows = Math.ceil(rest.length / 3), below = rows ? rows * 42 * u + (rows - 1) * 6 * u + 10 * u : 0;
      if (!best.length) nothing(lx, top + 70 * u, lw, high - 80 * u, wk.pet, wk.none, u);
      else {
        const foot = top + high - 14 * u - below, room = foot - (top + 72 * u), size = [182, 164, 150], overlap = 14, tag = 27 * u, q = Math.min(1, ...best.map(p => (room - tag - 5 * u) / ((tall(p) * 118 + size[Math.min(3, p.rank) - 1] - overlap) * u))), w = 154 * u, cat = 118 * u * q, v = [44, 40, 37][0] * u * (rows > 1 ? .68 : rows ? .82 : .95);
        best.forEach((p, i) => {
          const n = Math.min(3, p.rank) - 1, x = lx + lw / 2 + (i - (best.length - 1) / 2) * 166 * u, h = size[n] * u * q, c = { x, w, high: h, tag: 26 * u * q, linen: h - 26 * u * q - 21 * u };
          reel(t.crowd, p, c, foot, n, w / 13, 0, [v, 20 * u * (rows > 1 ? .85 : 1)]); const feet = foot - h + overlap * u * q; pet(t.crowd, p, x, feet, cat, n ? 'idle' : 'love');
          const [label, s] = cut(p.label, 16 * u, w - 20 * u), bw = long(label, s) + 22 * u, by = feet - cat * tall(p) - 4 * u - tag; boxes.push({ t: 'cat ' + p.name, x: x - cat * .4, y: feet - cat * tall(p), w: cat * .8, h: cat * tall(p) * .8 });
          sheet(t.ui, 'rank', x - bw / 2, by, bw, tag, [[label, bw / 2, tag / 2, s, undefined, '#46308f']], g => { P().shape(g, 0, 0, bw, tag, 9 * u); g.fillStyle = METAL[n][2]; g.fill(); P().shape(g, 3 * u, 3 * u, bw - 6 * u, tag - 6 * u, 7 * u); g.strokeStyle = METAL[n][3]; g.lineWidth = 1.5 * u; g.setLineDash([5 * u, 3 * u]); g.stroke(); g.setLineDash([]); }, [4, 4, 4, 4]);
        });
        const cw = (inner - 20 * u) / 3; rest.forEach((p, i) => {
          const x = lx + 22 * u + i % 3 * (cw + 10 * u), y = foot + 10 * u + Math.floor(i / 3) * 48 * u, [pl, ps] = cut(p.place, 16 * u, 30 * u), lead = long(pl, ps) + 3 * u + 34 * u + 4 * u, room = cw - lead, [name, ns] = cut(p.name, 15 * u, room, 900, 10 * u), [pts, ss] = cut(p.aria, 14 * u, room, 700, 10 * u);
          sheet(t.ui, 'rest|' + p.cat + p.look, x, y, cw, 42 * u, [[pl, 0, 21 * u, ps, undefined, winner(), 'left'], [name, lead, 13 * u, ns, 900, ink(), 'left'], [pts, lead, 31 * u, ss, 700, ink(), 'left']], g => face(g, p, 34 * u, lead - 21 * u, 21 * u), [4, 6, 4, 6]);
        });
      }
      const b = now.beats, bi = rw - 36 * u, x = rx + 18 * u; head(x, top, b.title, bi, u);
      if (!b.duels.length) return nothing(rx, top + 50 * u, rw, high - 60 * u, null, b.none, u);
      const area = high - 64 * u, each = Math.min(area / 3, 120 * u); b.duels.forEach((d, i) => {
        const cy = top + 52 * u + each * i + each / 2, face1 = 68 * u, bx = face1 + 7 * u, bw = bi - 2 * bx, half = bw / 2 - 4 * u, [an, as] = cut(d.a.name, 16 * u, half, 900, 10 * u), [bn, bs] = cut(d.b.name, 16 * u, half, 900, 10 * u), mood = (me, you) => me > you ? 'happy' : me < you ? 'sad' : 'idle';
        const [w1, w2] = d.wins, n = +w1.replace(/\D/g, ''), o = +w2.replace(/\D/g, ''), bits = [[w1, 24 * u, undefined, n > o ? winner() : ink()], [b.to, 21 * u, undefined, soft()], [w2, 24 * u, undefined, o > n ? winner() : ink()]], whole = bits.reduce((s, [v, z, w]) => s + long(v, z, w) + 7 * u, -7 * u); let sx = bx + bw / 2 - whole / 2;
        const score = bits.map(([v, z, w, c]) => { const row = [v, sx, 61 * u, z, w, c, 'left']; sx += long(v, z, w) + 7 * u; return row; }), y = cy - 38 * u;
        sheet(t.ui, ['duel', d.a.cat, d.a.look, d.b.cat, d.b.look, d.share, d.a.colour, d.b.colour].join(), x, y, bi, 76 * u, [[an, bx, 12 * u, as, 900, ink(), 'left'], [bn, bx + bw, 12 * u, bs, 900, ink(), 'right'], ...score], g => {
          face(g, d.a, face1, face1 / 2, 38 * u, mood(n, o)); face(g, d.b, face1, bi - face1 / 2, 38 * u, mood(o, n)); const at1 = clamp(d.share, .12, .88); tug(g, bx, 25 * u, bw, 26 * u, at1, d.a.colour, d.b.colour, 9 * u); ball(g, bx + bw * at1, 38 * u, 36 * u);
        }, [8, 8, 8, 8]);
      });
    }

    function records() {
      const { k: u, top, high, plates: [[lx, lw], [rx, rw]] } = at, rec = now.records, n = rec.list.length, cols = n < 2 ? 1 : 2, rows = Math.ceil(n / cols), gap = 12 * u, x0 = lx + 22 * u, w = lw - 44 * u, y0 = top + 60 * u, h = high - 78 * u, ph = (h - (rows - 1) * gap) / Math.max(1, rows);
      head(x0, top, rec.title, w, u);
      rec.list.forEach((r, i) => {
        const wide = cols > 1 && i === n - 1 && n % 2, pw = cols < 2 || wide ? w : (w - gap) / 2, x = x0 + (i % cols) * (pw + gap), y = y0 + Math.floor(i / cols) * (ph + gap), lead = 74 * u, room = pw - lead - 14 * u, sub = r.small ? `${r.name}, ${r.small}` : r.name;
        const [title, ts] = cut(r.title, 14 * u, room, 800, 10 * u), [big, bs] = cut(r.big, 21 * u, room, undefined, 11 * u), [name, ns] = cut(sub, 14 * u, room, 800, 10 * u), mid = ph / 2;
        sheet(t.ui, ['patch', i, ...r.faces.map(f => [f.cat, f.look])].join(), x, y, pw, ph, [[title, lead, mid - 20 * u, ts, 800, '#fff', 'left'], [big, lead, mid, bs, undefined, '#ffe08a', 'left', ['#1c103888', 2 * u]], [name, lead, mid + 20 * u, ns, 800, '#fff', 'left']], g => {
          patch(g, pw, ph, PATCH[i % 4], u); const f = r.faces, c = 39 * u, tiny = f.length > 2;
          if (f.length < 2) face(g, f[0], 50 * u, c, mid, 'love'); else f.forEach((who, j) => face(g, who, (tiny ? 27 : 38) * u, tiny ? c + (f.length === 3 && !j ? 0 : ((f.length === 3 ? j - 1 : j % 2) - .5) * 28 * u) : c, mid + (tiny ? ((f.length === 3 ? j > 0 : j > 1) ? 1 : -1) * 13 * u : (j - .5) * 32 * u), 'love'));
        }, [8, 8, 8, 14]);
      });
      today(rx, rw, u);
    }
    // Today's puzzle and yesterday's, in the same rows.
    function today(rx, rw, u) {
      const { top, high } = at, x = rx + 18 * u, w = rw - 36 * u, T1 = now.today, Y = now.yesterday, count = l => clamp(l.length, 3, 5), n = count(T1.rows) + count(Y.rows), r = Math.min(44 * u, (high - 36 * u - 96 * u) / n);
      let y = top + 18 * u;
      const title = text => { const [s, size] = cut(text, 23 * u, w); sheet(t.ui, 'day', x, y, w, 28 * u, [[s, 0, 14 * u, size, undefined, ink(), 'left']]); y += 36 * u; };
      const say = text => { const s = 16 * u; for (const l of wrap(text, s, w, 800)) { sheet(t.ui, 'dayline', x, y, w, 21 * u, [[l, 0, 10 * u, s, 800, ink(), 'left']]); y += 21 * u; } y += 6 * u; };
      const row = p => {
        const right = p.score !== null ? long(p.score, 20 * u) : p.on ? 24 * u : long(p.wait, 14 * u, 800), lead = 21 * u + r * .98 + 8 * u, [name, ns] = cut(p.name, 17 * u, w - lead - right - 8 * u, 900, 10 * u);
        const items = [[name, lead, r / 2, ns, 900, ink(), 'left']]; if (p.place) items.unshift([String(p.place), 6.5 * u, r / 2, 18 * u, undefined, ink()]);
        if (p.score !== null) items.push([p.score, w, r / 2, 20 * u, undefined, winner(), 'right']); else if (!p.on) items.push([p.wait, w, r / 2, 14 * u, 800, soft(), 'right']);
        sheet(t.ui, ['dayrow', p.cat, p.look, p.mood, p.on].join(), x, y, w, r, items, g => {
          g.save(); if (p.score === null && !p.on) g.globalAlpha = .62; face(g, p, r * .98, 21 * u + r * .49, r / 2, p.mood); g.restore();
          if (p.score === null && p.on) { const cx = w - 12 * u, cy = r / 2; g.beginPath(); g.arc(cx, cy, 11 * u, 0, 7); g.fillStyle = '#2fa577'; g.fill(); g.strokeStyle = '#fff6e6'; g.lineWidth = 2 * u; g.stroke(); g.beginPath(); g.moveTo(cx - 5.5 * u, cy); g.lineTo(cx - 2 * u, cy + 3.5 * u); g.lineTo(cx + 4.5 * u, cy - 4 * u); g.strokeStyle = '#fff'; g.lineWidth = 3 * u; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
        }, [6, 2, 6, 2]); y += r;
      };
      title(T1.title); if (T1.rows.length) T1.rows.forEach(row); else say(T1.none);
      y += 10 * u; sheet(t.ui, 'dash', x, y, w, 2 * u, [], g => { g.strokeStyle = day ? '#23465a55' : '#fff6e655'; g.lineWidth = 2 * u; g.setLineDash([7 * u, 5 * u]); g.beginPath(); g.moveTo(0, u); g.lineTo(w, u); g.stroke(); }, [2, 4, 2, 4]); y += 12 * u;
      title(Y.title); if (Y.rows.length) Y.rows.forEach(row); else say(Y.none);
    }

    /* ---------- A phone or a computer: one long page ---------- */
    function onPhone() {
      const { k, x, cw, wide } = at, el = document.querySelector('#app .hall.house .scroller');
      list = S.scroller({ box: t.ui, ui: S.root.ui }, 0, 0, W, H, at.long, { el });
      const row = (a, b, make) => list.row(a, b, make);
      { const s = at.title; row(0, s.y + s.size * 2, r => { S.pic(r.box, Hall.label(S, 'house', now.title, s), s.x, s.y); const w = long(now.title, s.size) + 1.7 * s.size; boxes.push({ t: now.title, x: s.x - w / 2, y: s.y - s.size * .8, w, h: s.size * 1.6 }); }); }
      if (at.line) { const l = at.line; row(l.y - 40, l.y + 40, r => { t.strip('line', l, 800, r.box); for (let i = 0; i < l.lines.length; i++) boxes.push({ t: l.lines[i], x: l.x - long(l.lines[i], l.size, 800) / 2, y: l.y + (i - (l.lines.length - 1) / 2) * 1.28 * l.size - l.size / 2, w: long(l.lines[i], l.size, 800), h: l.size }); }); }
      if (spots.back) row(spots.back.y - 20, spots.back.y + spots.back.h + 20, r => press(r, 'back', now.back, 19 * k));
      if (at.empty) {
        const e = at.empty; row(e.y - 20, e.y + e.h + 40, r => { plate(r.box, e.x, e.y, e.w, e.h); pet(r.box, now.pet, W / 2, e.y + e.pad + e.cat * tall(now.pet), e.cat, 'happy'); e.lines.forEach((l, i) => sheet(r.box, 'nothing', e.x, e.y + e.pad + e.cat * tall(now.pet) + 14 * k + i * 23 * k, e.w, 23 * k, [[l, e.w / 2, 11.5 * k, 17 * k, 800, ink()]])); if (now.away) press(r, 'again', now.away.go, 22 * k); });
        return;
      }
      const p = now.week.players;
      if (at.podium) row(at.foot - 400 * k, at.foot + 20, r => at.podium.forEach(c => {
        const who = p[c.i], em = 11 * k; reel(r.box, who, c, at.foot, c.i, em, c.i ? 0 : 13.5 * k, [(c.i === 0 ? 40 : c.i === 2 ? 25 : 29) * k, (c.i ? 14 : 16) * k]); const feet = at.foot - c.high + 12 * k, wins = c.i ? 0 : 4; pet(r.box, who, c.x, feet, c.cat, c.i ? 'happy' : 'love', wins);
        const h = c.cat * tall({ ...who, wins }); boxes.push({ t: 'cat ' + who.name, x: c.x - c.cat * .4, y: feet - h, w: c.cat * .8, h: h * .8 });
      }));
      if (at.league) { const b = at.league; row(b.y - 10, b.y + b.h + 30, r => { plate(r.box, b.x, b.y, b.w, b.h); p.slice(3).forEach((q, i) => {
        const h = at.row, y = b.y + 12 * k + i * h, place = String(i + 4), lead = 38 * k + 58 * k, points = cut(q.points, 24 * k, b.w * .3), room = b.w - 18 * k - lead - long(points[0], points[1]) - 12 * k, [name, ns] = cut(q.name, 16 * k, room, 900, 11 * k);
        sheet(r.box, ['league', q.cat, q.look, q.share, q.colour].join(), b.x, y, b.w, h, [[place, 24 * k, h / 2, 19 * k, undefined, ink()], [name, lead, h / 2 - 10 * k, ns, 900, ink(), 'left'], [points[0], b.w - 18 * k, h / 2, points[1], undefined, ink(), 'right']], g => { face(g, q, 48 * k, 38 * k + 24 * k, h / 2); P().shape(g, lead, h / 2 + 5 * k, room, 10 * k, 5 * k); g.fillStyle = day ? '#d8eee2' : '#1e1446'; g.fill(); P().shape(g, lead, h / 2 + 5 * k, Math.max(10 * k, room * q.share), 10 * k, 5 * k); g.fillStyle = q.colour; g.fill(); }, [0, 4, 0, 4]);
      }); }); }
      at.patches.forEach(c => row(c.y - 50, c.y + c.h + 30, r => {
        const { r: rec, w, h } = c, colour = PATCH[c.n % 6], f = rec.faces, n = f.length, disc = [62, 54, 45, 37][n - 1] * k, small = [44, 38, 30, 25][n - 1] * k, step = disc - [0, 2, 3, 2][n - 1] * k; let y = 34 * k;
        const items = [], add = (text, s, wt, col, least, under) => { const [v, size] = cut(text, s, w - 20 * k, wt, least); items.push([v, w / 2, y + s * .6, size, wt, col, 'center', under]); y += s * 1.2; };
        for (const l of c.title) add(l, c.ts, 800, '#fff'); y += 2 * k; add(rec.big, 23 * k, undefined, '#ffe08a', 11 * k, ['#1c103888', 2 * k]); y += 2 * k; for (const l of c.name) add(l, 14 * k, 800, '#fff', 10 * k); if (rec.small) add(rec.small, 13 * k, 800, '#fff', 10 * k);
        // its winner sewn on a badge that stands on the patch
        sheet(r.box, ['frame', c.n, ...f.map(q => [q.cat, q.look])].join(), c.x, c.y, w, h, items, g => { patch(g, w, h, colour, k); f.forEach((who, j) => { const x = w / 2 + (j - (n - 1) / 2) * step; P().shadow(g, '#1c103877', 4 * k, 3 * k, () => g.drawImage(P().im('disc'), x - disc / 2, -disc / 2, disc, disc)); g.beginPath(); g.arc(x, 0, disc * .4, 0, 7); g.strokeStyle = colour; g.lineWidth = 2.5 * k; g.setLineDash([6 * k, 4 * k]); g.stroke(); g.setLineDash([]); face(g, who, small, x, 0, 'happy'); }); }, [10, 36, 10, 16]);
      }));
      const title = (r, b, text) => { const [s, size] = cut(text, 22 * k, b.w - 36 * k); sheet(r.box, 'title', b.x + 18 * k, b.y + 16 * k, b.w - 36 * k, 28 * k, [[s, 0, 14 * k, size, undefined, ink(), 'left']]); };
      { const b = at.today; row(b.y - 10, b.y + b.h + 30, r => {
        plate(r.box, b.x, b.y, b.w, b.h); title(r, b, now.today.title); let y = b.y + 48 * k; const w = b.w - 36 * k;
        now.today.rows.forEach((q, i) => { const [score, ss] = cut(q.score, 22 * k, w * .3), lead = 28 * k + 44 * k, [name, ns] = cut(q.name, 17 * k, w - lead - long(score, ss) - 12 * k, 900, 11 * k); sheet(r.box, ['mini', q.cat, q.look, q.mood].join(), b.x + 18 * k, y, w, 46 * k, [[String(i + 1), 10 * k, 23 * k, 19 * k, undefined, ink()], [name, lead, 23 * k, ns, 900, ink(), 'left'], [score, w, 23 * k, ss, undefined, ink(), 'right']], g => face(g, q, 38 * k, 28 * k + 19 * k, 23 * k, q.mood), [4, 2, 4, 2]); y += 46 * k; });
        for (const l of at.todayLines) { y += 4 * k; for (const text of l.lines) { sheet(r.box, 'minisay', b.x + 18 * k, y, w, 1.35 * at.lineSize, [[text, 0, .68 * at.lineSize, at.lineSize, l.faded ? 700 : 800, l.faded ? soft() : ink(), 'left']]); y += 1.35 * at.lineSize; } y += 4 * k; }
      }); }
      { const b = at.beats; row(b.y - 10, b.y + b.h + 30, r => {
        plate(r.box, b.x, b.y, b.w, b.h); title(r, b, now.beats.title); const w = b.w - 36 * k; let y = b.y + 50 * k;
        if (at.beatsNone) return at.beatsNone.forEach(text => { sheet(r.box, 'nobeats', b.x + 18 * k, y, w, 20 * k, [[text, 0, 10 * k, 15 * k, 700, soft(), 'left']]); y += 20 * k; });
        now.beats.duels.forEach(d => {
          const f = 46 * k, bx = f + 12 * k, bw = w - 2 * bx, half = bw / 2 - 4 * k, [an, as] = cut(d.a.name, 16 * k, half, 900, 10 * k), [bn, bs] = cut(d.b.name, 16 * k, half, 900, 10 * k), [score, ss] = cut(`${d.wins[0]} – ${d.wins[1]}`, 19 * k, bw), n = +d.wins[0].replace(/\D/g, ''), o = +d.wins[1].replace(/\D/g, '');
          sheet(r.box, ['versus', d.a.cat, d.a.look, d.b.cat, d.b.look, d.share, d.a.colour, d.b.colour].join(), b.x + 18 * k, y, w, 72 * k, [[an, bx, 14 * k, as, 900, ink(), 'left'], [bn, bx + bw, 14 * k, bs, 900, ink(), 'right'], [score, w / 2, 56 * k, ss, undefined, ink()]], g => {
            face(g, d.a, f, f / 2, 36 * k, n >= o ? 'happy' : 'sad'); face(g, d.b, f, w - f / 2, 36 * k, o >= n ? 'happy' : 'sad'); g.save(); P().shape(g, bx, 29 * k, bw, 11 * k, 6 * k); g.clip(); const at1 = bx + bw * d.share; g.fillStyle = d.a.colour; g.fillRect(bx, 29 * k, bw, 11 * k); g.fillStyle = d.b.colour; g.fillRect(at1, 29 * k, bx + bw - at1, 11 * k); g.fillStyle = '#fff'; g.fillRect(at1 - 2 * k, 29 * k, 4 * k, 11 * k); g.restore();
          }, [4, 4, 4, 4]); y += 78 * k;
        });
      }); }
      list.see();
    }

    function draw() { boxes = []; cuts = []; list = null; t.hits.clear(); for (const o of [t.low, t.desk, t.crowd, t.ui]) wipe(o); at.tv ? onTV() : onPhone(); }
    draw(); here = place(now);
    return {
      hits: t.hits, page: t.page, get boxes() { list?.all(); return boxes; }, get cuts() { list?.all(); return cuts; }, get list() { return list; },
      // Another tab, or other results, on the same room: everything on it is put again. Not if the light or the pictures it takes have changed.
      change(next) { if (place(next) !== here || next.tv !== at.tv) return false; const to = layout(next, W, H, at.edges); now = next; for (const n of Object.keys(spots)) delete spots[n]; Object.assign(spots, to.spots); for (const n of Object.keys(at)) if (n !== 'spots') delete at[n]; Object.assign(at, to, { spots }); draw(); S.draw(); return true; },
    };
  }
  Hall.add(['house'], { files, layout, build });
  return { layout };
})();
window.Hearth = Hearth;
