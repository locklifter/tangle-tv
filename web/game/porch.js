// A phone's pages before a round, drawn by knit.js on the stage of hall.js: the front page (a computer's too), the page to join a party, the one that looks for
// a party, and a phone's own lobby. home.js, phone.js and party.js say what there is to show; `layout` says where everything goes, in page units.
//   m: { kind: 'door', wide, cat, look, lead, open: [party], banner, join, host, modes: [{ icon, day, name, say }], install, letters, words }
//      { kind: 'join', title, code, open, openTitle, codeSay, cat, look, near: [before, after], picks: [cats], name, alert, go }
//      { kind: 'seek', title, code, say, mood, cat, look, go, line }   go: the big button, line: the quiet one
//      { kind: 'seat', title, say, cat, look, wins, left and right: { icon, name }, team: { name, color, text }, go, rx: { title, all: [reaction] } }
//      party: { heads: [cats], name, say, go, full }
//   What can be pressed or written in is a real element of the page that carries data-at, the name of its place.
const Porch = (() => {
  const P = () => Knit.paint, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TILES = ['#d9604c', '#b97d10', '#2f8a70', '#6f64c4'], PADS = ['pad-coral', 'pad-green', 'pad-violet'], dark = (c, n = 24) => `color-mix(in oklab, ${c}, #000 ${n}%)`;
  const F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), ink = () => Knit.day() ? '#23465a' : '#fff6e6', wrap = (t, s, room, w) => P().lines(t, F(s, w), room);
  const COIN = '<svg viewBox="0 0 192 192"><image href="button.webp" width="192" height="192"/></svg>';
  const BALL = () => `<svg viewBox="-9 -8.5 117 117">${Art.ball()}</svg>`, SKINS = ['', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold'];
  // The words on two lines at most, as big as they can be.
  const two = (t, size, room, w) => { for (let s = size; ; s *= .94) { const l = wrap(t, s, room, w); if (s < 9 || l.length < 3 && Math.max(...l.map(x => long(x, s, w))) <= room) return { size: s, lines: l }; } };
  const tall = m => m.wins || m.look?.[0] ? 1.42 : 1.14; // a companion with its hat, for one that is 1 wide

  /* ---------- Small pictures ---------- */
  // A reaction on its button: the face for those that come with the game, the whole companion for the others, with what goes with it: [cell of rx.webp, width, left, top, behind].
  const PROPS = { nap: [0, .44, .62, -.04], hmm: [1, .56, .62, -.14], flood: [2, .4, -.16, .26], fire: [3, 1.04, -.02, -.3, true], rocket: [4, 1.18, -.09, .5], kiss: [5, .64, .18, .48] }, PAWS = { clap: { l: [38, 104, 16], r: [82, 104, -16] }, think: { r: [74, 96, -20] }, hide: { l: [36, 68, 6], r: [84, 68, -6] } };
  const posed = (id, cat, look) => { const r = Emote.all[id], l = [...(look || [])]; if (r.hat) l[0] = r.hat; return Art.cat(cat, r.mood, r.crown || 0, l); };
  const rxFiles = (ids, cat, look) => ['rx', ...Knit.sheetsIn(ids.map(id => Emote.free.includes(id) ? Art.head(cat, id) : posed(id, cat, look)).join(''))];
  function reaction(g, id, cat, look, w) {
    if (Emote.free.includes(id)) return P().figure(Art.head(cat, id), w * .8, id).paint(g, 0, 0);
    const r = Emote.all[id], h = w / 1.24, s = w * (id === 'rocket' ? .52 : .66), x = -s / 2, y = -s * .6 - (id === 'rocket' ? .1 * w : 0), way = PAWS[r.paws], prop = PROPS[id], put = () => { const [cell, pw, left, top] = prop, im = P().im('rx'); g.drawImage(im, cell * 160, 0, 160, 160, x + left * s, y + top * s * 1.17, pw * s, pw * s); };
    P().shape(g, -w / 2, -h / 2, w, h, 12); g.save(); g.clip(); if (prop?.[4]) put();
    const a = P().art([...P().read(posed(id, cat, look)).firstElementChild.children], s / 120, ['ground', 'twinkle', 'halo'], n => { const c = n.classList; if (c.contains('m') && !c.contains('m-' + r.mood)) return false; if (c.contains('paw')) { const at = way?.[c.contains('l') ? 'l' : 'r']; return at ? { m: new DOMMatrix().translate(at[0], at[1]).rotate(at[2]) } : false; } return null; }); g.translate(x, y); a?.paint(g); g.translate(-x, -y); if (prop && !prop[4]) put(); g.restore();
  }
  const files = m => [...new Set(['felt', 'stitch', ...P().sceneryFiles(), ...(m.kind === 'join' ? ['rim', 'foot', 'tag', 'spool', SKINS[m.look?.[3] || 0], ...(m.look?.[3] === 4 ? ['rim-gold', 'foot-gold'] : [])].filter(Boolean) : []), ...(m.kind === 'door' ? PADS : []), ...(m.rx ? rxFiles(m.rx.all, m.cat, m.look) : []),
    ...(m.wide ? [3, 4, 5, 6, 7].map(n => Art.cord(n)[0]) : []), ...Knit.sheetsIn([Art.cat(m.cat, 'happy', m.wins || 0, m.look), Art.ball(), m.kind === 'door' ? Art.logo() : '', ...(m.near || []).map(c => Art.cat(c)), ...(m.picks || []).map(c => Art.head(c, 'idle')), ...(m.open || []).flatMap(p => p.heads.map(c => Art.head(c, 'happy'))), ...(m.modes || []).map(x => x.icon || ''), m.left?.icon || '', m.right?.icon || '', ...(m.wide ? [Art.cat(0), Art.cat(17), Art.tray(4), Art.tile(0, 0, 0), Art.glyph('A', 0, 0)] : [])].join(''))])];

  /* ---------- Where everything goes ---------- */
  const logoHigh = w => { const [, , a, b] = Art.logo().match(/viewBox="([^"]+)"/)[1].split(' ').map(Number); return w * b / a; };
  // The tray of reactions: x is its middle, y its top.
  const trayAt = (at, spot, m, x, y, h, w) => { const { k, f } = at, n = m.rx.all.length, gap = 8 * k, one = (w - 32 * k - gap * (n - 1)) / n; at.tray = [x - w / 2, y, w, h + 40]; at.rxTitle = { x, y: y + 27 * k, size: 18 * f }; m.rx.all.forEach((_, i) => spot('rx' + i, x - w / 2 + 16 * k + i * (one + gap), y + 45 * k, one, Math.max(42, 52 * k))); }, trayHigh = k => 60 * k + Math.max(42, 52 * k); // a finger needs 42
  function layout(m, W, H, [up, down, gear]) {
    const tabs = document.querySelector('#tabs'), bar = tabs && !tabs.hidden ? tabs.getBoundingClientRect() : null, foot = bar?.height ? Math.min(H, bar.top) : H - down, top = up + 54, room = foot - top, at = { W, H, spots: {}, foot }, mid = W / 2;
    const spot = (n, x, y, w, h, more) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), ...more }; };
    if (m.kind === 'door' && m.wide) {
      const k = at.k = clamp(Math.min(W / 1280, room / 650), .55, 1.5), all = Math.min(W - 64 * k, 1180 * k), L = all * .5, x = mid - all / 2, lw = 350 * k, lh = logoHigh(lw), lead = wrap(m.lead, 17 * k, L - 20 * k, 700), rows = Math.min(2, m.open.length), cardH = (32 + 62 + (rows ? 67 * rows : 0)) * k, mh = 124 * k;
      const sum = lh + 14 * k + lead.length * 23 * k + 16 * k + (m.banner ? 62 * k : 0) + cardH + 22 * k + mh + (m.install ? 58 * k : 0); let y = top + Math.max(0, room - sum) / 2; at.f = k;
      at.logo = { x: x + lw / 2, y, w: lw }; at.cat = { x: x + L - 66 * k, y: y + lh, w: Math.min(104 * k, lh / 1.1) }; y += lh + 14 * k; at.lead = { x: x + L / 2, y: y + lead.length * 11.5 * k, size: 17 * k, lines: lead }; y += lead.length * 23 * k + 16 * k;
      if (m.banner) { spot('banner', x, y, L, 48 * k); y += 62 * k; } at.card = [x, y, L, cardH]; y += 16 * k; for (let i = 0; i < rows; i++) { spot('open' + i, x + 18 * k, y, L - 36 * k, 58 * k); y += 67 * k; }
      const a = (L - 48 * k) * .58; spot('host', x + 18 * k, y, a, 56 * k); spot('join', x + 30 * k + a, y, L - 48 * k - a, 56 * k); y = at.card[1] + cardH + 22 * k; const one = (L - 20 * k) / 3; [0, 1, 2].forEach(i => spot('m' + i, x + i * (one + 10 * k), y, one, mh)); y += mh + 14 * k; if (m.install) spot('install', x, y, Math.min(L, long(m.install, 16 * k, 900) + 40 * k), 44 * k);
      const s = Math.min(all * .4, room - 190 * k); at.board = { x: x + all - s - 24 * k, y: top + (room - s) / 2 + 62 * k, w: s }; return at;
    }
    const press = n => Math.max(40, n * at.k); // high enough for a finger
    const col = (most, tallest) => { const k = at.k = clamp(Math.min(W / 411, room / tallest), .6, 1.7); at.f = Math.max(k, .84); return Math.min(W - 28 * Math.max(k, .8), most * k); };
    if (m.kind === 'door') {
      const w = col(560, 700), { k, f } = at, x = mid - w / 2, mh = 62 * k + 54 * f, R = Math.max(58 * k, 50 * f),  my = foot - 12 * k - mh, inst = m.install ? 50 * k : 0, joinH = press(m.open.length ? 50 : 64), hostH = press(50), ban = m.banner ? press(48) + 14 * k : 0, cardOf = n => 30 * k + n * (R + 9 * k) + joinH + 13 * k + hostH + 8 * k;
      let n = Math.min(3, m.open.length); while (n > 1 && my - inst - 14 * k - cardOf(n) - top - ban < 190 * k) n--; const ch = cardOf(n), cy = my - inst - 16 * k - ch, free = cy - top - ban, lw = Math.min(w, 410 * k, free * (free < 190 ? .38 : .46) / logoHigh(1)), lh = logoHigh(lw), cat = Math.min(.46 * W, 200 * k, (free - lh) / (tall(m) - .02)), rest = Math.max(0, free - lh - cat * tall(m)), ly = top + rest * .3;
      at.logo = { x: mid, y: ly, w: lw }; if (ban) spot('banner', x, ly + lh + 6 * k + rest * .2, w, press(48)); at.cat = { x: mid, y: cy + 9 * k, w: cat }; at.card = [x, cy, w, ch]; let y = cy + 16 * k; for (let i = 0; i < n; i++) { spot('open' + i, x + 15 * k, y, w - 30 * k, R); y += R + 9 * k; } spot('join', x + 15 * k, y, w - 30 * k, joinH); spot('host', x + 15 * k, y + joinH + 13 * k, w - 30 * k, hostH);
      const one = (w - 20 * k) / 3; [0, 1, 2].forEach(i => spot('m' + i, x + i * (one + 10 * k), my, one, mh)); if (inst) spot('install', x + w * .1, my - inst - 2 * k, w * .8, 40 * k); return at;
    }
    if (m.kind === 'join') {
      const w = col(440, 745), { k, f } = at, R = Math.max(56 * k, 50 * f), x = mid - w / 2, tight = room < 660, n = m.picks.length, cols = tight || n > 12 ? Math.min(n, 8) : 4, rows = Math.ceil(n / cols), gap = (tight ? 6 : 9) * k, cw = (w - gap * (cols - 1)) / cols, ch = Math.max(tight ? 38 * f : 46 * k, Math.min(cw * .8, 50 * k)), pickH = rows * (ch + gap), go = Math.max(46, 62 * k), field = press(48), shown = m.code ? 0 : Math.min(room < 640 ? 1 : 2, m.open.length);
      const size = 29 * k, head = 1.75 * size + 10 * k, part = m.code ? 66 * k : (shown ? 27 * f + shown * (R + 9 * k) : 0) + (m.sole ? press(42) + 6 * k : 22 * f + field + 4 * k), sp = field + 52 * k, fixed = head + part + sp + pickH + 26 * f + go + 12 * k, cat = Math.min(.5 * W, 205 * k, (room - fixed) / (tall(m) - .1)), rest = Math.max(0, room - fixed - cat * (tall(m) - .1)), g = rest / 4;
      let y = top; at.title = { x: mid, y: y + head / 2, size, lines: [m.title], hang: 30 * k }; y += head + g * .6;
      if (m.code) { const t = 54 * k; at.code = { x: mid, y: y + t / 2, w: t, gap: 9 * k }; } else { if (shown) { at.openTitle = { x: mid, y: y + 11 * f, size: 19 * f }; y += 27 * f; for (let i = 0; i < shown; i++) { spot('open' + i, x, y, w, R); y += R + 9 * k; } } if (m.sole) { const cw1 = long(m.have, 16 * f, 900) + 40 * k; spot('havecode', mid - cw1 / 2, y + 5 * k, cw1, press(42)); } else at.codeSay = { x: mid, y: y + 9 * f, size: 15 * f }; if (!m.sole) spot('code', mid - Math.min(w, 250 * k) / 2, y + 22 * f, Math.min(w, 250 * k), field, { size: 25 * f }); }
      const end = foot - 12 * k; spot('go', x, end - go, w, go); at.alert = { x: mid, y: end - go - 14 * f, size: 14 * f, room: w }; const py = end - go - 26 * f - pickH - g * .4; m.picks.forEach((_, i) => spot('p' + i, x + i % cols * (cw + gap), py + Math.floor(i / cols) * (ch + gap), cw, ch));
      const base = py - 14 * k - g, sw = Math.min(260 * k, .66 * W); at.spool = { x: mid, y: base, w: sw, h: sp - 8 * k }; spot('name', mid - sw * .41, base - sp + 32 * k, sw * .82, field, { size: 24 * f }); at.cat = { x: mid, y: base - sp + 18 * k, w: cat }; const a = Math.max(46, 52 * k), ay = at.cat.y - cat * .5; spot('before', x - 2, ay - a / 2, a, a); spot('after', x + w - a + 2, ay - a / 2, a, a); at.near = { far: W / 2 - Math.min(14 * k, W * .03), y: base - 34 * k, w: 104 * k }; at.near.far = Math.min(at.near.far, 232 * k); return at;
    }
    const w = col(460, 700), { k, f } = at, x = mid - w / 2, t = m.title ? two(m.title, 29 * k, w - 62 * k) : null, head = t ? t.lines.length * 1.1 * t.size + 30 * k : 0; if (t) at.title = { x: mid, y: top + 4 * k + head / 2, hang: 30 * k, ...t };
    if (m.kind === 'seek') {
      const s = wrap(m.say, 17 * f, w - 40 * k, 800), sh = s.length * 22 * f + 14 * k, go = 60 * k, tiles = m.code ? 62 * k : 0, cat = Math.min(.5 * W, 210 * k, (room - head - tiles - sh - go - 90 * k) / tall(m)), sum = head + tiles + cat * tall(m) + sh + go, g = Math.max(0, room - sum - 30 * k) / 5; let y = top + head + (tiles ? 1 : 2) * g;
      if (tiles) { at.code = { x: mid, y: y + tiles / 2, w: 54 * k, gap: 9 * k }; y += tiles + g; } y += cat * tall(m); at.cat = { x: mid, y, w: cat }; at.rug = { x: mid, y: y + cat * .0, w: cat * 1.2 }; y += 26 * k + g * .8; at.say = { x: mid, y: y + sh / 2, size: 17 * f, lines: s }; y += sh + g; spot(m.line ? 'line' : 'go', m.line ? mid - w * .3 : x, Math.min(y, foot - 16 * k - go), m.line ? w * .6 : w, m.line ? press(48) : go); return at;
    }
    const tray = m.rx ? trayHigh(k) + down : 0, go = 66 * k, team = m.team ? 66 * k : 0, say = two(m.say, 15.5 * f, w - 30 * k, 800), sh = say.lines.length * 20 * f + 8 * k, free = H - tray - top - head - sh - go - team - 46 * k - (tray ? 0 : down), cat = Math.min(.58 * W, 250 * k, free / (tall(m) + .1)), g = Math.max(0, free - cat * (tall(m) + .1)) / 3;
    at.say = { x: mid, y: top + head + 8 * k + sh / 2, ...say }; let y = top + head + sh + 8 * k + g + cat * tall(m); at.cat = { x: mid, y, w: cat }; at.rug = { x: mid, y: y - cat * .03, w: cat * 1.22 }; const a = Math.max(52, 60 * k), ay = y - cat * .6 - a / 2; spot('left', x, ay, a, a); if (m.right) spot('right', x + w - a, ay, a, a); at.small = 13.5 * f; y += cat * .1 + 14 * k + g;
    if (team) { spot('flag', x, y, w, 52 * k); const tw = Math.min(w * .5, long(m.team.text, 15 * f, 900) + 30 * k); spot('team', x + w - tw - 9 * k, y + 6 * k, tw, 38 * k); y += team; } spot('go', x, y, w, go);
    if (tray) trayAt(at, spot, m, mid, H - tray, tray, Math.min(W, 520 * k)); return at;
  }

  /* ---------- What is painted ---------- */
  // A knitted star, or the stitched place of one that is missing, `size` wide, around its middle.
  let shape1 = null; // the shape is in results.js
  function star(g, size, on) {
    const s = shape1 ||= new Path2D(STAR), line = (c, w, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.stroke(s); }; g.save(); g.scale(size / 25, size / 25); g.lineJoin = g.lineCap = 'round';
    if (!on) { const [a, b, c] = Knit.day() ? ['#d5c8e6', '#efe8f8', '#a08bd0'] : ['#3d2f78', '#5a4a9e', '#ffe08a']; g.fillStyle = b; line(a, 2.6); g.fill(s); line(c, 1.15, [2.1, 1.5]); return g.restore(); }
    g.save(); g.translate(0, 1.5); g.fillStyle = '#a5620c'; line('#a5620c', 2.4); g.fill(s); g.restore(); const G = g.createRadialGradient(-2, -4, 0, -2, -4, 16); G.addColorStop(0, '#ffe98f'); G.addColorStop(.55, '#ffc93f'); G.addColorStop(1, '#e99a1c'); line('#f2ab2b', 2.2); g.fillStyle = G; g.fill(s);
    g.save(); g.clip(s); g.strokeStyle = '#a9640440'; g.lineWidth = .5; for (let y = -11; y < 11; y += 2.2) { g.beginPath(); for (let x = -13; x < 12; x += 2.6) { g.moveTo(x, y); g.lineTo(x + 1.3, y + 1.2); g.lineTo(x + 2.6, y); } g.stroke(); } g.restore(); g.scale(.84, .84); line('#fff6d8', .95, [1.9, 1.3]); g.restore();
  }
  // What the pages of a phone are made of, on their room: solo.js is made with it too. place: another light than that of the page.
  function kit(S, m, at, place) {
    const { W, H } = S, { k, f, spots } = at, root = S.root.box, { hung, key, paint } = place || P().behind(document.body.dataset.stage, W, H), day = Knit.day(), by = Knit.next('back');
    S.back(paint, '', by, key); S.garland(root, hung).light(1);
    const low = S.group(root), desk = S.group(root), crowd = S.group(root), ui = S.group(root), hits = new Map(), id = (...a) => a.map(v => typeof v === 'number' ? v.toFixed(1) : v).join('|') + '|' + day;
    // Something to press: `o` gives way under the finger. far: by how much.
    const hit = (name, o, far = 4) => { const r = spots[name], y = o.y; let el = null, ring = null; const press = v => { if (o.destroyed) return; o.y = y + (v && !el.disabled ? far : 0); S.draw(); }, seen = v => { if (o.destroyed) return; if (v && !ring) ring = S.pic(o, S.piece(id('ring', r.w, r.h), [-r.w / 2 - 6, -r.h / 2 - 6, r.w + 12, r.h + 12], g => { P().shape(g, -r.w / 2 - 3, -r.h / 2 - 3, r.w + 6, r.h + 6, r.round ? r.h / 2 + 3 : Math.min(r.h / 2, 24 * k)); g.strokeStyle = '#ffd45c'; g.lineWidth = 4; g.stroke(); })); if (ring) ring.visible = v; S.draw(); };
      hits.set(name, { takes(e) { if (el === e) return; el = e; e.addEventListener('pointerdown', () => press(true)); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(t, () => press(false)); e.addEventListener('focus', () => seen(e.matches(':focus-visible'))); e.addEventListener('blur', () => seen(false)); }, off(v) { o.alpha = v ? .55 : 1; } }); return o; };
    // A piece of cloth in its place, with what is on it, painted around its middle.
    const slab = (name, tag, look, inside, at1 = ui) => { const r = spots[name]; if (!r) return null; const m1 = look.pill ? Math.ceil(look.pill.startsWith('pad') ? 14 * k : .16 * r.h + 4) : 16, o = S.group(at1, S.snap(r.x + r.w / 2), S.snap(r.y + r.h / 2)); S.pic(o, S.piece(id('slab', name.replace(/\d+$/, ''), tag, look.pill || look.c, r.w, r.h), [-r.w / 2 - m1, -r.h / 2 - m1, r.w + 2 * m1, r.h + 2 * m1 + 8], g => { if (look.pill) P().cushion(g, look.pill, -r.w / 2, -r.h / 2, r.w, r.h, 3, k); else P().cloth(g, { w: r.w, h: r.h, lip: 5 * k, drop: '#3a2a5530', felt: 220, ...look }); inside?.(g, r.w, r.h); })); return hit(name, o, 4 * k); };
    const button = (name, text, kind, size, icon) => { const r = spots[name]; if (!r) return; const pad = (icon ? 46 : 0) + 30 * k, b = S.button({ box: ui, ui: S.root.ui }, { ...r, text, icon, kind, size: fit(text, size, r.w - pad, kind === 'hot' ? undefined : 900), el: document.createElement('button') }); hits.set(name, { el: null, takes(e) { if (this.el !== e) { this.el = e; b.takes(e); } }, off: b.off }); };
    const figure = (g, markup, size, x, y, mood) => P().figure(markup, size, mood).paint(g, x, y);
    // Words over the room, on a strip that lets them be read.
    const strip = (name, t, w = 800, to = ui) => { const l = Math.max(...t.lines.map(x => long(x, t.size, w))) + 1.5 * t.size, h = t.lines.length * 1.28 * t.size + .5 * t.size; return S.pic(to, S.piece(id('strip', name, t.lines.join('/'), t.size), [-l / 2, -h / 2, l, h], g => { P().shape(g, -l / 2, -h / 2, l, h, .7 * t.size); g.fillStyle = `color-mix(in srgb, ${Knit.css('--halo')} 84%, transparent)`; g.fill(); t.lines.forEach((x, i) => P().write(g, x, 0, (i - (t.lines.length - 1) / 2) * 1.28 * t.size, F(t.size, w), Knit.css('--fg'))); }), t.x, t.y); };
    const sign = (t, to = ui) => { const { size } = t, w = Math.max(...t.lines.map(x => long(x, size))) + 1.7 * size, h = t.lines.length * 1.1 * size + .65 * size, r = .42 * size; S.pic(to, S.piece(id('sign', t.lines.join('/'), size), [-w / 2 - 20, -h / 2 - t.hang - 10, w + 40, h + t.hang + 50], g => { g.rotate(-1.2 * Math.PI / 180); for (const a of [-.34 * w, .34 * w - 3]) for (let v = 0; v < t.hang; v += 6) { g.fillStyle = '#fff3dc'; g.fillRect(a, -h / 2 - v - 4, 3, 4); g.fillStyle = '#d9b98a'; g.fillRect(a, -h / 2 - v - 6, 3, 2); } P().cloth(g, { w, h, r, c: '#fff4dc', e: '#c9a876', lip: .14 * size, drop: '#1b0f4466', felt: 220, seam: '#e0527f' }); t.lines.forEach((x, i) => P().write(g, x, 0, (i - (t.lines.length - 1) / 2) * 1.1 * size - .03 * size, F(size), day ? '#1d434d' : '#46308f')); }), t.x, t.y); };
    const tiles = (c, code) => [...code.toUpperCase()].forEach((l, i) => { const h = c.w * 1.08; S.pic(ui, S.piece(id('codetile', l, i, c.w), [-c.w, -c.w, 2 * c.w, 2 * c.w], g => { g.rotate([-3, 2, -2, 3][i] * Math.PI / 180); P().cloth(g, { w: c.w, h, r: c.w * .27, c: TILES[i], lip: .09 * c.w, e: dark(TILES[i], 30), seam: '#ffffff80', felt: 200 }); P().write(g, l, 0, 0, F(c.w * .7), '#fff', { under: ['#0003', .04 * c.w] }); }), c.x + (i - 1.5) * (c.w + c.gap), c.y); });
    const card = ([x, y, w, h], r = 28) => S.pic(desk, S.piece(id('card', w, h), [-20, -20, w + 40, h + 70], g => P().plate(g, w, h, r)), x, y);
    const cut = (t, s, room) => { if (long(t, s) <= room) return t; while (t && long(t + '…', s) > room) t = t.slice(0, -1).trimEnd(); return t + '…'; };
    const pet = (parent, a, more) => S.cat(parent, a.x, a.y, a.w, { i: m.cat, look: m.look, wins: m.wins || 0, mood: m.mood || 'happy', moods: ['happy', 'love', 'laugh', 'shock', ...(m.rx ? ['angry', 'sad', 'sleep', 'nervous', 'idle'] : [])], ...more });
    // A small button beside the companion, with its name under it.
    const aside = (n, { icon, name }) => { const r = spots[n]; if (!r) return; slab(n, name, { pill: day ? 'pad-cream' : 'pad-plum' }, (g, w) => figure(g, icon, w * .68, 0, 0)); const s = at.small, half = Math.min(r.x + r.w / 2, W - r.x - r.w / 2) - 3; strip(n, { x: r.x + r.w / 2, y: r.y + r.h + 1.4 * s, lines: [name], size: fit(name, s, 2 * half - 1.5 * s, 800) }); };
    // The reactions for the big screen, on their tray (`trayAt` gives its places).
    const tray = () => { card(at.tray, 32); const t = at.rxTitle, tw = long(m.rx.title, t.size) + 8; S.pic(desk, S.piece(id('rxtitle', m.rx.title, t.size), [-tw / 2, -t.size, tw, 2 * t.size], g => P().write(g, m.rx.title, 0, 0, F(t.size), ink())), t.x, t.y); m.rx.all.forEach((n, i) => slab('rx' + i, n + m.cat + (m.look || ''), { c: day ? '#bfe3d6' : '#5a4699', e: day ? '#7fb8a4' : '#1a1238', r: 18 * k }, (g, w, h) => reaction(g, n, m.cat, m.look, Math.min(w * .92, h * 1.2)))); };
    // The name of a team in its colour, in the place called `flag`.
    const flag = (team, room) => { const r = spots.flag; S.pic(ui, S.piece(id('flag', team.name, team.color, r.w), [-8, -8, r.w + 16, r.h + 24], g => { g.translate(r.w / 2, r.h / 2); P().cloth(g, { w: r.w, h: r.h, r: 18 * k, c: day ? '#fffaf0' : '#4d3d86', e: day ? '#d8c8a8' : '#1a1238', lip: 5 * k }); g.save(); P().shape(g, -r.w / 2, -r.h / 2, r.w, r.h, 18 * k); g.clip(); g.fillStyle = team.color; g.fillRect(-r.w / 2, -r.h / 2, 12 * k, r.h); g.restore(); P().write(g, team.name, -r.w / 2 + 24 * k, 0, F(fit(team.name, Math.min(21 * f, .56 * r.h), room)), ink(), { align: 'left' }); }), r.x, r.y); };
    // The spool the companion stands on, with a game's numbers on its label, or only its thread. nums: [[text, picture, true for buttons, which have their own]]
    const reel = (z, nums, c = Art.at(m.cat).scarf, gold = false) => {
      const em = Math.min(z.w / 9.5, .125 * z.h), tag = [1.45 * em, z.w * .8, z.h - 3.1 * em], skin = m.look?.[3] || 0, o = S.group(crowd, z.x, z.y); S.spool(o, 0, 0, em, { c, skin: gold && !skin ? 4 : skin, ...(gold ? { metal: '-gold' } : {}), digits: '', plan: { w: z.w, low: z.h - .4 * em, range: 0, tag: nums?.length ? tag : [1.45 * em, 0, 0], sum: [0, em], name: [0, em], count: [0, em], riders: [] } }).set(1); if (!nums?.length) return o;
      const cell = tag[1] * .94 / nums.length, ns = Math.min(...nums.map(x => fit(x[0], .52 * tag[2], cell * .86))); // all of one size
      S.pic(o, S.piece(id('nums', JSON.stringify(nums.map(x => x[0])), tag[1]), [-tag[1] / 2, 0, tag[1], tag[2]], g => nums.forEach(([t, icon, coin], i) => { const x = (i - (nums.length - 1) / 2) * cell; if (i) { g.strokeStyle = '#5b4a8f80'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x - cell / 2, .18 * tag[2]); g.lineTo(x - cell / 2, .86 * tag[2]); g.stroke(); }
        P().write(g, t, x, .37 * tag[2], F(ns), coin ? '#a05a08' : '#33246b'); figure(g, coin ? COIN : icon, .3 * tag[2], x, .75 * tag[2]); })), 0, tag[0] - (z.h - .4 * em)); return o;
    };
    // The real buttons and fields go where the drawing has them.
    const page = box => { for (const e of box.querySelectorAll('[data-at]')) { const r = e.dataset.at === 'cat' ? { x: at.cat.x - at.cat.w / 2, y: at.cat.y - at.cat.w * 1.1, w: at.cat.w, h: at.cat.w * 1.1 } : spots[e.dataset.at]; e.hidden = !r; if (!r) continue; Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', fontSize: r.size ? r.size + 'px' : '' }); const h = hits.get(e.dataset.at); h?.takes(e); h?.off(!!e.disabled); } };
    const ink1 = { burst: S.burst, confetti: S.confetti, cannon: S.cannon, rocket: (x, y, a, b, r, c, d, wait = 0) => S.rocket(x, y, a, b, r, c, d, wait, low), toss() {}, roll() {}, float() {}, emote() {}, clear() {} }; // what Fx does, here on the drawing
    return { ink: ink1, root, low, desk, crowd, ui, day, hits, id, hit, slab, button, figure, strip, sign, tiles, card, cut, pet, page, aside, tray, flag, reel };
  }
  function build(S, m, at, was) {
    const { W, H } = S, { k, f, spots } = at, { low, desk, crowd, ui, day, hits, id, slab, button, figure, strip, sign, tiles, card, cut, pet, page, aside, tray, flag } = kit(S, m, at);
    // A party of the house that one can join.
    (m.open || []).forEach((p, i) => slab('open' + i, JSON.stringify(p), { c: '#ffd45c', e: '#b06f08', r: 20 * k, seam: '#fffbe8' }, (g, w, h) => { const s = 42 * k, n = p.heads.length || 1, x0 = -w / 2 + 12 * k; if (p.heads.length) p.heads.map((c, j) => [c, j]).reverse().forEach(([c, j]) => figure(g, Art.head(c, 'happy'), s, x0 + s / 2 + j * 25 * k, 0, 'happy')); else figure(g, BALL(), s, x0 + s / 2, 0);
      const gs = 15.5 * f, gw = p.go ? long(p.go, gs) + 26 * k : 0, tx = x0 + s + (n - 1) * 25 * k + 9 * k, room = w / 2 - 12 * k - gw - 8 * k - tx; if (gw) { const gh = 36 * k; g.save(); g.translate(w / 2 - 12 * k - gw / 2, 0); P().cushion(g, 'pill-hot', -gw / 2, -gh / 2, gw, gh); P().write(g, p.go, 0, 0, F(gs), '#fff'); g.restore(); } const v = Math.min(f, h / 56), ns = 17 * v; P().write(g, cut(p.name, ns, room), tx, -9.5 * v, F(ns), '#23465a', { align: 'left' }); P().write(g, p.say, tx, 10 * v, F(fit(p.say, 13.5 * v, room, 700), 700), '#4a4030', { align: 'left' }); }));

    let cat = null, demo = null;

    if (m.kind === 'door') {
      const l = at.logo, art = P().figure(Art.logo(), l.w); card(at.card); S.pic(ui, S.piece(id('logo', l.w), [-l.w / 2, 0, l.w, art.h], g => art.paint(g, 0, art.h / 2)), l.x, l.y); if (at.lead) strip('lead', at.lead, 700);
      if (m.banner) slab('banner', m.banner, { pill: 'pill-gold' }, (g, w) => P().write(g, m.banner, 0, 0, F(fit(m.banner, 18 * f, w - 30 * k, 900), 900), '#3b2c3f'));
      const first = !m.open.length; button('join', m.join, m.wide || !first ? 'line' : 'hot', (m.wide ? 19 : first ? 27 : 20) * k, m.wide || !first ? undefined : Art.icon('tv'));
      if (m.wide) button('host', m.host, 'hot', 20 * k); else slab('host', m.host, { pill: 'pill-lilac' }, (g, w) => { const s = 15.5 * f, all = long(m.host, s, 800) + 36 * k; figure(g, Art.icon('board'), 27 * k, -all / 2 + 13 * k, 0); P().write(g, m.host, -all / 2 + 36 * k, 0, F(s, 800), '#fff', { align: 'left', under: ['#43338a', .06 * s] }); });
      m.modes.forEach((x, i) => slab('m' + i, JSON.stringify(x), { pill: PADS[i] }, (g, w, h) => { const s = (m.wide ? 44 : 46) * k, y = -h / 2 + 9 * k + s / 2; figure(g, x.icon || BALL(), s, 0, y); if (x.day) P().write(g, String(x.day), 0, y + s * .125, F(s * .36), '#3b2c3f'); const ny = y + s / 2 + 12 * f; P().write(g, x.name, 0, ny, F(fit(x.name, 17 * f, w - 12 * k)), '#fff', { under: ['#0004', 1] }); const one = fit(x.say, 13 * f, w - 16 * k, 700), t = one >= 10.5 ? { size: one, lines: [x.say] } : two(x.say, 12 * f, w - 14 * k, 700); t.lines.forEach((l, j) => P().write(g, l, 0, ny + 18 * f + j * 1.15 * t.size, F(t.size, 700), '#fff')); }));
      if (m.install) button('install', m.install, 'line', 16 * f); cat = pet(crowd, at.cat);
      if (at.board) { // it spells words by itself, under two companions
        const b = at.board, tilt = S.group(ui, b.x + b.w / 2, b.y + b.w / 2); tilt.rotation = .035; const on = S.board(tilt, -b.w / 2, -b.w / 2, b.w, { n: 4, letters: m.letters, loose: true }), pets = [[0, 'idle', -.3], [17, 'sleep', .3]].map(([i, mood, x]) => S.cat(tilt, x * b.w, -b.w * .485, b.w * .26, { i, mood, moods: ['happy', mood] })), s = b.w * .25; S.pic(tilt, S.piece(id('heroball', s), [-s / 2 - 4, -s / 2 - 4, s + 8, s + 16], g => P().shadow(g, '#0003', 6, 8, () => figure(g, BALL(), s, 0, 0))), b.w * .5, b.w * .47);
        let w = 0, n = 0; const step = () => { const path = m.words[w]; if (n < path.length) { on.trace(path.slice(0, ++n)); return S.after(n < path.length ? 230 : 1400, step); } on.trace([]); on.leave(path, true); pets[0].feel('happy', 900); w = (w + 1) % m.words.length; n = 0; S.after(1500, step); }; if (!Fx.still.matches && m.words.length) S.after(900, step); else if (m.words.length) on.trace(m.words[0]); demo = on;
      }
    }
    if (m.kind === 'join') {
      sign(at.title); if (at.code) tiles(at.code, m.code); if (at.openTitle) strip('open', { ...at.openTitle, lines: [m.openTitle] }, undefined); if (at.codeSay) strip('code', { ...at.codeSay, lines: [m.codeSay] });
      const box = name => { const r = spots[name]; if (r) S.pic(ui, S.piece(id('field', r.w, r.h), [-4, -4, r.w + 8, r.h + 14], g => { P().shape(g, 0, 5, r.w, r.h, 17 * k); g.fillStyle = '#0003'; g.fill(); P().shape(g, 0, 0, r.w, r.h, 17 * k); g.fillStyle = '#24515c'; g.fill(); P().shape(g, 3.5, 3.5, r.w - 7, r.h - 7, 17 * k - 3.5); g.fillStyle = '#fffaf0'; g.fill(); }), r.x, r.y); };
      const n = at.near; m.near.forEach((c, i) => { const o = S.group(low, at.cat.x + (i ? 1 : -1) * n.far, n.y); S.cat(o, 0, 0, n.w, { i: c, mood: 'idle', live: false }); o.alpha = .7; });
      const s = at.spool, em = s.w / 9.5, high = s.h - .4 * em; S.spool(crowd, s.x, s.y, em, { c: Art.at(m.cat).scarf, skin: m.look?.[3] || 0, digits: '', plan: { w: s.w, low: high, range: 0, tag: [1.3 * em, s.w * .6, em], sum: [0, em], name: [0, em], count: [0, em], riders: [] } }).set(1);
      const stand = S.group(crowd, at.cat.x, at.cat.y); cat = pet(stand, { x: 0, y: 0, w: at.cat.w }); if (was?.kind === 'join' && was.cat !== m.cat) { const d = was.near[0] === m.cat ? -1 : was.near[1] === m.cat ? 1 : 0; if (d) S.frames(stand, [{ transform: `translateX(${d * .45 * at.cat.w}px) scale(.7)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.4,.5,1)' }); else cat.hop(at.cat.w * .1); }
      box('name'); box('code'); button('havecode', m.have, 'line', 16 * f); for (const [name, d] of [['before', -1], ['after', 1]]) slab(name, d, { pill: day ? 'pill-mint' : 'pill-lilac' }, (g, w) => { const q = w * .13; g.beginPath(); g.moveTo(-d * q * .5, -q); g.lineTo(d * q * .6, 0); g.lineTo(-d * q * .5, q); g.strokeStyle = day ? '#1d434d' : '#fff'; g.lineWidth = w * .075; g.lineCap = g.lineJoin = 'round'; g.stroke(); });
      m.picks.forEach((c, i) => { const on = c === m.cat; slab('p' + i, c + '|' + on, on ? { c: '#ffd75e', e: '#23465a', r: 15 * k, rim: ['#23465a', 3.5] } : { c: day ? '#fffaf0' : '#4d3d86', e: day ? '#d8c8a8' : '#1a1238', r: 15 * k }, (g, w, h) => figure(g, Art.head(c, 'idle'), Math.min(w * .78, h * .95), 0, 0, 'idle')); });
      if (m.alert) strip('alert', { ...at.alert, ...two(m.alert, at.alert.size, at.alert.room - 20 * k, 900) }, 900); button('go', m.go, 'hot', 28 * k);
    }
    if (at.rug) { const r = at.rug, h = r.w * .2; S.pic(low, S.piece(id('rug', r.w), [-r.w / 2 - 4, -h / 2 - 4, r.w + 8, h + 20], g => { const oval = (dy, c) => { g.beginPath(); g.ellipse(0, dy, r.w / 2, h / 2, 0, 0, 7); g.fillStyle = c; g.fill(); }; oval(6 * k, '#2b7d6a'); oval(0, '#3fa58d'); P().multiply(g, () => { g.fillStyle = P().weave(g, 'felt', 0, 0, 220); g.fill(); }); g.beginPath(); g.ellipse(0, 0, r.w / 2 - 6, h / 2 - 5, 0, 0, 7); g.strokeStyle = '#ffffff60'; g.lineWidth = 2; g.setLineDash([7, 5]); g.stroke(); }), r.x, r.y); }
    if (m.kind === 'seek') { if (at.title) sign(at.title); if (at.code) tiles(at.code, m.code); strip('say', at.say); cat = pet(crowd, at.cat); if (m.go) button('go', m.go, 'hot', 25 * k); if (m.line) button('line', m.line, 'line', 18 * f); }
    if (m.kind === 'seat') {
      sign(at.title); strip('say', at.say); cat = pet(crowd, at.cat);
      for (const n of ['left', 'right']) if (m[n]) aside(n, m[n]);
      if (m.team) { flag(m.team, spots.team.x - spots.flag.x - 32 * k); button('team', m.team.text, 'line', 15 * f); }
      button('go', m.go, 'hot', 25 * k);
      if (m.rx) tray();
    }
    return { cat, demo, hits, page, feel(mood, ms, hop = true) { cat.feel(mood, ms); if (hop) mood === 'angry' || mood === 'shock' ? cat.jolt() : mood === 'sad' ? cat.sink() : cat.hop(at.cat.w * .13); } };
  }
  Hall.add(['door', 'join', 'seek', 'seat'], { files, layout, build });
  return { layout, kit, star, tall, two, trayAt, trayHigh, reaction, rxFiles, COIN };
})();
window.Porch = Porch;
