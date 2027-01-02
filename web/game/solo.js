// The end of a game played alone, drawn by knit.js on the stage of hall.js: the count of its words, then its results. results.js says what there is to show,
// `layout` where everything goes, in page units. It is made of the same things as the phone's other pages (Porch.kit).
//   m: { kind: 'sum', told, cat, look, letters, size, gold, goals: [3], best, end, bestText, beatText, skip, unit(points), now() }   end: the points at the end of the wool, now: { sum, stars, beaten, text }, what is on view
//      { kind: 'score', cat, look, stars, nums: [[text, picture, true for buttons, which have their own]], news, stand: { title, small, pts, no, rows: [{ name, cat, look, place, score, win, me }] }, picks: [{ title, word, best }], go, copy, left and right: pictures }
//   A row of the standing without a place is someone who has not played yet.
const Solo = (() => {
  const P = () => Knit.paint, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), ink = () => Knit.day() ? '#23465a' : '#fff6e6', out = () => Knit.css('--out') || '#2a1c4d';
  const COIN = '<svg viewBox="0 0 192 192"><image href="button.webp" width="192" height="192"/></svg>';
  const TONE = { 4: '#4fc78f', 5: '#43b4ea', 6: '#a17cf2' }, RAIN = ['#ff6f8e', '#ffae42', '#ffe066', '#4fc78f', '#43b4ea', '#a17cf2'], SKINS = ['', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold'];
  const files = m => [...new Set(['felt', 'stitch', ...P().sceneryFiles(lightOf(stageOf(m))), ...(m.kind === 'sum' ? ['ball-pink', ...[3, 4, 5, 6, 7].map(n => Art.cord(n)[0])] : ['rim', 'foot', 'tag', 'spool', SKINS[m.look?.[3] || 0], ...(m.look?.[3] === 4 ? ['rim-gold', 'foot-gold'] : [])]),
    ...Knit.sheetsIn([Art.cat(m.cat, 'happy', 0, m.look), ...(m.kind === 'sum' ? [Art.tray(m.size), Art.tile(0, 0, 0), Art.glyph('A', 0, 0)] : [...m.nums.filter(n => !n[2]).map(n => n[1]), COIN, m.left, m.right, ...(m.stand?.rows || []).map(r => Art.head(r.cat, 'happy', r.look))])].join(''))])].filter(Boolean);
  const stageOf = m => m.kind === 'sum' && !m.told ? 'night' : 'party';

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down]) {
    const tabs = document.querySelector('#tabs'), bar = m.kind === 'score' && tabs && !tabs.hidden ? tabs.getBoundingClientRect() : null, foot = bar?.height ? Math.min(H, bar.top) : H - down, top = up + 52, room = foot - top, mid = W / 2, wide = W > H * 1.05, at = { W, H, wide, spots: {} };
    const spot = (n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; }, k = at.k = wide ? clamp(Math.min(W / 1280, room / 600), .55, 1.5) : clamp(Math.min(W / 411, room / 690), .62, 1.7), f = at.f = Math.max(k, .84), press = n => Math.max(40, n * k), tall = Porch.tall(m);
    if (m.kind === 'sum') {
      const w = wide ? Math.min(540 * k, W * .46) : Math.min(W - 28 * k, 560 * k), b = wide ? Math.min(W * .42, room - 24 * k) : 0, all = b + 50 * k + w, x = wide ? mid - all / 2 + b + 50 * k : mid - w / 2, c = x + w / 2, cat = (wide ? 150 : 88) * k, head = cat * tall, size = (wide ? 104 : 70) * k, sh = press(46), word = (wide ? 90 : 66) * k;
      const sum = head + 28 * k + 76 * k + word + (wide ? 26 * k + sh : 0); let y = wide ? top + Math.max(0, room - sum) / 2 : top;
      at.cat = { x: c - .27 * w, y: y + head, w: cat }; at.sum = { x: c + .17 * w, y: y + head - .62 * size - 24 * k, size, unit: (wide ? 26 : 19) * k, dy: .66 * size }; y += head + 28 * k; at.skein = { x: x + 20 * k, y: y + 10 * k, w: w - 40 * k, h: 20 * k, star: 36 * k, flag: 14.5 * f }; y += 76 * k; at.word = { x: c, y: y + word / 2, w, h: word }; y += word;
      if (wide) { at.board = { x: mid - all / 2, y: top + (room - b) / 2, w: b }; spot('skip', c - 85 * k, y + 26 * k, 170 * k, sh); } else { const sy = foot - 12 * k - sh, free = sy - 12 * k - y, bw = Math.min(w, free); at.board = { x: mid - bw / 2, y: y + (free - bw) / 2, w: bw }; spot('skip', mid - 75 * k, sy, 150 * k, sh); } return at;
    }
    const n = m.picks.length, w = wide ? Math.min(540 * k, W * .46) : Math.min(W - 24 * k, 500 * k), hw = wide ? 440 * k : w, all = hw + 40 * k + w, x = wide ? mid - all / 2 + hw + 40 * k : mid - w / 2, hx = wide ? mid - all / 2 + hw / 2 : mid, go = Math.max(46, 62 * k), copy = m.copy ? press(42) + 9 * k : 0, side = n > 1 && (!!m.stand || !wide && room < 560 * f), one = side ? 62 * f : 74 * f, ph = n ? 20 * k + (side ? one : n * one) : 0, g = 12 * k;
    const R = Math.max(wide ? 44 * k : 41 * k, 34 * f), news = m.news && (wide || !m.stand) ? 38 * f : 0, rest = go + copy + (n ? ph + g + 5 * k : 0) + (news ? news + g : 0) + 12 * k, least = wide ? 0 : 205 * k, standOf = r => r ? 42 * f + r * (R + 5 * k) + 8 * k + g + 5 * k : 0; let rows = m.stand ? [...m.stand.rows] : [];
    while (rows.length && room - rest - least < standOf(rows.length)) { const i = rows.findLastIndex(r => !r.me); rows.splice(i < 0 ? 0 : i, 1); } at.rows = rows;
    let y = wide ? top + Math.max(0, room - rest - standOf(rows.length)) / 2 : foot - rest - standOf(rows.length); const hero = wide ? [top, foot - 24 * k] : [top, y - 8 * k];
    if (news) { at.news = { x: x + w / 2, y: y + news / 2, size: fit(m.news, 16.5 * f, w - 30 * k, 800), lines: [m.news] }; y += news + g; }
    if (rows.length) { const h = standOf(rows.length) - g - 5 * k; at.stand = { x, y, w, h, R, head: 42 * f }; y += h + g + 5 * k; }
    if (n) { at.picks = [x, y, w, ph]; m.picks.forEach((_, i) => { const a = side ? (w - 20 * k) / 2 : w - 20 * k; spot('pick' + i, x + 10 * k + (side ? i * a : 0), y + 10 * k + (side ? 0 : i * one), a, one); }); y += ph + g + 5 * k; }
    const ends = press(62); if (m.left) spot('left', x, y, ends, go); spot('right', x + w - ends, y, ends, go); const gx = m.left ? ends + 10 * k : 0; spot('go', x + gx, y, w - gx - ends - 10 * k, go); if (copy) spot('copy', x, y + go + 9 * k, w, copy - 9 * k);
    // The companion on its spool under the stars takes what is left.
    const high = hero[1] - hero[0], ss = clamp(high * .24, 40 * k, 96 * k), sh = clamp(high * .3, 66 * f, (wide ? 130 : 112) * k), cat = Math.min(.62 * hw, (wide ? 250 : 190) * k, (high - sh - .84 * ss) / (tall - .05)), used = sh + .84 * ss + cat * (tall - .05), base = hero[1] - Math.max(0, high - used) * .45, sw = Math.min(.66 * hw, sh * 2.35);
    at.spool = { x: hx, y: base, w: sw, h: sh }; at.cat = { x: hx, y: base - sh + .09 * cat, w: cat }; const sy = at.cat.y - cat * tall - .3 * ss; at.stars = [-1, 0, 1].map(d => ({ x: hx + d * 1.06 * ss, y: sy + (d ? .3 * ss : 0), size: d ? .76 * ss : ss, turn: d * .17 })); return at;
  }

  /* ---------- What is painted ---------- */
  // A knitted star, or the stitched place of one that is missing, `size` wide, around its middle.
  let shape1 = null; const STAR = () => shape1 ||= new Path2D('M0-10.200C1.400-10.200 2.700-5.400 3.900-4.500S10.300-3.900 10.700-2.600 6.800 1.300 6.300 2.700 7.700 8.600 6.600 9.400 1.500 6.700 0 6.700-5.500 10.200-6.600 9.400-5.800 4.100-6.300 2.700-11.100-1.300-10.700-2.600-5.100-3.600-3.900-4.500-1.400-10.200 0-10.200z');
  function star(g, size, on) {
    const s = STAR(), line = (c, w, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.stroke(s); }; g.save(); g.scale(size / 25, size / 25); g.lineJoin = g.lineCap = 'round';
    if (!on) { const [a, b, c] = Knit.day() ? ['#d5c8e6', '#efe8f8', '#a08bd0'] : ['#3d2f78', '#5a4a9e', '#ffe08a']; g.fillStyle = b; line(a, 2.6); g.fill(s); line(c, 1.15, [2.1, 1.5]); return g.restore(); }
    g.save(); g.translate(0, 1.5); g.fillStyle = '#a5620c'; line('#a5620c', 2.4); g.fill(s); g.restore(); const G = g.createRadialGradient(-2, -4, 0, -2, -4, 16); G.addColorStop(0, '#ffe98f'); G.addColorStop(.55, '#ffc93f'); G.addColorStop(1, '#e99a1c'); line('#f2ab2b', 2.2); g.fillStyle = G; g.fill(s);
    g.save(); g.clip(s); g.strokeStyle = '#a9640440'; g.lineWidth = .5; for (let y = -11; y < 11; y += 2.2) { g.beginPath(); for (let x = -13; x < 12; x += 2.6) { g.moveTo(x, y); g.lineTo(x + 1.3, y + 1.2); g.lineTo(x + 2.6, y); } g.stroke(); } g.restore(); g.scale(.84, .84); line('#fff6d8', .95, [1.9, 1.3]); g.restore();
  }
  // A word in tiles of felt, `size` its letters, around its middle. plain: a word nobody found, in white.
  const tileWide = (n, size) => n * 1.35 * size;
  function tiles(g, text, size, plain) {
    const l = [...text], n = l.length, w = size * 1.25, h = size * 1.3; l.forEach((t, i) => { const x = (i - (n - 1) / 2) * size * 1.35, c = plain ? null : n >= 7 ? RAIN[i % 6] : TONE[n]; P().shape(g, x - w / 2, -h / 2 + .13 * size, w, h, size * .3); g.fillStyle = plain ? '#b9a9dd' : c ? `color-mix(in oklab, ${c} 65%, #2a1c4d)` : '#e39a1d'; g.fill();
      P().shape(g, x - w / 2, -h / 2, w, h, size * .3); g.fillStyle = plain ? '#fffdf8' : c ? `color-mix(in oklab, ${c} 76%, #fff)` : '#ffe9a8'; g.fill(); P().write(g, t, x, -.02 * size, F(size), '#2a1c4d'); });
  }
  const wordPiece = (S, text, size, plain) => { const all = tileWide([...text].length, size); return S.piece(`word|alone|${text}|${size.toFixed(1)}|${!!plain}`, [-all / 2 - 4, -size * .65 - 4, all + 8, size * 1.3 + 14], g => tiles(g, text, size, plain)); };
  // Words with a dark line around them, which are read over anything.
  const loud = (S, text, size, color) => { const w = long(text, size) + .6 * size, h = 1.7 * size; return S.piece(`said|loud|${text}|${size.toFixed(1)}|${color}`, [-w / 2, -h / 2, w, h], g => { g.font = F(size); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const b = g.measureText('Hx'), y = (b.fontBoundingBoxAscent - b.fontBoundingBoxDescent) / 2; g.strokeStyle = out(); g.lineWidth = .24 * size; g.strokeText(text, 0, y); g.fillStyle = color; g.fillText(text, 0, y); }); };
  const popIn = (S, o, big = 1.2, ms = 320) => { if (!Fx.still.matches) S.frames(o, [{ transform: 'scale(.5)' }, { transform: `scale(${big})`, offset: .6 }, { transform: 'none' }], { duration: ms, easing: 'ease-out' }); };

  function build(S, m, at) {
    const { W, H } = S, { k, f, spots } = at, K = Porch.kit(S, m, at, P().behind(stageOf(m), W, H)), { crowd, desk, ui, id, day } = K, air = S.group(S.root.box);
    const base = { hits: K.hits, page: K.page, ink: { burst: S.burst, confetti: S.confetti, cannon: S.cannon, rocket: (x, y, a, b, r, c, d, wait = 0) => S.rocket(x, y, a, b, r, c, d, wait, K.low), toss() {}, roll() {}, float() {}, emote() {}, clear() {} } };
    const feelOf = cat => (mood, ms, hop = true) => { cat.feel(mood, ms); if (hop) mood === 'shock' ? cat.jolt() : mood === 'sad' ? cat.sink() : cat.hop(at.cat.w * .13); };
    const starOf = on => size => S.piece(id('star', on, size), [-size / 2 - 3, -size / 2 - 3, size + 6, size + 10], g => star(g, size, on)), lit = starOf(true), dim = starOf(false);

    if (m.kind === 'sum') {
      const now = m.now(), cat = K.pet(crowd, at.cat), b = at.board, board = S.board(desk, b.x, b.y, b.w, { n: m.size, letters: m.letters, gold: m.gold }), q = at.sum, sum = S.group(ui, q.x, q.y), line = [out(), .16 * q.size], num = S.type(sum, 0, 0, F(q.size), '#ffdf5e', { align: 'center', line }), unit = S.type(ui, q.x, q.y + q.dy, F(q.unit), '#fff', { align: 'center', line: [out(), .24 * q.unit] }); num.ready('0123456789'); unit.ready(m.unit(1) + m.unit(2));
      // The wool that the points wind up, along three stars and the best score so far.
      const s = at.skein, r = s.h / 2, bar = S.group(ui, s.x, s.y), part = v => Math.min(1, v / m.end) * s.w; S.pic(bar, S.piece(id('skein', s.w), [-4, -r - 4, s.w + 8, s.h + 8], g => { P().shape(g, 0, -r, s.w, s.h, r); g.fillStyle = '#2b1230aa'; g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 3; g.stroke(); }));
      const wool = S.group(bar), mask = new PIXI.Graphics().rect(0, -r, s.w, s.h).fill(0xffffff); bar.addChild(mask); wool.mask = mask; S.pic(wool, S.piece(id('wound', s.w), [0, -r, s.w, s.h], g => { P().shape(g, 0, -r, s.w, s.h, r); g.save(); g.clip(); g.fillStyle = '#f08fbb'; g.fillRect(0, -r, s.w, s.h); g.strokeStyle = '#c9578f'; g.lineWidth = 2 * k; for (let x = -s.h; x < s.w; x += 6 * k) { g.beginPath(); g.moveTo(x, r); g.lineTo(x + .6 * s.h, -r); g.stroke(); } g.fillStyle = '#ffffff40'; g.fillRect(0, -r, s.w, .28 * s.h); g.restore(); }));
      const stars = m.goals.map(v => S.group(bar, part(v), 0)), marks = stars.map((o, i) => S.pic(o, (i < now.stars ? lit : dim)(s.star))); lit(s.star); const ball = S.figure(bar, 'skeinball', '<svg viewBox="0 0 100 100"><image href="ball-pink.webp" width="100" height="100"/></svg>', 32 * k); let held = part(now.sum), go = null; const put = v => { held = v; mask.scale.x = Math.max(.0001, v / s.w); ball.x = v; ball.rotation = v / (16 * k); }; put(held);
      const flagOf = (text, beat) => { const z = s.flag, w = long(text, z, 800) + 1.4 * z, x = clamp(part(m.best), w / 2 - 14 * k, s.w - w / 2 + 14 * k), o = S.group(bar, x, .5 * s.star + 1.05 * z); S.pic(o, S.piece(id('flag', text, z), [-w / 2, -.85 * z, w, 1.7 * z], g => { P().shape(g, -w / 2, -.85 * z, w, 1.7 * z, .6 * z); g.fillStyle = beat ? '#ffd75e' : '#24515c'; g.fill(); P().write(g, text, 0, 0, F(z, 800), beat ? '#3b2c3f' : '#fff'); })); return o; }; let flag = m.best ? flagOf(now.beaten ? m.beatText : m.bestText, now.beaten) : null;
      const said = S.group(ui, at.word.x, at.word.y), clean = () => said.removeChildren().forEach(o => o.destroy({ children: true })), say = (text, size = 25 * k, color = '#ffdf5e') => { clean(); const o = S.group(said); S.pic(o, loud(S, text, fit(text, size, at.word.w - size), color)); popIn(S, o); S.draw(); };
      K.button('skip', m.skip, 'line', 18 * f); num.set(now.sum); unit.set(m.unit(now.sum)); if (now.text && !m.told) say(now.text);
      return { ...base, cat, board, feel: feelOf(cat), say: t => { board.trace([]); say(t); },
        // A word is counted. Gives back where its last letter is.
        word(text, path, points, total, last) {
          clean(); const n = [...text].length, plus = '+' + points, size = Math.min((at.wide ? 38 : 27) * k, (at.word.w - 70 * k) / (n * 1.35)), ps = 1.15 * (at.wide ? 38 : 27) * k, pw = long(plus, ps) + .4 * ps, tw = tileWide(n, size), all = tw + 10 * k + pw, o = S.group(said), a = S.group(o, -all / 2 + tw / 2, 0); S.pic(a, wordPiece(S, text, size)); S.pic(o, loud(S, plus, ps, '#ffdf5e'), all / 2 - pw / 2, 0); popIn(S, o, last ? 1.25 : 1.08, last ? 420 : 200);
          board.trace(path); num.set(total); unit.set(m.unit(total)); if (!Fx.still.matches) S.frames(sum, [{ transform: `scale(${last ? 1.7 : 1.3})` }, { transform: 'none' }], { duration: last ? 500 : 240 }); go?.stop(); const from = held, to = part(total); if (Fx.still.matches) put(to); else go = S.run(260, v => put(from + (to - from) * v), { ease: 'out' }); S.draw(); return path.length ? board.middle(path.at(-1)) : null; },
        star(i) { marks[i].destroy(); marks[i] = S.pic(stars[i], lit(s.star)); if (!Fx.still.matches) S.frames(stars[i], [{ transform: 'scale(2.6) rotate(-40deg)' }, { transform: 'none' }], { duration: 480 }); S.draw(); return [s.x + stars[i].x, s.y]; },
        beat() { flag?.destroy({ children: true }); flag = flagOf(m.beatText, true); if (!Fx.still.matches) S.frames(flag, [{ transform: 'scale(2)' }, { transform: 'none' }], { duration: 420 }); S.draw(); },
        shake() { if (!Fx.still.matches) S.frames(ui, [0, -6, 6, -4, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 320 }); }, slam() { board.trace([]); say(m.now().text, (at.wide ? 62 : 42) * k, '#fff'); } };
    }

    if (at.news) K.strip('news', at.news);
    const z = at.spool, em = Math.min(z.w / 9.5, .125 * z.h), tag = [1.45 * em, z.w * .8, z.h - .4 * em - 1.45 * em - 1.25 * em]; S.spool(crowd, z.x, z.y, em, { c: Art.at(m.cat).scarf, skin: m.look?.[3] || 0, digits: '', plan: { w: z.w, low: z.h - .4 * em, range: 0, tag, sum: [0, em], name: [0, em], count: [0, em], riders: [] } }).set(1);
    const nums = m.nums, cell = tag[1] * .94 / nums.length, ns = Math.min(...nums.map(x => fit(x[0], .52 * tag[2], cell * .86))); // all of one size
    S.pic(crowd, S.piece(id('nums', JSON.stringify(nums.map(x => x[0])), tag[1]), [-tag[1] / 2, 0, tag[1], tag[2]], g => nums.forEach(([t, icon, coin], i) => { const x = (i - (nums.length - 1) / 2) * cell; if (i) { g.strokeStyle = '#5b4a8f80'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x - cell / 2, .18 * tag[2]); g.lineTo(x - cell / 2, .86 * tag[2]); g.stroke(); }
      P().write(g, t, x, .37 * tag[2], F(ns), coin ? '#a05a08' : '#33246b'); K.figure(g, coin ? COIN : icon, .3 * tag[2], x, .75 * tag[2]); })), z.x, z.y - (z.h - .4 * em) + tag[0]);
    const cat = K.pet(crowd, at.cat), stars = at.stars.map((s, i) => { const o = S.group(crowd, s.x, s.y), on = i < m.stars, t = S.pic(o, (on ? lit : dim)(s.size)); t.rotation = s.turn; return { o, on }; });
    if (at.stand) {
      const { x, y, w, h, R, head } = at.stand, s = m.stand, gold = day ? '#8a5a08' : '#ffd97a', soft = day ? '#5d6b73' : '#d9cdf7'; K.card([x, y, w, h], 24 * k);
      S.pic(desk, S.piece(id('panel', 'stand', JSON.stringify(at.rows), w, h), [0, 0, w, h], g => { const ts = 18 * f, ss = fit(s.small, 14 * f, w - 44 * k - long(s.title, ts), 800); P().write(g, s.title, 16 * k, head / 2 + 2, F(ts), ink(), { align: 'left' }); P().write(g, s.small, w - 16 * k, head / 2 + 2, F(ss, 800), gold, { align: 'right' });
        at.rows.forEach((r, i) => { const a = 11 * k, b = w - 22 * k, top = head + i * (R + 5 * k), c = top + R / 2, color = r.me ? '#3c2a78' : ink(), name = 17 * f, left = a + 26 * k + R; P().shape(g, a, top, b, R, 13 * k); if (r.place) { g.fillStyle = r.me ? (day ? '#ffe08a' : '#fff4dc') : '#8f7be02e'; g.fill(); } else { g.strokeStyle = '#8f7be055'; g.lineWidth = 2; g.stroke(); }
          if (r.place) P().write(g, String(r.place), a + 15 * k, c, F(name), color); g.save(); if (!r.place) g.globalAlpha = .55; const mood = r.place === 1 ? 'love' : r.place ? 'happy' : 'idle'; K.figure(g, Art.head(r.cat, mood, r.look), .92 * R, a + 26 * k + R / 2, c, mood); g.restore(); let right = w - 20 * k;
          if (r.place) { const win = '+' + r.win, ws = 16 * f; P().write(g, win, right, c, F(ws), color, { align: 'right' }); right -= Math.max(long(win, ws), long('+300', ws)) + 5 * k; K.figure(g, COIN, 20 * f, right - 10 * f, c); right -= 28 * f; P().write(g, s.pts, right, c + 2 * f, F(13 * f, 800), color, { align: 'right' }); right -= long(s.pts, 13 * f, 800) + 4 * k; P().write(g, String(r.score), right, c, F(19 * f), color, { align: 'right' }); right -= long(String(r.score), 19 * f) + 8 * k; } else { const t = fit(s.no, 14 * f, .46 * b, 700); P().write(g, s.no, right, c, F(t, 700), soft, { align: 'right' }); right -= long(s.no, t, 700) + 8 * k; }
          P().write(g, K.cut(r.name, name, right - left - 6 * k), left + 6 * k, c, F(name), color, { align: 'left' }); }); }), x, y);
    }
    if (at.picks) { K.card(at.picks, 24 * k); m.picks.forEach((p, i) => { const r = spots['pick' + i], o = S.group(ui, r.x + r.w / 2, r.y + r.h / 2), ts = fit(p.title, 14 * f, r.w - 10 * k, 800), size = Math.min(24 * f, (r.w - 14 * k) / ([...p.word].length * 1.35)), t = S.pic(o, S.piece(id('panel', 'picktitle', p.title, ts), [-r.w / 2, -ts, r.w, 2 * ts], g => P().write(g, p.title, 0, 0, F(ts, 800), day ? '#5d6b73' : '#d9cdf7')), 0, -r.h / 2 + 11 * f); S.pic(o, wordPiece(S, p.word, size, !p.best), 0, r.h / 2 - (r.h - 22 * f) / 2 - 1); K.hit('pick' + i, o, 3 * k); }); }
    const tool = (name, icon) => { const r = spots[name]; if (r) K.slab(name, icon.length, { pill: day ? 'pill-mint' : 'pill-lilac' }, g => K.figure(g, icon, Math.min(30 * f, .55 * r.h), 0, 0)); };
    K.button('go', m.go, 'hot', 25 * k); tool('left', m.left || ''); tool('right', m.right); if (m.copy) K.button('copy', m.copy, 'line', 17 * f);
    return { ...base, cat, feel: feelOf(cat), begin() { if (!Fx.still.matches) stars.forEach(({ o, on }, i) => { if (on) S.frames(o, [{ transform: 'scale(.2) rotate(-90deg)', opacity: 0 }, { transform: 'scale(1.35)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: 250 + i * 220 }); }); } };
  }
  Hall.add(['sum', 'score'], { files, layout, build });
  return { layout };
})();
window.Solo = Solo;
