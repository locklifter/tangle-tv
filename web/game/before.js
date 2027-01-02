// The two pages before a game played alone, drawn by knit.js on the stage of hall.js with the pieces of `Porch.kit`: the solo options, and today's puzzle before one plays it.
// home.js (`soloOf`, `dayinOf`) says what there is to show; `layout` says where everything goes, in page units down from the top of the page. A page longer than the
// screen scrolls; the button that plays today's puzzle stays in sight above the tabs (upright), as a sticky element of the page over which it is drawn.
//   m: { kind: 'solopick', title, cat, look, glad, whoLabel, picks: [{ i, on }], langLabel, langs: [[code, name, on]], sizeLabel, sizes: [[n, name, on]], timeLabel, times: [[secs, name, on]], go }
//      { kind: 'dayin', title, cat, look, week, day, month, run: [n, [line, line]] or null, prize: { title, places: [[name, buttons]], rest } or null, who: { n, list: [{ cat, look, mood, name, say, on }] } or null, go, note }
const Before = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => { const to = Math.min(s, s * room / Math.max(1, long(t, s, w))); if (to < .65 * s) tight.add(t); return to; };
  const tight = new Set(); // what had to be made much smaller to fit, for the test
  const BALL = () => `<svg viewBox="-9 -8.5 117 117">${Art.ball()}</svg>`, PLACES = [['#ffd75e', '#4a3510'], ['#d5dbe4', '#2d3947'], ['#e9b285', '#4a2a12']];
  const files = m => [...new Set(['felt', 'stitch', 'button', ...P().sceneryFiles(), ...Knit.sheetsIn([Art.cat(m.cat, 'happy', 0, m.look), ...(m.picks || []).map(p => Art.head(p.i, 'idle')), ...(m.times ? [BALL()] : []), ...(m.who?.list || []).map(p => Art.head(p.cat, p.mood, p.look))].join(''))])];

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down]) {
    const tabs = document.querySelector('#tabs'), bar = tabs && !tabs.hidden ? tabs.getBoundingClientRect() : null, foot = bar?.height ? Math.min(H, bar.top) : H - down, small = W < 375, roomy = W > 760, at = { W, H, k: 1, f: 1, spots: {}, foot, small }, mid = W / 2, top = up + 62, pad = bar?.height ? 96 : 24;
    const spot = (n, x, y, w, h, more) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), ...more }; };
    const end = y => { at.long = Math.round(Math.max(H, y + (bar?.height ? H - foot : down) + 26)); return at; };
    if (m.kind === 'solopick') {
      const w = Math.min(W - 28, 560), x = mid - w / 2, size = roomy ? Math.min(68, Math.round(W * .053)) : small ? 29 : 36, head = roomy ? Math.round(size * 1.82) : small ? 53 : 66, cols = W > 640 ? Math.max(8, Math.min(9, m.picks.length)) : 4, rows = Math.ceil(m.picks.length / cols), ph = W > 640 ? 59 : 57, goH = roomy ? 52 : 76;
      const card = 16 + 31 + rows * (ph + 6) - 6 + 10 + 44 + 10 + 116 + 10 + 115 + 18, sum = head + 38 + card + 18 + goH; let y = top + Math.max(0, (H - top - pad - sum) / 2);
      at.title = { x: mid, y: y + head / 2, size: fit(m.title, size, w * .6), lines: [m.title], hang: head / 2 + 20 }; const cw = small ? 100 : 118; at.cat = { x: x + w - (small ? 12 : 22) - cw / 2, y: y + (small ? -6 : -18) + cw * 140 / 120, w: cw };
      y += head + 38; at.card = [x, y, w, card]; const ix = x + 16, iw = w - 32; let v = y + 16;
      at.labels = [{ t: m.whoLabel, x: ix, y: v + 11 }]; v += 31; const one = (iw - 6 * (cols - 1)) / cols; m.picks.forEach((p, i) => spot('c' + i, ix + i % cols * (one + 6), v + Math.floor(i / cols) * (ph + 6), one, ph)); v += rows * (ph + 6) - 6 + 10;
      const room = iw - long(m.langLabel, 17, 800) - 14, roomy2 = Math.max(87, long('English', 17, 800) + 30) + Math.max(94, long('Français', 17, 800) + 30) <= room, en = roomy2 ? Math.max(87, long('English', 17, 800) + 30) : long('English', 17, 800) + 18, fr = roomy2 ? Math.max(94, long('Français', 17, 800) + 30) : long('Français', 17, 800) + 18; at.labels.push({ t: m.langLabel, x: ix, y: v + 22 }); spot('lang0', ix + iw - fr - 6 - en, v, en, 44); spot('lang1', ix + iw - fr, v, fr, 44); v += 54;
      at.labels.push({ t: m.sizeLabel, x: ix, y: v + 11 }); const half = (iw - 9) / 2; m.sizes.forEach((s, i) => spot('size' + i, ix + i * (half + 9), v + 30, half, 82)); v += 126;
      at.labels.push({ t: m.timeLabel, x: ix, y: v + 11 }); const q = (iw - 27) / 4; m.times.forEach((s, i) => spot('secs' + i, ix + i * (q + 9), v + 30, q, 83));
      y += card + 18; spot('go', x, y, w, goH); return end(y + goH);
    }
    const w = Math.min(380, W - 28), x = mid - w / 2, gap = small ? 11 : 13, goH = roomy ? 52 : 76;
    const colA = (w - 10) * 176 / 350, colB = w - 10 - colA, cw = small ? 100 : 132, ch = cw * 7 / 6, calH = small ? 162 : 184, runH = m.run ? 51 : 0, hero = Math.max(calH + 8, ch + runH);
    const prize = m.prize ? (m.prize.places.length > 1 ? small ? 140 : 147 : small ? 95 : 101) : 0, per = m.who ? m.who.n : 1, who = m.who ? Math.ceil(m.who.list.length / per) * 98 - 6 + 28 : 0;
    const sum = 22 + 59 + 2 + gap + hero + (prize ? gap + prize : 0) + (who ? gap + who : 0) + gap + goH + 28; let y = top + Math.max(0, (H - top - pad - sum) / 2) + 22;
    const size = fit(m.title, 31, w - 60); at.title = { x: mid, y: y + 29, size, lines: [m.title], hang: 52 }; y += 61 + gap;
    at.cal = { x: x + colA / 2, y: y + hero - calH / 2, w: colA - 5, h: calH }; const px = x + colA + 10 + colB / 2; at.cat = { x: px, y: y + hero - runH, w: cw }; if (m.run) at.run = { x: px, y: y + hero - 22, room: colB }; y += hero;
    if (prize) { y += gap; at.prize = [x, y, w, prize]; y += prize; }
    if (who) { y += gap; at.who = [x, y, w, who]; y += who; }
    y += gap; spot('go', x, y, w, goH); at.note = { x: mid, y: y + goH + 19 }; at.stuck = H > W && bar?.height ? foot - 12 - goH : 1e9; return end(y + goH + 28);
  }

  /* ---------- What is painted ---------- */
  const heart = (m, at) => JSON.stringify([m.kind, at.W, at.H, document.body.dataset.scene, document.body.dataset.place, Art.skinned()]);
  function build(S, m, at) {
    const { W, H } = S, t = Porch.kit(S, m, at), { id, day } = t, { spots } = at, box = hallBox(), el = box.querySelector('.scroller');
    const list = S.scroller({ box: t.desk, ui: S.root.ui }, 0, 0, W, H, at.long, { el }), page = list.row(-1e5, 1e5).box; list.see();
    const ink = () => day ? '#23465a' : '#fff6e6', css = (n, or) => Knit.css(n) || or, glow = () => Knit.css('--halo');
    const put = (parent, name, x, y, w, h, paint, edge = 16, mid = 0) => S.pic(parent, S.piece(id(name, w, h), [-edge - mid * w / 2, -edge - mid * h / 2, w + 2 * edge, h + 2 * edge + 10], paint), x, y); // (x, y): its corner, or its middle (`mid`)
    const words = (parent, name, text, x, y, size, { weight = 800, colour = ink(), align = 'center', halo } = {}) => { const l = long(text, size, weight) + 12, left = align === 'left' ? -6 : -l / 2; S.pic(parent, S.piece(id('words', name, text, size, colour), [left, -size, l, 2 * size], g => P().write(g, text, 0, 0, F(size, weight), colour, { align, glow: halo })), x, y); };
    const pet = (a, parent) => t.pet(parent, a, { mood: 'happy' });
    const panel = (name, [x, y, w, h]) => { const dim = !day; put(page, name, x, y, w, h, g => { g.translate(w / 2, h / 2); P().cloth(g, { w, h, r: 22, c: dim ? '#35276a' : css('--cream', '#fff6e4'), e: dim ? '#1b1240' : css('--lip', '#e0cfae'), lip: dim ? 5 : 8, drop: '#3a2a5530', felt: 256, rim: [dim ? '#8f7be0' : '#fff', dim ? 2 : 3] }); }, 24); };
    const draw = () => {
      tight.clear();
      for (const o of [page, t.ui]) for (const c of o.removeChildren()) c.destroy({ children: true }); t.hits.clear(); el.onscroll = null;
      t.sign(at.title, page);
      if (m.kind === 'solopick') options(); else today();
    };
    // A small cushion of felt that can be chosen, with what is on it.
    const choice = (name, tag, on, r, lip, inside, over = {}) => t.slab(name, tag + '|' + on, { c: on ? css('--ink', '#23465a') : css('--tint', '#d6ebe4'), e: on ? css('--inkedge', '#12323a') : css('--tintlip', '#98c4b5'), r, lip, drop: null, ...over }, inside, page);
    function options() {
      const [x, y, w, h] = at.card; put(page, 'solocard', x, y, w, h, g => P().plate(g, w, h, 28), 24);
      at.labels.forEach((l, i) => words(page, 'label' + i, l.t, l.x, l.y, 17, { align: 'left', colour: css('--ink', ink()) }));
      m.picks.forEach((p, i) => { const c = Art.at(p.i); choice('c' + i, p.i, p.on, at.W > 640 ? 16 : 13, 5, (g, bw, bh) => { if (p.on) { P().shape(g, -bw / 2 - 1.5, -bh / 2 - 1.5, bw + 3, bh + 3, (at.W > 640 ? 16 : 13) + 1.5); g.strokeStyle = css('--ink', '#23465a'); g.lineWidth = 3; g.stroke(); } const s = Math.min(bw * .94, bh * 1.1, 60); P().figure(Art.head(p.i, 'idle'), s, 'idle').paint(g, 0, -1); }, p.on ? { c: c.scarf, e: '#0003' } : {}); });
      const text = (g, s, v, on, size, x = 0, weight = 800) => P().write(g, s, x, v, F(size, weight), on ? css('--cream', '#fff6e4') : css('--ink', '#23465a'));
      m.langs.forEach(([code, name, on], i) => choice('lang' + i, code, on, 13, 4, (g, bw) => text(g, name, 0, on, fit(name, 17, bw - 10, 800))));
      const ring = (g, bw, bh) => { P().shape(g, -bw / 2 + 1.5, -bh / 2 + 1.5, bw - 3, bh - 3, 16.5); g.strokeStyle = '#ff6f9c'; g.lineWidth = 3; g.stroke(); };
      m.sizes.forEach(([n, name, on], i) => choice('size' + i, n, on, 18, 4, (g, bw, bh) => {
        if (on) ring(g, bw, bh); const small = at.small, s = small ? 17 : 20, side = Math.min(70, bh - 12), gap = small ? 7 : 12, tw = long(name, s), left = -(side + gap + tw) / 2, cell = (58 - (n - 1) * 3) / n;
        P().shape(g, left, -side / 2, side, side, 9); g.fillStyle = '#2b1a58'; g.fill(); g.strokeStyle = '#b79af0'; g.lineWidth = 2; P().shape(g, left + 1, -side / 2 + 1, side - 2, side - 2, 8); g.stroke();
        const z = (side - 10) / 58, hot = n > 4 ? [1, 2, 8, 12, 13, 19] : [0, 1, 6, 7, 11]; for (let c = 0; c < n * n; c++) { const cx = left + 5 + (c % n) * (cell + 3) * z, cy = -side / 2 + 5 + Math.floor(c / n) * (cell + 3) * z, lit = hot.includes(c); for (const [dy, colour] of [[1, lit ? '#b93563' : '#c9a877'], [0, lit ? '#ff6f9c' : '#fff1d2']]) { P().shape(g, cx, cy + dy, cell * z, cell * z, 3); g.fillStyle = colour; g.fill(); } }
        text(g, name, 0, on, s, left + side + gap + tw / 2, 'round');
      }));
      m.times.forEach(([v, name, on], i) => choice('secs' + i, v, on, 18, 4, (g, bw, bh) => { if (on) ring(g, bw, bh); const d = Math.round(48 * Math.sqrt(v / 180)) * .92; P().figure(BALL(), d).paint(g, 0, -bh / 2 + 9 + 22); text(g, name, bh / 2 - 19, on, fit(name, at.small ? 15 : 17, bw - 6), 0, 'round'); }));
      go(spots.go.h > 60 ? 27 : 18, page, 'go');
      const c = at.cat; pet(c, page); // over the card, as if it looked over its edge
    }
    function go(size, parent, name) { t.slab(name, m.go, { pill: 'pill-hot' }, (g, w) => P().write(g, m.go, 0, 0, F(fit(m.go, size, w - 40)), '#fff', { under: ['#8f1748', .06 * size] }), parent); }
    function today() {
      const c = at.cal, turn = -2.5 * Math.PI / 180, small = at.small;
      put(page, 'daycal|' + [m.week, m.day, m.month].join(), c.x, c.y, c.w, c.h, g => {
        g.rotate(turn); const X = -c.w / 2, Y = -c.h / 2, w = c.w, h = c.h, head = small ? 52 : 61, sheet = d => { g.beginPath(); g.roundRect(X, Y + d, w, h - 9, [14, 14, 18, 6]); };
        P().shadow(g, '#1206307a', 7, 5, () => { sheet(9); g.fillStyle = '#c9b184'; g.fill(); }); sheet(5); g.fillStyle = '#e2cfa4'; g.fill(); g.save(); sheet(0); g.clip(); g.fillStyle = '#fff4dc'; g.fillRect(X, Y, w, h); g.fillStyle = '#e8437b'; g.fillRect(X, Y, w, head); P().multiply(g, () => { g.fillStyle = P().weave(g, 'felt', X, Y, 220); g.fillRect(X, Y, w, h); }); g.strokeStyle = '#ffd0de'; g.lineWidth = 3; g.setLineDash([9, 3]); g.beginPath(); g.moveTo(X, Y + head - 1.5); g.lineTo(X + w, Y + head - 1.5); g.stroke(); g.setLineDash([]);
        const G = g.createLinearGradient(X + w - 27, Y + h - 36, X + w, Y + h - 9); G.addColorStop(.48, '#e9d6ab'); G.addColorStop(.5, '#b99d6c'); G.addColorStop(1, '#c9b184'); g.beginPath(); g.roundRect(X + w - 27, Y + h - 36, 27, 27, [14, 0, 6, 0]); g.fillStyle = G; g.fill(); g.restore();
        P().write(g, m.week, 0, Y + head / 2 + 3, F(fit(m.week, small ? 18 : 21, w - 12)), '#fff'); P().write(g, String(m.day), 0, Y + head + (small ? 34 : 42), F(small ? 66 : 84), '#45308f'); P().write(g, m.month, 0, Y + h - (small ? 27 : 32), F(fit(m.month, small ? 17 : 20, w - 40)), '#8a2f55');
        for (const px of [X + .21 * w, X + .79 * w - 9]) { const q = g.createLinearGradient(px, 0, px + 9, 0); q.addColorStop(0, '#d99a2b'); q.addColorStop(.45, '#ffe08a'); q.addColorStop(1, '#c98a1f'); P().shape(g, px, Y - 9, 9, 24, 6); g.fillStyle = q; g.fill(); }
      }, 26, 1);
      pet(at.cat, page);
      if (at.run) { const r = at.run, [n, [a, b]] = m.run, nw = long(n, 29), tw = Math.max(long(a, 14, 800), long(b, 14, 800)), w = nw + tw + 31, h = 44; put(page, 'dayrun|' + [n, a, b].join(), r.x, r.y, w, h, g => { P().shape(g, -w / 2, -h / 2 + 4, w, h, 16); g.fillStyle = '#c98f2b'; g.fill(); P().felt(g, -w / 2, -h / 2, w, h, 16, '#ffd46a', 200); P().write(g, n, -w / 2 + 12, 0, F(29), '#4a3108', { align: 'left' }); [a, b].forEach((l, i) => P().write(g, l, -w / 2 + 19 + nw, (i - .5) * 15, F(14, 800), '#4a3108', { align: 'left' })); }, 8, 1); }
      const soft = day ? css('--soft', '#5b7178') : '#d9cdf7', head = (g, s, y, w) => P().write(g, s, w / 2, y, F(fit(s, 18, w - 24)), ink());
      if (at.prize) { panel('prizecard|' + JSON.stringify(m.prize), at.prize); const [x, y, w, h] = at.prize, p = m.prize, n = p.places.length, cols = n > 1, gap = 8, one = (w - 28 - gap * (n - 1)) / n, bh = cols ? at.small ? 56 : 63 : at.small ? 38 : 44, coin = at.small ? 23 : 29, num = at.small ? 20 : 24;
        put(page, 'prize|' + JSON.stringify(p), x, y, w, h, g => { head(g, p.title, 23, w); p.places.forEach(([name, b], i) => { const a = 14 + i * (one + gap), v = 42, [bg, col] = PLACES[i]; P().shape(g, a, v, one, bh, 15); g.fillStyle = bg; g.fill(); if (cols) P().write(g, name, a + one / 2, v + 14, F(14, 800), col); const tw = long(String(b), num), left = a + (one - coin - 5 - tw) / 2, m1 = cols ? v + bh - coin / 2 - 7 : v + bh / 2; g.drawImage(P().im('button'), left, m1 - coin / 2, coin, coin); P().write(g, String(b), left + coin + 5, m1, F(num), col, { align: 'left' }); }); if (p.rest) P().write(g, p.rest, w / 2, 42 + bh + 18, F(fit(p.rest, 14, w - 20, 700), 700), soft); }); }
      if (at.who) { panel('whocard|' + JSON.stringify(m.who), at.who); const [x, y, w, h] = at.who, { n, list } = m.who, cell = (w - 28 - 8 * (n - 1)) / n;
        put(page, 'who|' + JSON.stringify(m.who), x, y, w, h, g => list.forEach((p, i) => { const a = 14 + (i % n) * (cell + 8) + cell / 2, v = 13 + Math.floor(i / n) * 98, s = Math.min(62, cell), head = P().figure(Art.head(p.cat, p.mood, p.look), Math.min(s, 72), p.mood), z = Math.min(1, 58 / head.h);
          g.save(); g.translate(a, v + 29); g.scale(z, z); if (p.on === false) g.globalAlpha = .55; head.paint(g, 0, 0); g.restore();
          if (p.on) { const cx = a + s / 2 - 7, cy = v + 47; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fillStyle = '#2fa577'; g.fill(); g.strokeStyle = '#fff6e6'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(cx - 5.5, cy); g.lineTo(cx - 2, cy + 3.5); g.lineTo(cx + 4.5, cy - 4); g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
          P().write(g, p.name, a, v + 68, F(fit(p.name, 16, cell + 4)), ink()); P().write(g, p.say, a, v + 85, F(fit(p.say, 13, cell + 4, 700), 700), p.on ? day ? '#1d7a55' : '#8ff0c4' : soft); })); }
      words(page, 'daynote', m.note, at.note.x, at.note.y, 14, { weight: 700, colour: Knit.css('--fg'), halo: glow() });
      // The button that plays: in its place while it can be seen there, else waiting just above the tabs.
      const r = spots.go, hold = S.group(t.ui), was = r.y; go(r.h > 60 ? 27 : 18, hold, 'go');
      const stick = () => { if (hold.destroyed) return; hold.y = S.snap(Math.min(was - el.scrollTop, at.stuck) - was); S.draw(); }; el.onscroll = stick; stick();
    }
    draw(); let mine = heart(m, at);
    // The real buttons go where the drawing has them. The one that plays today's puzzle is sticky: it follows by itself, as it is drawn.
    const place = box => { t.page(box); const held = document.activeElement; if (el.contains(held)) requestAnimationFrame(() => held.isConnected && held.scrollIntoView({ block: 'nearest' })); /* a TV chose it before it had its place */ const b = box.querySelector('.daygo button'), r = spots.go; if (!b) return; Object.assign(box.querySelector('.daygap').style, { height: r.y + 'px' }); Object.assign(b.parentNode.style, { position: 'sticky', height: r.h + 'px', bottom: at.stuck < 1e9 ? H - at.stuck - r.h + 'px' : 'auto' }); Object.assign(b.style, { left: r.x + 'px', top: '0px', width: r.w + 'px', height: r.h + 'px' }); t.hits.get('go')?.takes(b); el.onscroll?.(); };
    return {
      list, hits: t.hits, ink: t.ink, page: place, get cuts() { return [...tight]; },
      // Another choice, or what the server has just told: the same room, everything on it put again.
      change(next) { if (hallBox() !== box) return false; const to = layout(next, W, H, Hall.edges()); if (heart(next, to) !== mine) return false; m = next; for (const n of Object.keys(spots)) delete spots[n]; Object.assign(spots, to.spots); for (const n of Object.keys(at)) if (n !== 'spots') delete at[n]; Object.assign(at, to, { spots }); el.firstElementChild.style.height = at.long + 'px'; draw(); S.draw(); return true; },
    };
  }
  Hall.add(['solopick', 'dayin'], { files, layout, build });
  return { layout };
})();
window.Before = Before;
