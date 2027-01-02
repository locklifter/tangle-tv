// The page between two rounds, drawn by knit.js on the stage of hall.js: the board, where the finest words that nobody found are traced one after the other with their
// meaning, how some played (the mentions), and the companions. bigscreen.js (`recapOf`) says what there is to show; `layout` says where everything goes, in page units.
//   m: { kind: 'recap', seats, title, letters, size, gold, head: what stands over the words, words: [{ w, say, path }], awards: [{ pid, cat, look, title, text }], go, leave, digits: what may stand under a name }
const Recap = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w)));
  const TONE = { 4: '#4fc78f', 5: '#43b4ea', 6: '#a17cf2' }, RAIN = ['#ff6f8e', '#ffae42', '#ffe066', '#4fc78f', '#43b4ea', '#a17cf2'], ink = () => Knit.day() ? '#23465a' : '#fff6e6';
  const files = m => [...new Set(['felt', 'stitch', ...[3, 4, 5, 6, 7].map(n => Art.cord(n)[0]), ...P().sceneryFiles(lightOf('party')), ...Troupe.files(m.seats), ...Knit.sheetsIn(Art.tray(m.size) + Art.tile(0, 0, 0) + Art.glyph('A', 0, 0) + m.awards.map(a => Art.head(a.cat, 'happy', a.look)).join(''))])].filter(Boolean);

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down, gear]) {
    const wide = W > H * 1.05, mid = W / 2, at = { W, H, wide, spots: {} }, spot = (n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; }, n = m.seats.length, title = (size, room) => fit(m.title, size, room - 1.7 * size);
    if (wide) {
      const u = at.k = Math.min(W / 960, H / 540), full = Math.min(W - 56 * u, 1010 * u), x0 = mid - full / 2, b = 270 * u, right = 258 * u, rx = x0 + full - right, y = up + 88 * u + (H - 540 * u) * .3, px = x0 + b + 18 * u;
      at.title = { x: mid, y: y - 40 * u, size: title(30 * u, 2 * (gear - mid) - 24 * u), hang: y }; at.board = { x: x0, y, w: b }; at.panel = { x: px, y, w: (m.awards.length ? rx - 18 * u : x0 + full) - px, h: b };
      at.awards = m.awards.map((a, i, l) => ({ ...a, x: rx, y: y + b / 2 + (i - l.length / 2) * 95 * u + 7.5 * u, w: right, h: 80 * u, face: 56 * u, big: 17 * u, small: 15 * u }));
      const low = H - down - 540 * u > 0 ? (H - down - y - b - 182 * u) * .4 : 0; spot('next', rx, y + b + 28 * u + low, right, 58 * u); spot('leave', rx, y + b + 102 * u + low, right, 40 * u); at.big = fit(m.go, 23 * u, right - 34 * u); at.small = 17 * u;
      const zone = rx - 18 * u - x0, floor = H - down - 50 * u - low * .5, far = Math.min(158 * u, zone / n), w = Math.min(104 * u, far * .96); at.seats = Hall.row(m, zone, floor, w, far, 15 * u, { edge: 0 }).map(s => ({ ...s, x: s.x + x0 })); at.under = 14 * u; return at;
    }
    // Upright: one under the other. What there is no room for is a mention, never a word.
    const k = at.k = Math.max(.7, Math.min(W / 411, H / (W > .6 * H ? 1000 : 800), 1.6)), f = Math.max(k, .82), w = Math.min(W - 24 * k, 560 * k), x = mid - w / 2, lh = Math.max(40, 42 * k), go = 58 * k, ly = H - down - 12 * k - lh, ny = ly - 10 * k - go, rows = Math.ceil(n / 4) || 1, cw = Math.min((rows > 1 ? 58 : 78) * k, w / 4 * .9), crowd = rows * (cw * 1.22 + 34 * k), top = Math.max(up + 52 * k, 54);
    const size = title(25 * k, W - 20 * k), y = top + 2.1 * size + 6 * k, room = ny - 10 * k - crowd - y, one = 48 * f, shown = m.awards.slice(0, Math.max(0, Math.min(3, Math.floor((room - (W > .6 * H ? 390 : 290) * k) / (one + 7 * k))))), left = room - shown.length * (one + 7 * k) - 20 * k, ph = Math.max(132 * k, Math.min(190 * k, left * .42)), b = Math.min(w * .86, left - ph);
    at.title = { x: mid, y: top + .9 * size, size, hang: top + size }; at.board = { x: mid - b / 2, y, w: b }; at.panel = { x, y: y + b + 10 * k, w, h: ph }; at.awards = shown.map((a, i) => ({ ...a, x, y: y + b + ph + 22 * k + i * (one + 7 * k), w, h: one, face: 40 * f, big: 15.5 * f, small: 13 * f }));
    spot('next', x, ny, w, go); spot('leave', mid - w * .32, ly, w * .64, lh); at.big = fit(m.go, 25 * k, w - 50 * k); at.small = 15.5 * f; at.seats = Hall.row(m, W, ny - 10 * k - 34 * k, cw, w / 4, 13 * f, { edge: 10 * k, most: 4, high: 1.22 + 34 * k / cw }); at.under = 12 * f; return at;
  }

  /* ---------- What is painted ---------- */
  const clothOf = day => (g, w, h) => { if (day) return P().card(g, 0, 0, w, h); const r = Math.min(28, h * .3); P().shadow(g, '#0d062a66', 14, 18, () => { P().shape(g, 0, 8, w, h, r); g.fillStyle = '#1c1240'; g.fill(); }); P().felt(g, 0, 0, w, h, r, '#30225f', 256); P().shape(g, 1.5, 1.5, w - 3, h - 3, r - 1.5); g.strokeStyle = '#9b86e6'; g.lineWidth = 3; g.stroke(); };
  // The card where the finest words come one after the other, traced on the board, each with its meaning. at: { wide, k, panel }.
  function tell(S, desk, m, at, board) {
    const { k } = at, day = Knit.day(), cloth = clothOf(day);
    const p = at.panel, big = (at.wide ? 20 : 17) * k, x = p.x + p.w / 2; S.pic(desk, S.piece(`panel|recap|${m.head}|${Math.round(p.w)}|${Math.round(p.h)}|${day}`, [-20, -20, p.w + 40, p.h + 70], g => { cloth(g, p.w, p.h); P().write(g, m.head, p.w / 2, (at.wide ? 2.3 : 1.25) * big, F(big), ink()); }), p.x, p.y);
    // A word in tiles, painted whole, and its meaning under it.
    const line = at.wide ? 118 * k : 1.25 * big + .32 * (p.h - 1.25 * big), tiles = ({ say }) => { const l = [...say], n = l.length, f = Math.min((at.wide ? 34 : 28) * k, (p.w - 36 * k) / (n * 1.35)), w = f * 1.25, h = f * 1.3, step = f * 1.35, all = n * step, c = i => n >= 7 ? RAIN[i % 6] : TONE[n];
      return S.piece(`word|${say}|${f.toFixed(1)}`, [-all / 2 - 4, -h / 2 - 4, all + 8, h + 14], g => l.forEach((t, i) => { const x = (i - (n - 1) / 2) * step, a = c(i); P().shape(g, x - w / 2, -h / 2 + 4, w, h, f * .3); g.fillStyle = a ? `color-mix(in oklab, ${a} 65%, #2a1c4d)` : '#e39a1d'; g.fill(); P().shape(g, x - w / 2, -h / 2, w, h, f * .3); g.fillStyle = a ? `color-mix(in oklab, ${a} 76%, #fff)` : '#ffe9a8'; g.fill(); P().shape(g, x - w / 2 + 1, -h / 2 + 1, w - 2, h - 2, f * .28); g.strokeStyle = '#ffffff66'; g.lineWidth = 2; g.stroke(); P().write(g, t, x, -f * .02, F(f), '#2a1c4d'); })); };
    const ground = line + (at.wide ? 34 : 28) * k * .65 + (at.wide ? 12 : 6) * k, free = p.h - ground - 12 * k, sense = text => { const room = p.w - 36 * k; let s = (at.wide ? 19 : 15.5) * k, l; const least = Math.min(s, Math.max(11.5, 12.5 * k)); for (;; s *= .95) { l = P().lines(text, F(s, 700), room); if (l.length * 1.28 * s <= free || s < least) break; } const most = Math.max(1, Math.floor(free / (1.28 * s))); if (l.length > most) { l = l.slice(0, most); l[most - 1] = l[most - 1].replace(/[\s,;:.]*$/, '') + '…'; } const h = l.length * 1.28 * s; return S.piece(`said|sense|${text}|${s.toFixed(1)}|${day}`, [-room / 2 - 4, 0, room + 8, h + 4], g => l.forEach((t, i) => P().write(g, t, 0, (i + .5) * 1.28 * s, F(s, 700), ink()))); };
    const word = S.group(desk, x, p.y + line), means = S.group(desk, x, p.y + ground), shown = m.words.map(w => { const o = S.pic(word, tiles(w)); o.visible = false; return o; }); let text = null;
    const clean = () => { for (const o of shown) o.visible = false; text?.destroy(); text = null; };

    return { words: shown, begin({ fresh, hear, told, meaning }) {
        const gone = () => desk.destroyed, quick = Fx.still.matches;
        const known = m.words.map(w => meaning(w.w).catch(() => '')); // asked for now; painted one by one while little else moves
        known.forEach((a, i) => a.then(t => { if (t && !gone()) S.after(400 + i * 300, () => { if (!gone()) sense(t); }); }));
        let i = 0; const one = () => {
          if (gone()) return; clean(); board.trace([]); const at = i++ % m.words.length, { w, say, path } = m.words[at]; let n = 0;
          const end = async () => { const o = shown[at]; o.visible = true; if (!quick) S.frames(o, [{ transform: 'scale(.6)' }, { transform: 'scale(1.06)', offset: .6 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); S.draw(); const t = await known[at]; if (gone()) return; if (t) { text = S.pic(means, sense(t)); if (!quick) S.to(Object.assign(text, { alpha: 0 }), { alpha: 1 }, 260); } told(say, t); S.draw(); S.after(t ? 6000 : 2600, () => { if (gone()) return; if (m.words.length < 2) return; clean(); board.trace([]); S.draw(); S.after(350, one); }); };
          const step = () => { if (gone()) return; if (quick) { board.trace(path); return end(); } board.trace(path.slice(0, ++n)); if (i <= m.words.length) hear(n - 1); S.after(n < path.length ? 210 : 260, n < path.length ? step : end); }; step();
        };
        if (m.words.length) S.after(fresh ? 1200 : 100, one);
    } };
  }

  function build(S, m, at) {
    const { W, H } = S, { k } = at, root = S.root.box, place = P().behind('party', W, H), { hung } = place, day = Knit.day(), by = Knit.next('back');
    S.back(place.paint, '', by, place.key); const garland = S.garland(root, hung), sky = S.group(root), low = S.group(root), desk = S.group(root), crowd = S.group(root), air = S.group(root); garland.light(1);
    const cloth = clothOf(day);
    S.pic(desk, Hall.label(S, 'recap', m.title, at.title), at.title.x, at.title.y);
    const board = S.board(desk, at.board.x, at.board.y, at.board.w, { n: m.size, letters: m.letters, gold: m.gold ?? -1 });

    // The mentions: who, for what.
    const cards = at.awards.map(a => { const o = S.group(desk, a.x + a.w / 2, a.y + a.h / 2); S.pic(o, S.piece(`panel|award|${a.pid}|${a.title}|${a.text}|${Math.round(a.w)}|${day}`, [-a.w / 2 - 20, -a.h / 2 - 20, a.w + 40, a.h + 70], g => {
      g.translate(-a.w / 2, -a.h / 2); cloth(g, a.w, a.h); P().figure(Art.head(a.cat, 'happy', a.look), a.face, 'happy').paint(g, .22 * a.face + a.face / 2, a.h / 2); const tx = 1.38 * a.face, room = a.w - tx - .4 * a.face, f = fit(a.title, a.big, room), say = P().lines(a.text, F(a.small, 700), room).length > 2 || !at.wide ? [a.text] : P().lines(a.text, F(a.small, 700), room), s = Math.min(...say.map(t => fit(t, a.small, room, 700))), tall = f * 1.15 + say.length * s * 1.22;
      P().write(g, a.title, tx, a.h / 2 - tall / 2 + f * .58, F(f), ink(), { align: 'left' }); say.forEach((t, i) => P().write(g, t, tx, a.h / 2 - tall / 2 + f * 1.15 + (i + .5) * s * 1.22, F(s, 700), ink(), { align: 'left' })); }), 0, 0); return { ...a, o }; });
    const troupe = Troupe.open(S, at.seats, { low, crowd, air, sky }); troupe.digits(at.under, m.digits);

    const teller = tell(S, desk, m, at, board);

    return {
      troupe, buttons: new Map(), ui: { box: desk, ui: S.root.ui }, garland, awards: cards, words: teller.words, board,
      pill(pid, t) { troupe.under(pid, t ? [[t, at.under]] : []); },
      // fresh: the page has just come, so the mentions arrive one after the other. hear(i): a letter is reached. told(word, meaning): what a screen reader is told. meaning(word): a promise of its meaning, or of nothing.
      begin({ fresh, hear, told, meaning }) {
        if (fresh && !Fx.still.matches) cards.forEach((c, i) => S.frames(c.o, [{ transform: 'translateX(60px) scale(.8)', opacity: 0 }, { transform: 'translateX(-5px) scale(1.02)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 900 + i * 900, easing: 'ease-out' }));
        teller.begin({ fresh, hear, told, meaning });
      },
    };
  }
  Hall.add(['recap'], { files, layout, build });
  return { layout, teller: tell };
})();
window.Recap = Recap;
