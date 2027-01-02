// The windows that open over any page (leave?, what the shop offers, a prize), drawn by knit.js on a small see-through stage of their own. start.js and closet.js say what there is to show
// and keep the real buttons (notes.js adds the messages and the cards of the big screen); `layout` says where everything goes, in page units of the screen. The dark behind is the window's own, in the styles.
//   m: { kind: 'leave', sad: the companion is there, cat, look, title, text, stay, go }
//      { kind: 'offer', thing: { id, rx, cat, slot, n }, cat, look, worn: the look with it on, name, before, price, after, oops, buy, no }
//      { kind: 'prize', thing, cat, look, worn, tier, bought, kick, name, tag, how, yes, no, open, since: when it was shown }
//      { kind: 'meaning', tv, word: [its letters], board: { letters, size, path } | null, turn: there are other words, say | entries: [{ name, kind, senses, open }], soft: say is only a wait, source, site, fresh: it comes up, top: how far it was read }
//   In the page, data-at names the place of an element: yes, no, thing. The meaning has no dark behind it: the words under it can be chosen all along.
const Windows = (() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, long(t, s, w))), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), OUT = '#2a1c4d', UP = { duration: 600, delay: 80, easing: 'cubic-bezier(.3,1.6,.5,1)' };
  const wrap = (t, s, room, w) => P().lines(t.replace(/ ([?!:»])/g, '\u00a0$1'), F(s, w), room);
  // As few lines as the room asks, and as even as they can be.
  const even = (t, s, room, w) => { let out = wrap(t, s, room, w); for (let r = room - 8; out.length > 1 && r > 40; r -= 8) { const l = wrap(t, s, r, w); if (l.length > out.length) break; out = l; } return out; };
  const widest = (lines, s, w) => Math.max(0, ...lines.map(l => long(l, s, w)));
  const added = {}; // the kinds of notes.js: { files(m), layout(m, W, H, at), build(S, m, at, { root, piece, button, hits }) }
  const files = m => added[m.kind] ? added[m.kind].files(m) : m.kind === 'meaning' ? [...new Set(['felt', 'stitch', ...(m.board ? [...Knit.sheetsIn(Art.tray(m.board.size) + Art.tile(0, 0, 0) + Art.glyph('A', 0, 0)), ...[3, 4, 5, 6, 7].map(n => Art.cord(n)[0])] : [])])] : ['felt', 'stitch', 'button', ...Knit.sheetsIn(Art.cat(m.cat, 'love', 0, m.look)), ...(m.kind === 'leave' ? Knit.sheetsIn(Art.cat(m.cat, 'sad', 0, m.look)) : Stall.pictures([m.thing], m.cat, m.worn)), ...(m.thing?.rx ? ['rx', ...Knit.sheetsIn(Art.cat(m.cat, 'love', 0, Object.assign([...(m.look || [])], { 0: Emote.all.party.hat })))] : [])];

  /* ---------- The thing tried on or won, as the companion has it ---------- */
  // base: the width it is given; tall: how high a companion may be; over: a hat may stick out above, it is not counted. Gives its width and height, and draw(S, parent, x, top).
  function thing(m, base, tall = 1e4, rxs = base, over = false) {
    const x = m.thing, who = (parent, S, cx, ground, w, look, i) => S.cat(parent, cx, ground, w, { i, look, mood: 'love' }), high = look => look?.[0] ? 1.42 : 1.17;
    const still = (S, parent, cx, y, w, h, name) => S.pic(parent, S.piece(`win|${name}|${x.id}|${x.n}|${m.cat}|${w.toFixed(1)}|${h.toFixed(1)}`, [-w / 2 - 12, -h - 12, w + 24, h + 28], g => Stall.thing(g, x, w, h, m.cat, m.look)), cx, y);
    if (x.rx) { const s = x.rx === 'rocket' ? rxs * .78 : rxs, [a, b] = Troupe.reach(x.rx, m.look?.[0]); return { w: s, h: (b - a) * s, draw(S, parent, cx, top) { const r = Emote.all[x.rx], t = Troupe.actor(S, parent, cx, top - a * s, x.rx, { i: m.cat, look: r.crown ? Object.assign([...(m.look || [])], { 0: 0 }) : m.look, wins: 0, w: s }, s, Fx.still.matches, 1e9); t.move(); const again = () => { if (!t.box.destroyed) { t.twin.pose(r.paws, 2800); S.after(2800, again); } }; if (r.paws) again(); } }; }
    if (x.cat !== undefined || x.slot < 3) { const i = x.cat ?? m.cat, look = x.cat !== undefined ? m.look : m.worn, w = Math.min(base, tall * 6 / 7), h = w * (over ? 1.17 : high(look)); return { w, h, draw: (S, parent, cx, top) => who(parent, S, cx, top + h - .02 * w, w, look, i) }; }
    if (x.slot === 3) { const w = Math.min(.74 * base, tall * 6 / 7), ch = w * high(m.look), sw = .62 * base, sh = sw * 1.111, h = ch + sh - .08 * base; return { w: base, h, draw(S, parent, cx, top) { still(S, parent, cx, top + h, sw, sh, 'spool'); who(parent, S, cx, top + ch, w, m.look, m.cat); } }; }
    const w = base, h = x.slot === 4 ? base * .35 : base; return { w, h, draw: (S, parent, cx, top) => still(S, parent, cx, top + h, w, h, 'thing') };
  }

  /* ---------- Where everything goes ---------- */
  const spot = (at, n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; };
  function leave(m, W, H, at) {
    const short = H <= 500, sad = m.sad && !short, narrow = W <= 760, w = Math.min(short ? 420 : 340, W - 32), room = w - 48, size = 26, title = even(m.title, size, room - 1.7 * size), text = even(m.text, 18, room, 800), th = title.length * 1.05 * size + .7 * size, ph = text.length * 24.5 + 14;
    const first = sad ? 83 : short ? 18 : 22, hot = narrow ? 67 : 59, row = short ? hot : hot + 65, h = first + th + 12 + ph + 12 + row + 26, over = sad ? 70 : 0, lift = m.look?.[0] ? 40 : 0, y = Math.max((H - h - over) / 2 + over, sad ? 86 + lift : 8), x = (W - w) / 2, mid = W / 2;
    Object.assign(at, { card: [x, y, w, h], title: { x: mid, y: y + first + th / 2, size, lines: title, h: th }, text: { x: mid, y: y + first + th + 12 + ph / 2, lines: text }, pet: sad && { x: mid, y: y - 78 + 172, w: 150 }, hot: { size: narrow ? 27 : 25 } });
    const top = y + first + th + ph + 24, bw = short ? (room - 13) / 2 : room; spot(at, 'yes', x + 24, top, bw, hot); spot(at, 'no', short ? x + 24 + bw + 13 : x + 24, short ? top + (hot - 52) / 2 : top + hot + 13, bw, 52); return at;
  }
  function offer(m, W, H, at) {
    const narrow = W <= 760, side = W >= 560 && H <= 480, size = clamp(.03 * W, 25, 36), pad = clamp(.022 * W, 18, 28), most = Math.min(420, W - 32), slot = m.thing.slot;
    const deal = long(m.before, 18, 800) + long(m.price, 22.5) + long(m.after, 18, 800) + (m.after ? 45 : 39), pill = deal + 32, hs = narrow ? 27 : 18, ls = Net.tv ? 16.5 : 18, hotW = long(m.buy, hs) + 44, noW = long(m.no, ls, 900) + 44, hotH = side ? 60 : narrow ? 76 : 52, both = hotW + 14 + noW;
    let base = side ? slot === 4 ? Math.min(.34 * W, 240) : Math.min(.3 * W, .58 * H) : slot === 4 ? Math.min(.7 * W, 260) : Math.min(.46 * W, .24 * H, 180), pic, w, h, room, title, oops, col, stacked;
    for (let n = 0; n < 8; n++, base *= .9) {
      pic = thing(m, base);
      if (side) { const wide = Math.min(640, W - 32) - 2 * pad - pic.w - 44; col = Math.min(wide, Math.max(both, pill, long(m.name, size), m.oops ? 300 : 0)); room = col; stacked = both > col; w = 2 * pad + pic.w + 44 + col; } else { stacked = narrow; w = stacked ? most : Math.min(most, Math.max(both, pill, long(m.name, size), pic.w) + 2 * pad); room = w - 2 * pad; }
      title = even(m.name, size, room); oops = m.oops ? even(m.oops, 17, room - 31, 800) : [];
      const th = title.length * 1.05 * size, oh = oops.length ? oops.length * 23 + 13 : 0, bh = stacked ? hotH + 66 : Math.max(hotH, 52), under = th + 12 + 42 + (oh && oh + 12) + 12 + bh;
      h = 2 * pad + (side ? Math.max(pic.h, under) : pic.h + 12 + under); Object.assign(at, { th, oh, bh });
      if (h <= H - 16) break;
    }
    const x = (W - w) / 2, y = Math.max(8, (H - h) / 2), mid = side ? x + pad + pic.w + 44 + col / 2 : W / 2; let v = y + pad + (side ? 0 : pic.h + 12);
    Object.assign(at, { card: [x, y, w, h], pic: { ...pic, x: side ? x + pad + pic.w / 2 : W / 2, y: y + pad }, title: { x: mid, y: v + at.th / 2, size, lines: title }, hot: { size: hs }, line: { size: ls } }); v += at.th + 12;
    at.deal = { x: mid, y: v + 21, w: Math.min(pill, room), k: Math.min(1, room / pill) }; v += 54; if (oops.length) { at.oops = { x: mid, y: v + at.oh / 2, lines: oops, h: at.oh }; v += at.oh + 12; }
    if (stacked) { spot(at, 'yes', mid - room / 2, v, room, hotH); spot(at, 'no', mid - room / 2, v + hotH + 14, room, 52); } else { const z = Math.min(1, (room - 14) / (hotW + noW)), a = hotW * z, b = noW * z; spot(at, 'yes', mid - (a + 14 + b) / 2, v, a, hotH); spot(at, 'no', mid - (a + 14 + b) / 2 + a + 14, v + (hotH - 52) / 2, b, 52); } return at;
  }
  function prize(m, W, H, at) {
    const side = H <= 480, ks = clamp(.07 * W, 26, 46), ns = clamp(.085 * W, 30, 54), kh = 1.1 * ks, yw = long(m.yes, 18, 900) + 48, nw = Math.max(101, long(m.no, 18, 900) + 48), how = '✓ ' + m.how;
    let base = side ? Math.min(.38 * W, .7 * H) : Math.min(.66 * W, .42 * H, 340), pic, area, room, name, said, told, stacked;
    for (let n = 0; n < 8; n++, base *= .9) {
      const rx = Math.min(.48 * W, .26 * H, base); pic = thing(m, base, m.thing.slot === 3 ? .26 * H : side ? .7 * H : .44 * H, rx, true); area = Math.max(base, pic.h); room = side ? W - base - 60 : W - 32;
      name = even(m.name, ns, room); said = even(how, 17, room, 800); stacked = yw + 14 + nw > room; told = name.length * 1.05 * ns + 8 + (m.tag ? 34 : 0) + said.length * 25 + 16 + (stacked ? 118 : 52);
      if ((side ? Math.max(area, kh + 10 + told) : kh + area + told + 20) <= H - (side ? 16 : 32)) break;
    }
    const row = stacked ? Math.max(yw, nw) : yw + 14 + nw, col = side ? Math.max(long(m.kick, ks), widest(name, ns), widest(said, 17, 800), row) : 0, left = (W - base - 28 - col) / 2, mid = side ? left + base + 28 + col / 2 : W / 2;
    let y = Math.max(8, (H - (side ? kh + 10 + told : kh + area + told + 20)) / 2);
    at.kick = { x: mid, y: y + kh / 2, size: fit(m.kick, ks, side ? col : W - 24) }; y += kh + 10;
    const cx = side ? left + base / 2 : W / 2, cy = side ? H / 2 : y + area / 2; at.thing = { x: cx, y: cy, w: base }; at.pic = { ...pic, x: cx, y: cy - pic.h / 2 }; spot(at, 'thing', cx - base / 2, cy - base / 2, base, base); if (!side) y += area + 10;
    at.rays = { x: side ? .27 * W : W / 2, y: H * (side ? .5 : .42) }; const top = y; at.name = { x: mid, y: y + name.length * .525 * ns, size: ns, lines: name }; y += name.length * 1.05 * ns + 8;
    if (m.tag) { at.tag = { x: mid, y: y + 13 }; y += 34; } at.how = { x: mid, y: y + said.length * 12.5, lines: said }; y += said.length * 25 + 16; at.told = { x: mid, y: (top + y + (stacked ? 118 : 52)) / 2 };
    if (stacked) { spot(at, 'yes', mid - row / 2, y, row, 52); spot(at, 'no', mid - row / 2, y + 66, row, 52); } else { spot(at, 'yes', mid - row / 2, y, yw, 52); spot(at, 'no', mid - row / 2 + yw + 14, y, nw, 52); } return at;
  }
  // A card at the foot of the screen: the word in felt letters over its edge, its board and the way to the next words beside what it means, which scrolls when it is long.
  const broken = (t, f, room) => t.replace(/« /g, '«\u00a0').split(' ').map(w => { if (P().measure(w, f) <= room) return w; let out = '', line = ''; for (const c of w) { if (P().measure(line + c + '-', f) > room) { out += line + '- '; line = ''; } line += c; } return out + line; }).join(' ');
  const told = (t, s, room, w) => wrap(broken(t, F(s, w), room), s, room, w);
  function meaning(m, W, H, at) {
    const k = m.tv ? Math.min(W / 960, H / 540) : 1, w = m.tv ? .66 * W : Math.min(640, W - 16), x = (W - w) / 2, pad = 22 * k, n = m.word.length, head = 38 * k, foot = 20 * k, gone = m.tv ? 0 : 38, most = H <= 500 ? H - 34 : Math.min(.56 * H, 520 * k), down = 8 + (window.Hall ? Hall.edges()[1] : 0);
    const lw = Math.min(38 * k, (w - 2 * pad - gone - 3 * k * (n - 1)) / n), mini = m.board ? W <= 350 ? 98 : 124 : 0, gap = W <= 350 ? 8 : 12, turn = m.turn && !m.tv, wide = Math.max(mini, turn ? 92 + gap : 0), tall = mini + (mini && turn ? 14 : 0) + (turn ? 48 : 0), x0 = x + pad + (wide && wide + 16), room = x + w - pad - x0;
    const size = (m.tv ? 18 : 16) * k, step = 1.4 * size, rows = []; let long1 = 0; const row = (h, r, after = 0) => { rows.push({ ...r, y: long1, h }); long1 += h + after; };
    if (m.say) row(told(m.say, size, room, 600).length * step, { lines: told(m.say, size, room, 600), soft: m.soft }, 8);
    if (m.site) { const s = fit(m.siteSay, 15, room - 28, 800); row(38, { more: 'site', text: m.siteSay, size: s, w: long(m.siteSay, s, 800) + 28 }, 6); }
    (m.entries || []).forEach((e, i) => {
      const hs = fit(e.name, 19 * k, room), nw = long(e.name, hs, 800), bs = fit(e.kind, 12.5 * k, room - 16 * k, 800), bw = long(e.kind, bs, 800) + 16 * k, under = nw + 7 * k + bw > room, many = e.senses.length > 1, ix = many ? 24 * k : 0;
      row((under ? 52 : 26) * k, { name: e.name, kind: e.kind, hs, bs, bw, bx: under ? 0 : nw + 7 * k, by: (under ? 39 : 13) * k }, 4 * k);
      e.senses.slice(0, e.open ? undefined : 2).forEach((s, j) => { const lines = told(s, size, room - ix, 600); row(lines.length * step, { lines, ix, no: many && j + 1 + '.' }, 4 * k); });
      if (e.senses.length > 2 && !e.open && !m.tv) row(36, { more: 'more' + i, text: m.moreSay, size: 15, w: long(m.moreSay, 15, 800) + 30 }, 4); long1 += 6 * k;
    });
    const see = most - head - foot, last = m.source && told(m.source, 12.5 * k, room, 600), lh = last ? last.length * 17 * k : 0;
    if (m.tv) while (rows.length > 1 && (long1 + lh > see || rows.at(-1).name)) long1 = rows.pop().y; // no one scrolls it from the sofa: what does not fit is left out
    if (last) row(lh, { lines: last, source: true }, 2);
    const h = head + Math.min(see, Math.max(tall, long1)) + foot, y = H - down - h, mid = x + (w - gone) / 2;
    Object.assign(at, { k, card: [x, y, w, h], letters: { x: mid, y, w: lw, h: 44 * k, gap: 3 * k, size: Math.min(26 * k, .78 * lw) }, list: { x: x0, y: y + head, w: room, h: Math.max(20, h - head - foot), long: long1, rows, size, step }, inner: {} });
    for (const r of rows) if (r.more) at.inner[r.more] = { x: 0, y: r.y, w: Math.min(room, Math.round(r.w)), h: r.h };
    if (!m.tv) spot(at, 'shut', x + w - 44, y - 20, 46, 46); if (mini) at.mini = { x: x + pad + (wide - mini) / 2, y: y + head, w: mini };
    if (turn) { const tx = x + pad + (wide - 92 - gap) / 2, ty = y + head + (mini && mini + 14); spot(at, 'before', tx, ty, 46, 44); spot(at, 'after', tx + 46 + gap, ty, 46, 44); } return at;
  }
  const layout = (m, W, H) => (added[m.kind]?.layout || { leave, offer, prize, meaning }[m.kind])(m, W, H, { spots: {} });

  /* ---------- What is painted ---------- */
  // Letters with their dark edge, as on the page: the edge first, the colour over it.
  function edged(g, text, x, y, size, color, edge) { g.save(); g.font = F(size); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const q = g.measureText('Hx'), base = y + (q.fontBoundingBoxAscent - q.fontBoundingBoxDescent) / 2; g.strokeStyle = OUT; g.lineWidth = edge * size; g.strokeText(text, x, base); g.fillStyle = color; g.fillText(text, x, base); g.restore(); }
  function build(S, m, at) {
    const root = S.root.box, day = Knit.day(), hits = new Map(), css = Knit.css, ink = css('--ink'), id = (...a) => 'win|' + a.map(v => typeof v === 'number' ? v.toFixed(1) : v).join('|') + '|' + day;
    const piece = (parent, name, x, y, w, h, paints, more = 8) => S.pic(parent, S.piece(id(name, w, h), [-w / 2 - more, -h / 2 - more, w + 2 * more, h + 2 * more], paints), x, y);
    const button = (parent, name, text, kind, size, ox = 0, oy = 0) => { const r = at.spots[name], b = S.button({ box: parent, ui: S.root.ui }, { ...r, x: r.x - ox, y: r.y - oy, text, kind, size: fit(text, size, r.w - 24, kind === 'hot' ? undefined : 900), el: document.createElement('button') }); let el = null; hits.set(name, { takes(e) { if (el !== e) { el = e; b.takes(e); } }, off: b.off }); };
    // A pale strip that lets the words be read, as on the page.
    const pill = (name, x, y, w, h, paints, tag) => piece(root, name + '|' + tag, x, y, w, h, g => { P().shape(g, -w / 2, -h / 2, w, h, 16); g.fillStyle = `color-mix(in srgb, ${css('--halo')} 80%, transparent)`; g.fill(); paints(g); });
    let reveal = null, list = null, more = null;
    if (added[m.kind]) { more = added[m.kind].build(S, m, at, { root, piece, button, hits }); list = more?.list; }
    else if (m.kind === 'meaning') list = meaningParts(S, m, at, { root, piece, button, hits });
    else if (at.card) { const [x, y, w, h] = at.card; S.pic(root, S.piece(id('card', w, h), [-30, -30, w + 60, h + 90], g => P().plate(g, w, h)), x, y); }
    if (m.kind === 'leave') {
      const t = at.title, w = widest(t.lines, t.size) + 1.7 * t.size, h = t.h;
      piece(root, 'asked|' + t.lines.join('/'), t.x, t.y, w, h, g => { g.rotate(-1.2 * Math.PI / 180); const X = -w / 2, Y = -h / 2, r = .42 * t.size; P().cloth(g, { w, h, r, c: '#fff4dc', e: '#c9a876', lip: .14 * t.size, drop: '#1b0f4466', felt: 220 }); P().seam(g, X, Y, w, h, r, '#e0527f', 2.5, 4.5); t.lines.forEach((l, i) => P().write(g, l, 0, (i - (t.lines.length - 1) / 2) * 1.05 * t.size, F(t.size), '#46308f')); }, 30);
      const q = at.text, qw = widest(q.lines, 18, 800), qh = q.lines.length * 24.5; piece(root, 'text|' + q.lines.join('/'), q.x, q.y, qw, qh, g => q.lines.forEach((l, i) => P().write(g, l, 0, (i - (q.lines.length - 1) / 2) * 24.5, F(18, 800), ink)));
      if (at.pet) S.cat(root, at.pet.x, at.pet.y, at.pet.w, { i: m.cat, look: m.look, mood: 'sad' });
      button(root, 'yes', m.stay, 'hot', at.hot.size); button(root, 'no', m.go, 'line', Net.tv ? 16.5 : 18);
    }
    if (m.kind === 'offer') {
      const t = at.title, tw = widest(t.lines, t.size), th = t.lines.length * 1.05 * t.size, d = at.deal;
      at.pic.draw(S, root, at.pic.x, at.pic.y);
      piece(root, 'asked|' + t.lines.join('/'), t.x, t.y, tw, th, g => t.lines.forEach((l, i) => P().write(g, l, 0, (i - (t.lines.length - 1) / 2) * 1.05 * t.size, F(t.size), ink)));
      pill('deal', d.x, d.y, d.w, 42, g => { g.scale(d.k, d.k); const a = long(m.before, 18, 800), p = long(m.price, 22.5), b = long(m.after, 18, 800), all = a + 6 + 28 + 5 + p + (m.after ? 6 + b : 0); let x = -all / 2; P().write(g, m.before, x, 0, F(18, 800), ink, { align: 'left' }); x += a + 6; g.drawImage(P().im('button'), x, -14, 28, 28); x += 33; P().write(g, m.price, x, 0, F(22.5), ink, { align: 'left' }); x += p + 6; if (m.after) P().write(g, m.after, x, 0, F(18, 800), ink, { align: 'left' }); }, [m.before, m.price, m.after].join());
      if (at.oops) { const o = at.oops, w = widest(o.lines, 17, 800) + 31; pill('oops', o.x, o.y, w, o.h, g => o.lines.forEach((l, i) => P().write(g, l, 0, (i - (o.lines.length - 1) / 2) * 23, F(17, 800), css('--hottext'))), o.lines.join('/')); }
      button(root, 'yes', m.buy, 'hot', at.hot.size); button(root, 'no', m.no, 'line', at.line.size);
    }
    if (m.kind === 'prize') reveal = prizeParts(S, m, at, { root, id, piece, button });
    S.draw();
    return { hits, show: more?.show, reveal: () => reveal?.(), busy(v) { hits.get('yes')?.off(v); }, page(box) { list?.(box); for (const e of box.querySelectorAll('[data-at]')) { const r = at.spots[e.dataset.at] || at.inner?.[e.dataset.at]; if (!r) continue; Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); const h = hits.get(e.dataset.at); h?.takes(e); if (e.disabled) h?.off(true); } } };
  }

  const WOOLS = ['#ff8ba0', '#ffbd63', '#ffe37a', '#72d3a4', '#6cc6ee', '#b79cf5'], SIGNS = { before: 'M40 13L21 32L40 51', after: 'M24 13L43 32L24 51', shut: 'M17 17L47 47M47 17L17 47' };
  // The meaning of a word. Gives what puts the box of the page that scrolls in its place.
  function meaningParts(S, m, at, { root, piece, button, hits }) {
    const day = Knit.day(), ink = day ? '#1d434d' : '#3b2c70', soft = day ? '#5b7078' : '#75668f', badge = day ? '#1f7f78' : '#46308f', { k, list: L, letters: t } = at, [x, y, w, h] = at.card, sheet = S.group(root), n = m.word.length;
    piece(sheet, 'meaning', x + w / 2, y + h / 2, w, h, g => { P().cloth(g, { w, h, r: 28 * k, c: '#fff4dc', e: '#c9a876', lip: 6 * k, drop: '#1b0f4466', rim: ['#fffaf0', 3 * k], felt: 220 * k }); P().seam(g, -w / 2, -h / 2, w, h, 28 * k, '#e0527f', 2 * k, 8 * k); }, 40);
    m.word.forEach((c, i) => { const wool = n > 6 ? WOOLS[i % 6] : { 4: '#72d3a4', 5: '#6cc6ee', 6: '#b79cf5' }[n] || '#ffe37a', up = c.toUpperCase(); piece(sheet, `mean|${up}|${wool}`, t.x + (i - (n - 1) / 2) * (t.w + t.gap), t.y, t.w, t.h, g => P().patch(g, up, 0, 0, t.w, t.h, t.size, wool, `color-mix(in oklab, ${wool} 65%, #6d5f4c)`, '#2d2350'), 12); });
    const real = (parent, name, r, o) => { const b = S.button({ box: parent, ui: S.root.ui }, { ...r, ...o, el: document.createElement('button') }); let el = null; hits.set(name, { takes(e) { if (el !== e) { el = e; b.takes(e); } }, off() {} }); };
    for (const name of ['shut', 'before', 'after']) if (at.spots[name]) real(sheet, name, at.spots[name], { kind: name === 'shut' ? 'shut' : 'turn', icon: `<path fill="none" stroke="${name === 'shut' ? '#8a2f22' : '#46308f'}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="${SIGNS[name]}"/>` });
    if (at.mini) { const { x, y, w } = at.mini, hold = S.group(sheet, x + w / 2, y + w / 2); hold.rotation = -2 * Math.PI / 180; S.board(hold, -w / 2, -w / 2, w, { n: m.board.size, letters: m.board.letters }).trace(m.board.path); }
    const clip = new PIXI.Graphics().rect(L.x - 4, L.y - 4, L.w + 8, L.h + 8).fill(0xffffff), view = S.group(sheet); sheet.addChild(clip); view.mask = clip;
    const fade = 30 * k, more = L.long > L.h + 4 && piece(sheet, 'fade', L.x + L.w / 2, L.y + L.h + 4 - fade / 2, L.w + 8, fade, g => { P().felt(g, -L.w / 2 - 4, -fade / 2, L.w + 8, fade, 0, '#fff4dc', 220 * k); g.globalCompositeOperation = 'destination-in'; const G = g.createLinearGradient(0, -fade / 2, 0, fade / 2); G.addColorStop(0, '#0000'); G.addColorStop(.8, '#000'); g.fillStyle = G; g.fillRect(-L.w / 2 - 4, -fade / 2, L.w + 8, fade); }, 0);
    if (m.fresh && !Fx.still.matches) S.frames(sheet, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); m.fresh = false;
    return box => {
      const el = box.querySelector('.senses').parentNode, roll = S.scroller({ box: view, ui: S.root.ui }, L.x, L.y, L.w, L.h, L.long, { el });
      L.rows.forEach((r, i) => roll.row(r.y, r.y + r.h, ({ box: o }) => {
        if (r.more) return real(o, r.more, at.inner[r.more], { kind: 'more', text: r.text, size: r.size });
        const text = r.lines?.join('/') || r.name + '|' + r.kind; piece(o, `row|${text}|${r.no || ''}|${r.source || r.soft || ''}`, L.w / 2, r.y + r.h / 2, L.w, r.h, g => {
          g.translate(-L.w / 2, -r.h / 2); if (r.name) { P().write(g, r.name, 0, 13 * k, F(r.hs, 800), ink, { align: 'left' }); P().shape(g, r.bx, r.by - 11 * k, r.bw, 22 * k, 8 * k); g.fillStyle = badge; g.fill(); return P().write(g, r.kind, r.bx + r.bw / 2, r.by - .5 * k, F(r.bs, 800), '#fff4dc'); }
          const s = r.source ? 12.5 * k : L.size, step = r.h / r.lines.length; if (r.no) P().write(g, r.no, 19 * k, step / 2, F(.95 * s), '#c22d62', { align: 'right' }); r.lines.forEach((l, j) => P().write(g, l, r.ix || 0, (j + .5) * step, F(s, 600), r.source || r.soft ? soft : ink, { align: 'left' }));
        }, 6);
      })); roll.all(); const seen = () => { if (more && !more.destroyed) { more.visible = el.scrollTop < L.long - L.h - 4; S.draw(); } }; el.onscroll = seen; if (m.top) { el.scrollTop = m.top; roll.see(); } seen();
    };
  }

  // A prize: the rays, the lock that shakes, and what it hides. Gives back what opens it.
  function prizeParts(S, m, at, { root, id, piece, button }) {
    const { W, H } = S, R = .653 * Math.max(W, H), q = Math.max(1, 2 * R * S.k / 1400), r = R / q, ray = ['#b9a6e8', '#7fb6f5', '#ffcf4f'][m.tier || 0], calm = Fx.still.matches;
    const rays = S.pic(root, S.piece(id('rays', r, ray), [-r, -r, 2 * r, 2 * r], g => { g.fillStyle = ray; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, (i * 18 - 90) * Math.PI / 180, (i * 18 - 81) * Math.PI / 180); g.closePath(); g.fill(); } g.globalCompositeOperation = 'destination-in'; const G = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [t, c] of [[0, '#000'], [.143, '#000'], [.43, '#0006'], [1, '#0000']]) G.addColorStop(t, c); g.fillStyle = G; g.fillRect(-r, -r, 2 * r, 2 * r); }), at.rays.x, at.rays.y); rays.scale.set(q); rays.alpha = 0;
    const k = at.kick, kw = long(m.kick, k.size) + k.size, kick = piece(root, 'kick|' + m.kick, k.x, k.y, kw, 1.4 * k.size, g => edged(g, m.kick, 0, 0, k.size, '#ffdf5e', .16), 12);
    const shown = S.group(root, at.thing.x, at.thing.y); at.pic.draw(S, shown, at.pic.x - at.thing.x, at.pic.y - at.thing.y);
    const d = .72 * at.thing.w, lock = S.group(root, at.thing.x, at.thing.y), z = d / 60; let shackle = null;
    if (m.bought) piece(lock, 'woollock', 0, 0, d, d, g => P().shadow(g, '#0007', 10, 14, () => g.drawImage(P().im('button'), -d / 2, -d / 2, d, d)), 30);
    else {
      const parts = [...P().read(Art.lock(m.tier || 0)).firstElementChild.children], loop = parts.find(n => n.classList.contains('shackle'));
      shackle = S.pic(lock, S.piece(id('shackle', d), [-30 * z, -28 * z, 36 * z, 32 * z], g => { g.translate(-42 * z, -28 * z); P().art([loop], z).paint(g); }), 12 * z, -2 * z);
      piece(lock, 'lock|' + m.tier, 0, 0, d, d, g => { g.translate(-30 * z, -30 * z); P().shadow(g, '#0007', 10, 14, () => { P().shape(g, 9 * z, 28 * z, 42 * z, 30 * z, 9 * z); g.fillStyle = '#2a1c4d'; g.fill(); }); P().art(parts.filter(n => n !== loop), z).paint(g); }, 30);
    }
    // The words and buttons under it, all as one.
    const told = S.group(root, at.told.x, at.told.y), ox = at.told.x, oy = at.told.y, words = (t, size, h, paints, name) => { const w = widest(t.lines, size, 800) * 1.15 + size; return piece(told, name + '|' + t.lines.join('/'), t.x - ox, t.y - oy, w, h, paints, 12); };
    words(at.name, at.name.size, at.name.lines.length * 1.05 * at.name.size, g => at.name.lines.forEach((l, i) => edged(g, l, 0, (i - (at.name.lines.length - 1) / 2) * 1.05 * at.name.size, at.name.size, '#fff6e4', .14)), 'named');
    if (at.tag) { const t = m.tag.toUpperCase(), w = long(t, 14, 800) + t.length * .84 + 24; piece(told, 'rare|' + t + m.tier, at.tag.x - ox, at.tag.y - oy, w, 26, g => { P().shape(g, -w / 2, -13, w, 26, 11); const G = g.createLinearGradient(-w / 2, 0, w / 2, 0); for (const [v, c] of [[0, '#ffd45c'], [.5, '#ffb0d0'], [1, '#c3b5f2']]) G.addColorStop(v, c); g.fillStyle = m.tier > 1 ? G : '#cfe0ff'; g.fill(); g.letterSpacing = '0.84px'; P().write(g, t, 0, 0, F(14, 800), m.tier > 1 ? '#4a2560' : '#26407c'); }); }
    words(at.how, 17, at.how.lines.length * 25, g => at.how.lines.forEach((l, i) => P().write(g, l, 0, (i - (at.how.lines.length - 1) / 2) * 25, F(17, 800), '#fff6e4')), 'how');
    button(told, 'yes', m.yes, 'line', 18, ox, oy); button(told, 'no', m.no, 'line', 18, ox, oy);
    shown.visible = told.visible = false;
    const show = () => { shown.visible = told.visible = true; rays.alpha = .5; S.frames(rays, [{ transform: 'none' }, { transform: 'rotate(360deg)' }], { duration: 26000, iterations: Infinity }); if (shackle) { shackle.y -= 7 * z; shackle.rotation = 26 * Math.PI / 180; } };
    if (m.open) { show(); lock.visible = false; kick.alpha = 0; return null; }
    const turn = (v, offset) => ({ transform: v ? `rotate(${v}deg)` : 'none', offset, easing: 'ease' }), size = (v, offset, opacity) => ({ transform: `scale(${v})`, offset, opacity, easing: 'ease' });
    if (!calm) S.frames(lock, [size(.3, 0, 0), size(1, .1, 1), turn(0, .12), turn(-11, .15), turn(11, .19), turn(0, .22), turn(0, .42), turn(-11, .45), turn(11, .49), turn(0, .52), turn(0, .7), turn(-11, .73), turn(11, .77), turn(0, .8), size(.9, .88), size(1.12, 1, 1)], { duration: 1350, delay: m.since - performance.now() }).onfinish = () => lock.scale.set(1.12);
    return () => {
      if (rays.destroyed) return; show(); S.to(kick, { alpha: 0 }, 300, { ease: 'soft' });
      if (calm) lock.visible = false; else { S.frames(lock, [size(1.12, 0, 1), size(2, 1, 0)], { duration: 400 }).onfinish = () => { lock.visible = false; }; shown.alpha = told.alpha = 0; S.frames(shown, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], UP); S.frames(told, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 450, easing: 'cubic-bezier(.3,1.5,.5,1)' }); }
      S.draw();
    };
  }

  // had: the stage that is there; it goes into this window, and is opened again only if the screen has changed its size.
  async function open(box, m, { had, still, lost }) {
    await Knit.load(); await Knit.need(...files(m)); await document.fonts.ready; if (!still()) return null;
    const W = innerWidth, H = innerHeight;
    if (had && had.S.W === W && had.S.H === H && !had.S.lost()) { had.S.clear(); box.prepend(had.holder); return Object.assign(had, build(had.S, m, had.at = layout(m, W, H))); }
    const holder = Object.assign(document.createElement('div'), { className: 'winstage' }); holder.style.cssText = `width:${W}px;height:${H}px`; if (had) holder.style.visibility = 'hidden'; box.prepend(holder); let S; try { S = await Knit.open(holder, { lost, own: true }); } catch (e) { holder.remove(); throw e; }
    if (!still()) { S.end(); holder.remove(); return null; } const me = { S, holder, at: layout(m, W, H), end() { S.end(); holder.remove(); } }; try { Object.assign(me, build(S, m, me.at)); } catch (e) { me.end(); throw e; } /* or each try would leave a stage open */ had?.end(); holder.style.visibility = ''; return me;
  }
  return { open, layout, add(kinds, of) { for (const k of kinds) added[k] = of; } };
})();
window.Windows = Windows;
