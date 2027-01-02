// A phone's pages after a round and after a party, drawn by knit.js on the stage of hall.js with the pieces of Porch.kit. phone.js (`afterOf`) says what there is
// to show, `layout` says where everything goes, in page units: everything fits the screen.
//   m: { kind: 'after', night, title, say, flag: { name, color }, cat, look, wins, lost, mood, c, nums: as in Porch.kit's reel, medal: a place, left, more, right: { icon, name }, together, go, rx: { title, all } }
//      c: the thread of the spool   lost: the crown leaves   more: a second button on the left   together: { title, lives, goal, have, parts: [{ pid, c, cat, look, p, name, pts, words }] }
const Endings = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), SKINS = ['', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold'];
  const stageOf = m => m.night ? 'night' : 'party';
  const files = m => [...new Set(['felt', 'stitch', 'rim', 'foot', 'tag', 'spool', SKINS[m.look?.[3] || 0], ...(m.look?.[3] === 4 ? ['rim-gold', 'foot-gold'] : []), m.medal ? 'rosette' : '', ...(m.win ? ['spool-gold', 'rim-gold', 'foot-gold'] : []), ...P().sceneryFiles(lightOf(stageOf(m))), ...(m.rx ? Porch.rxFiles(m.rx.all, m.cat, m.look) : []),
    ...Knit.sheetsIn([Art.cat(m.cat, 'happy', m.wins || 0, m.look), Porch.COIN, ...(m.nums || []).filter(n => !n[2]).map(n => n[1]), ...[m.left, m.more, m.right].map(x => x?.icon || ''), ...(m.together ? [Art.ball(), ...m.together.parts.map(p => Art.head(p.cat, 'happy', p.look))] : [])].join(''))])].filter(Boolean);

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down]) {
    const wide = W > H * 1.05, top = up + 54, mid = W / 2, at = { W, H, wide, spots: {} }, spot = (n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; }, tall = Porch.tall(m), t = m.together, rows = t ? Math.ceil(t.parts.length / 4) : 0;
    const k = at.k = wide ? clamp(Math.min(W / 1180, (H - down - top) / (t ? 620 : 520)), .5, 1.5) : clamp(Math.min(W / 411, (H - top) / (t ? 790 : 700)), .6, 1.7), f = at.f = Math.max(k, .84), w = wide ? Math.min(W * .48, 540 * k) : Math.min(W - 28 * k, 460 * k), hw = wide ? 420 * k : w, all = hw + 40 * k + w, hx = wide ? mid - all / 2 + hw / 2 : mid, x = wide ? mid + all / 2 - w : mid - w / 2, cx = x + w / 2; at.small = 13.5 * f;
    const title = m.win ? Porch.two(m.title, 52 * k, w - 24 * k) : Porch.two(m.title, 29 * k, w - 62 * k), head = title.lines.length * 1.1 * title.size + 30 * k, say = m.say ? Porch.two(m.say, 15.5 * f, w - 30 * k, 800) : null, sh = say ? say.lines.length * 20 * f + 10 * k : 0, flag = m.flag ? 50 * k : 0, go = m.go ? Math.max(46, 62 * k) : 0, tray = m.rx ? Porch.trayHigh(k) : 0, line = 38 * f, card = t ? 96 * k + rows * line + 8 * k : 0;
    const sign = y => { at.title = { x: cx, y: y + head / 2, hang: wide ? y + head : 30 * k, ...title }; y += head; if (say) { at.say = { x: cx, y: y + sh / 2, ...say }; y += sh; } if (flag) { const fw = Math.min(w, long(m.flag.name, 21 * f) + 48 * k); spot('flag', cx - fw / 2, y + 6 * k, fw, 38 * k); y += flag; } return y; };
    const both = y => { const z = 25 * k, one = (w - 24 * k) / Math.min(4, t.parts.length); at.card = [x, y, w, card]; at.head = { x: x + 16 * k, y: y + 24 * k, size: fit(t.title, 17 * f, w - 5 * z - 130 * k) }; at.shared = { balls: { x: x + w - 146 * k, y: y + 24 * k, size: z }, tally: { x: x + w - 56 * k, y: y + 24 * k, size: 17 * k, w: 88 * k }, scarf: { x: x + 20 * k, y: y + 66 * k, w: 30 * k, h: w - 40 * k, flat: true, fringe: true } }; at.names = t.parts.map((p, i) => ({ ...p, x: x + 12 * k + one * (i % 4 + .5), y: y + 92 * k + line * (Math.floor(i / 4) + .5), w: one - 6 * k })); };
    let hero;
    if (wide) {
      const sum = head + sh + flag + (card ? card + 14 * k : 0) + (go ? go + 14 * k : 0) + (tray ? tray + 8 * k : 0) + 10 * k; let y = sign(top + Math.max(0, H - down - 12 * k - top - sum) / 2) + 10 * k; if (card) { both(y); y += card + 14 * k; } if (go) { spot('go', x, y, w, go); y += go + 14 * k; } if (tray) { Porch.trayAt(at, spot, m, cx, y, tray, w); at.tray[3] = tray; } hero = [top, H - down - 16 * k];
    } else {
      const low = H - (tray ? tray + down : down), gy = low - 14 * k - go, cy = gy - (card ? card + 14 * k : 0); const y = sign(top); if (tray) Porch.trayAt(at, spot, m, mid, low, tray + down, Math.min(W, 520 * k)); if (go) spot('go', x, gy, w, go); if (card) both(cy); hero = [y + 4 * k, cy - 10 * k];
    }
    // The companion on its spool, between its two or three small buttons.
    const high = hero[1] - hero[0], a = Math.max(50, 58 * k), sw0 = clamp(high * .28, 54 * f, 116 * k), cat = Math.max(30, Math.min(.57 * hw, 270 * k, (high - sw0) / (tall - .05))), free = Math.max(0, high - sw0 - cat * (tall - .05)), base = hero[1] - free * .4; at.spool = { x: hx, y: base, w: Math.min(.6 * hw, sw0 * 2.35), h: sw0 }; at.cat = { x: hx, y: base - sw0 + .09 * cat, w: cat };
    const each = a + 2.3 * at.small, n = m.more ? 2 : 1, medal = m.medal ? .31 * at.spool.w : 0, mid1 = clamp(at.cat.y - cat * .5, hero[0] + n * each / 2, Math.max(hero[0] + n * each / 2, base - sw0 - .62 * medal - n * each / 2)), put = (s, px, i, n) => spot(s, px, mid1 + (i - n / 2) * each, a, a), edge = wide ? hw / 2 : w / 2; if (m.left) put('left', hx - edge, 0, n); if (m.more) put('more', hx - edge, 1, 2); if (m.right) put('right', hx + edge - a, 0, 1);
    if (medal) at.medal = { x: hx - .5 * at.spool.w, y: base - sw0 + .02 * medal, d: medal }; return at;
  }

  /* ---------- What is painted ---------- */
  function build(S, m, at) {
    const K = Porch.kit(S, m, at, P().behind(stageOf(m), S.W, S.H)), { k, f } = at, { crowd, desk, ui, day, id } = K, ink = day ? '#23465a' : '#fff6e6';
    if (m.win) { // the lamp of the TV's podium, and its letters of wool
      const { W, H } = S, x = at.spool.x, low = at.spool.y; S.pic(K.low, S.piece(id('lamp', W, H, x, low), [0, 0, W, H], g => {
        g.fillStyle = day ? '#8a4a5a38' : '#0c083052'; g.fillRect(0, 0, W, H); const pool = (y, r, sy, stops) => { g.save(); g.translate(x, y); g.scale(1, sy); const G = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [t, c] of stops) G.addColorStop(t, c); g.fillStyle = G; g.fillRect(-2 * W, -2 * H / sy, 4 * W, 4 * H / sy); g.restore(); };
        pool(at.cat.y - .5 * at.cat.w, .62 * W, 1.1, [[0, '#ffe9b0d0'], [.5, '#ffd08a70'], [1, '#ffb45c00']]); const G = g.createLinearGradient(0, 0, 0, low); G.addColorStop(0, '#fff0bcc0'); G.addColorStop(1, '#ffd88a30'); g.fillStyle = G; g.globalAlpha = 1 / 7; for (let i = 0; i < 7; i++) { const r = W * (.2 + .045 * i); g.beginPath(); g.moveTo(x - 10, -20); g.lineTo(x + 10, -20); g.lineTo(x + r, low); g.lineTo(x - r, low); g.closePath(); g.fill(); } g.globalAlpha = 1; }), 0, 0);
      const t = at.title, font = F(1).replace(/^.*?px /, ''); let i = 0; S.spell(t.lines.flatMap((l, n) => { let px = t.x - long(l, t.size) / 2; return [...l].flatMap(c => { const a = long(c, t.size), cx = px + a / 2; px += a; if (c === ' ') return []; const q = { text: c, f: t.size, ink: ['#ee4f86', '#e58a00', '#12998a', '#3f7fe6', '#8f55e0'][i % 5] }, o = S.group(ui, cx, t.y + (n - (t.lines.length - 1) / 2) * 1.1 * t.size); S.pic(o, S.wool(q, i, font)); o.rotation = (i++ % 2 ? 3 : -2) * Math.PI / 180; o.home = [o.y, o.rotation]; return [o]; }); }));
    } else K.sign(at.title); if (at.say) K.strip('say', at.say); if (m.flag) K.flag(m.flag, at.spots.flag.w - 36 * k); K.reel(at.spool, m.nums, m.c, m.win); const cat = K.pet(crowd, at.cat); let shared = null;
    if (at.medal) S.pic(crowd, S.medal(m.medal, at.medal.d), at.medal.x, at.medal.y); for (const n of ['left', 'more', 'right']) if (m[n]) K.aside(n, m[n]);
    if (m.together) {
      const t = m.together, [x, y, w, h] = at.card, gold = day ? '#a85205' : '#ffd45c'; K.card(at.card, 24 * k); shared = Troupe.shared(S, desk, at.shared, t, k); shared.set(t); S.pic(desk, S.piece(id('panel', 'both', t.title, JSON.stringify(t.parts), w), [0, 0, w, h], g => { P().write(g, t.title, at.head.x - x, at.head.y - y, F(at.head.size), ink, { align: 'left' });
        for (const p of at.names) { const px = p.x - x, py = p.y - y, ns = 14 * f, all = `${p.pts}, ${p.words}`; P().write(g, K.cut(p.name, ns, p.w), px, py - 8.5 * f, F(ns), ink); P().write(g, long(all, 12.5 * f, 800) <= p.w ? all : p.pts, px, py + 9 * f, F(12.5 * f, 800), gold); } }), x, y);
    }
    if (m.go) K.button('go', m.go, 'hot', 25 * k); if (m.rx) K.tray();
    return { cat, hits: K.hits, page: K.page, ink: m.win ? { ...K.ink, confetti: n => S.confetti(n, K.low) } : K.ink, shared, feel(mood, ms, hop = true) { cat.feel(mood, ms); if (hop) mood === 'angry' || mood === 'shock' ? cat.jolt() : mood === 'sad' ? cat.sink() : cat.hop(at.cat.w * .13); },
      // A new crown comes down on the winner's head; one that is lost flies away, then done().
      crown() { const o = cat.worn; if (!o || Fx.still.matches) return; const y = o.y; o.alpha = 0; S.run(900, v => { o.alpha = Math.min(1, v * 3); o.y = y - (1 - v) * 1.2 * at.cat.w; }, { ease: 'bounce', wait: 700 }); },
      uncrown(done) { const o = cat.worn; if (!o || Fx.still.matches) return done(); const { x, y } = o; S.run(1200, v => { o.x = x + v * at.cat.w; o.y = y - v * v * 2 * at.cat.w; o.rotation = v * 3; o.alpha = 1 - v; }, { ease: 'line', wait: 1600, done }); },
    };
  }
  Hall.add(['after'], { files, layout, build });
  return { layout };
})();
window.Endings = Endings;
