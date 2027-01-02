// What appears over a page, drawn on the stage of the windows (windows.js): the message at the foot (buttons paid by a daily puzzle, new accessories, a new
// version), a phone's list of what can be shown off and the card of someone who does, and on the big screen the cards of brag.js. closet.js, start.js and brag.js
// say what there is to show and keep the real elements; `layout` says where everything goes, in page units of the screen.
//   m: { kind: 'earned', title, say, paid | icons: [{ id, tier }] }
//      { kind: 'fresh', tv, title, say }
//      { kind: 'brag', title, done, none: said when there is nothing, feats: [[value, label]] }
//      { kind: 'dare', cat, look, title, say, value, go }
//      { kind: 'card', cat, look, crown, mood, name, say, value, word: it is a word, line }
//      { kind: 'side', title, line, all: [{ pid, cat, look, crown, mood, name, value: what is written, v: the number, place }], join: who comes, was: the m before }
//   The box of a bragcard has the dark behind it; the others let the page be seen and touched around them.
(() => {
  const P = () => Knit.paint, F = (s, w) => P().font(s, w), long = (t, s, w) => P().measure(t, F(s, w)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), EASE = 'cubic-bezier(.3,1.6,.5,1)', calm = () => Fx.still.matches;
  // Lines no wider than the room, as the page cuts them: at a space or after a hyphen, and a word too long anywhere.
  const flow = (t, s, room, w) => {
    const out = []; let line = '';
    for (const bit of String(t).replace(/ ([?!:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').split(/(?<=-)| /)) {
      const next = !line || line.endsWith('-') ? line + bit : line + ' ' + bit; if (line && long(next, s, w) <= room) { line = next; continue; } if (line) out.push(line); line = bit;
      while (line.length > 1 && long(line, s, w) > room) { let n = line.length - 1; while (n > 1 && long(line.slice(0, n), s, w) > room) n--; out.push(line.slice(0, n)); line = line.slice(n); }
    }
    if (line) out.push(line); return out;
  };
  const widest = (lines, s, w) => Math.max(0, ...lines.map(l => long(l, s, w))), view = markup => markup.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number);
  const spot = (at, n, x, y, w, h) => { at.spots[n] = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; };
  // Lines of text one under the other, from `top`.
  const text = (g, lines, x, top, step, f, color, align) => lines.forEach((l, i) => P().write(g, l, x, top + (i + .5) * step, f, color, { align }));
  // A flat slip of paper with its edge under it, around its middle.
  const slip = (g, w, h, r, c, lip, edge, [shade, dy, blur]) => { P().shadow(g, shade, dy, blur, () => { P().shape(g, -w / 2, -h / 2 + lip, w, h, r); g.fillStyle = edge; g.fill(); }); P().shape(g, -w / 2, -h / 2 + lip, w, h, r); g.fillStyle = edge; g.fill(); P().shape(g, -w / 2, -h / 2, w, h, r); g.fillStyle = c; g.fill(); };
  const insets = () => window.Hall ? Hall.edges() : [0, 0];
  const foot = () => document.body.classList.contains('tabbed') ? 88 : Math.max(18, insets()[1]);

  const files = m => ['felt', 'stitch', 'button', ...(m.kind === 'side' ? ['rim', 'foot', 'band', 'spool-gold', 'spool-silver', 'spool-bronze'] : []), ...Knit.sheetsIn(
    m.kind === 'earned' ? (m.icons || []).map(x => Art.wearIcon(x.id)).join('') : m.kind === 'fresh' ? Art.icon('star') : m.kind === 'dare' ? Art.head(m.cat, 'love', m.look) : m.kind === 'card' ? Art.cat(m.cat, m.mood, m.crown, m.look) : m.kind === 'side' ? m.all.map(x => Art.cat(x.cat, 'love', x.crown, x.look)).join('') : '')];

  /* ---------- Where everything goes ---------- */
  function earned(m, W, H, at) {
    const ts = 19, n = m.icons?.length || 0, most = W - 20, word = (t, s, w) => Math.max(...t.replace(/ ([?!:»])/g, '\u00a0$1').split(' ').map(b => long(b, s, w))); // on a narrow phone the padlocks stand closer, so that no word is cut
    const step = n ? clamp((most - 34 - Math.max(word(m.title, ts), word(m.say, 17, 800))) / n, 40, 64) : 0, slot = Math.min(52, step - 4), lead = m.paid ? 14 + 46 + 12 : 14 + n * step, want = Math.max(long(m.title, ts), long(m.say, 17, 800)), w = Math.min(most, Math.ceil(lead + want + 20)), room = w - lead - 20;
    const title = flow(m.title, ts, room), say = flow(m.say, 17, room, 800), th = title.length * 1.1 * ts + say.length * 24.65, h = Math.ceil(20 + Math.max(46, th)), x = (W - w) / 2, y = H - foot() - h;
    Object.assign(at, { box: [x, y, w, h], title, say, text: { x: x + lead, w: room, h: th }, icons: Array.from({ length: n }, (_, i) => ({ x: x + 14 + i * step + slot / 2, y: y + h / 2, w: slot })) }); spot(at, 'go', x, y, w, h); return at;
  }
  function fresh(m, W, H, at) {
    const tv = m.tv, i = tv ? 24 : 38, gap = tv ? 7 : 12, left = tv ? 9 : 12, right = tv ? 14 : 18, ts = tv ? 15 : 18, ss = tv ? 14 : 15, lead = left + i + gap;
    if (tv) { const tw = long(m.title, ts), w = Math.min(W - 28, Math.ceil(lead + tw + 7 + long(m.say, ss, 700) + right)), h = 44; Object.assign(at, { box: [24, 12, w, h], icon: { x: 24 + left + i / 2, y: 12 + h / 2, w: i }, title: [m.title], say: [m.say], text: { x: 24 + lead, w: w - lead - right, line: tw + 7 } }); spot(at, 'go', 24, 12, w, h); return at; }
    const w = Math.min(W - 28, Math.ceil(lead + Math.max(long(m.title, ts), long(m.say, ss, 700)) + right)), room = w - lead - right, title = flow(m.title, ts, room), say = flow(m.say, ss, room, 700), th = title.length * 21.6 + say.length * 21.75, h = Math.ceil(Math.max(i, th) + 18), x = (W - w) / 2, y = H - foot() - h;
    Object.assign(at, { box: [x, y, w, h], icon: { x: x + left + i / 2, y: y + h / 2, w: i }, title, say, text: { x: x + lead, w: room, h: th } }); spot(at, 'go', x, y, w, h); return at;
  }
  function brag(m, W, H, at) {
    const w = Math.min(560, W - 20), pad = clamp(.022 * W, 18, 28), inner = w - 2 * pad, hs = clamp(.03 * W, 25, 36), dw = Math.ceil(long(m.done, 18, 900) + 44), head = flow(m.title, hs, inner - 14 - dw), bar = Math.max(52, head.length * 1.05 * hs);
    const cw = (inner - 9) / 2, feats = m.feats.map(([value, label]) => ({ value: flow(value, 25, cw - 16), label: flow(label, 17, cw - 16, 700) })), none = m.none ? flow(m.none, 17, inner, 600) : null, places = {};
    let y = 0; for (let i = 0; i < feats.length; i += 2) {
      const pair = feats.slice(i, i + 2), own = f => 24 + f.value.length * 27.5 + 2 + f.label.length * 20.4, rh = 2 * Math.ceil(Math.max(...pair.map(own)) / 2); // even, so that a card's middle falls on a whole point and its words stay sharp
      pair.forEach((f, j) => { const more = (rh - own(f)) / 2; f.y = 12; f.ly = 14 + f.value.length * 27.5 + more; places['f' + (i + j)] = { x: Math.round(j * (cw + 9)), y: Math.round(y), w: 2 * Math.floor(cw / 2), h: rh }; }); y += rh + 9;
    }
    const inside = none ? Math.ceil(none.length * 24.65) : Math.max(0, y - 9), h = Math.min(.82 * H, 2 * pad + bar + inside), x = (W - w) / 2, top = H - 10 - h;
    Object.assign(at, { panel: [x, top, w, h], head: { x: x + pad, y: top + pad, lines: head, size: hs, h: bar }, list: { x: x + pad, y: top + pad + bar, w: inner, h: h - 2 * pad - bar, long: inside }, feats, none, inner: places }); spot(at, 'card', x, top, w, h); spot(at, 'done', x + w - pad - dw, top + pad + (bar - 52) / 2, dw, 52); return at;
  }
  function dare(m, W, H, at) {
    const w = Math.min(440, W - 24), x = (W - w) / 2, top = 62 + insets()[0], room = w - 32, [, , vw, vh] = view(Art.head(m.cat, 'love', m.look)), face = 64 * vh / vw;
    const need = Math.max(...[[m.title, 900, 17], [m.say, 600, 15]].flatMap(([t, f, s]) => t.split(/(?<=-)| /).map(b => long(b, s, f)))), want = Math.min(long(m.value, 26), .42 * W), most = room - 64 - 20 - need;
    const col = Math.max(60, Math.min(want, most)), vs = want > col ? Math.max(18, 26 * col / want) : 26, value = flow(m.value, vs, col + 1), vcol = widest(value, vs), pw = room - 64 - 20 - vcol, title = flow(m.title, 17, pw, 900), say = flow(m.say, 15, pw, 600);
    const ph = title.length * 21.25 + say.length * 18.75, sh = value.length * 1.1 * vs, row = Math.max(face, ph, sh), h = Math.ceil(12 + row + 10 + 54 + 16);
    Object.assign(at, { box: [x, top, w, h], face: { x: x + 48, y: top + 12 + row / 2 }, said: { x: x + 90, y: top + 12 + (row - ph) / 2, w: pw, title, say }, value: { x: x + w - 16, y: top + 12 + (row - sh) / 2, lines: value, size: vs, w: vcol, h: sh } }); spot(at, 'card', x, top, w, h); spot(at, 'go', x + 16, top + 12 + row + 10, room, 54); return at;
  }
  function card(m, W, H, at) {
    const tall = W <= 760, cw = tall ? .52 * W : Math.min(.34 * W, .54 * H), [vx, vy, vw, vh] = view(Art.cat(m.cat, m.mood, m.crown, m.look)), ch = cw * vh / vw, u = cw / vw;
    const vs = m.word ? Math.min(64.6, .07 * W) : Math.min(108.8, .12 * W), value = m.word ? m.value.toUpperCase() : m.value, want = Math.max(long(m.name, 40.8), long(m.say, 22.95, 600), long(value, vs), long(m.line, 22.95, 800)) + 81.6;
    const least = Math.min(.42 * W, 408), w = Math.ceil(Math.max(least, Math.min(want, (tall ? .9 : .52) * W))), room = w - 81.6, name = flow(m.name, 40.8, room), say = flow(m.say, 22.95, room, 600), big = flow(value, vs, room), line = flow(m.line, 22.95, room, 800);
    const parts = [[name, 40.8, 1.1], [say, 22.95, 1.45, 600], [big, vs, 1.1], [line, 22.95, 1.45, 800]], h = Math.ceil(47.6 + 3 * 3.4 + parts.reduce((n, [l, s, k]) => n + l.length * s * k, 0));
    let cx, cy, x, y; if (tall) { const more = (H - (ch - 34) - h) / 2; cx = W / 2 - cw / 2; cy = more / 2; x = (W - w) / 2; y = ch - 34 + more * 1.5; } else { cx = (W - cw + 25.5 - w) / 2; cy = (H - ch) / 2; x = cx + cw - 25.5; y = (H - h) / 2; }
    let v = y + 23.8; for (const p of parts) { p.y = v - y - h / 2; v += p[0].length * p[1] * p[2] + 3.4; }
    // The companion: its box on the page, and where knit.js holds it (the feet of a drawing 120 wide).
    Object.assign(at, { panel: [x, y, w, h], parts, pet: { x: cx, y: cy, w: cw, h: ch, feet: [cx + (60 - vx) * u, cy + (138 - vy) * u, 120 * u] }, feat: { x: x + w / 2, y: y + h / 2 + parts[2].y + big.length * vs * .55 } }); return at;
  }
  function side(m, W, H, at) {
    const tall = H > W, u = tall ? Math.min(W / 540, H / 700) : Math.min(W / 960, H / 540), n = m.all.length, room = tall ? 500 : 900, space = n < 3 ? 80 : n < 5 ? 24 : 10, w = Math.min(n < 3 ? 210 : 180, (room - space * (n - 1)) / n), cw = Math.min(n < 3 ? 165 : 130, w * .92);
    const size = (t, most, wide) => Math.max(9, Math.min(most, w * wide / (Math.max(1, t.length) * .54))), big = Math.min(...m.all.map(x => size(x.value, n < 3 ? 54 : 42, .82))), best = Math.max(...m.all.map(x => x.v)); // one size for all: a long word is not to look smaller than a short one
    const title = flow(m.title, 40 * u, W - 16 * u), line = flow(m.line, 21 * u, W - 16 * u, 800), ty = 18 * u, ly = ty + title.length * 44 * u, floor = H - 14 * u, all = n * w * u + (n - 1) * space * u;
    const cols = m.all.map((x, i) => {
      const wide = w * u, high = Math.round(112 + 104 * x.v / best) * u, left = (W - all) / 2 + i * (w + space) * u, top = floor - high, [vx, vy, vw, vh] = view(Art.cat(x.cat, x.mood, x.crown, x.look)), z = cw * u / Math.max(vw, vh), bx = left + (wide - vw * z) / 2, by = top + 14 * u - cw * u + (cw * u - vh * z) / 2;
      const es = size(x.name, 21, .8) * u, bs = big * u, block = bs + 6 * u + es + 16 * u, v = top + (high - block) / 2;
      return { ...x, x: left + wide / 2, w: wide, top, h: high, feet: [bx + (60 - vx) * z, by + (138 - vy) * z, 120 * z], mid: [left + wide / 2, by + vh * z / 2], bs, es, by: v + bs / 2, ey: v + bs + 6 * u, eh: es + 16 * u, pet: top + 14 * u - cw * u };
    });
    Object.assign(at, { u, floor, title: { y: ty, lines: title }, line: { y: ly, lines: line }, cols }); return at;
  }
  const layout = (m, W, H, at) => ({ earned, fresh, brag, dare, card, side })[m.kind](m, W, H, at);

  /* ---------- What is painted ---------- */
  function rays(S, root, piece, color) {
    const { W, H } = S, R = .745 * Math.max(W, H), q = Math.max(1, 2 * R * S.k / 1400), r = R / q;
    piece(root, 'rays|' + color, 0, 0, 2 * r, 2 * r, g => { g.fillStyle = color; for (let i = 0; i < 15; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, (i * 24 - 90) * Math.PI / 180, (i * 24 - 78) * Math.PI / 180); g.closePath(); g.fill(); } g.globalCompositeOperation = 'destination-in'; const G = g.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, '#000'); G.addColorStop(1, '#0000'); g.fillStyle = G; g.fillRect(-r, -r, 2 * r, 2 * r); }, 2);
    const o = root.children.at(-1); o.position.set(W / 2, H / 2); o.scale.set(q); o.alpha = .3;
  }
  // A companion in a group of its own, held where the page held it while it grew (95% down its box).
  function pet(S, parent, at, [x, y, w], o) { const hold = S.group(parent, at[0], at[1]); return { hold, cat: S.cat(hold, x - at[0], y - at[1], w, { ...o, moods: ['happy', 'love', 'angry', 'sad', 'laugh'] }) }; }
  const feel = (cat, m, ms) => { cat.feel(m, ms); m === 'angry' ? cat.jolt() : m === 'sad' ? cat.sink() : cat.hop(cat.w * .13); };
  const SPARKS = ['#ffdf5e', '#fff6c4'], first = m => { const yes = !m.seen; m.seen = true; return yes; }; // what comes in does so once, not each time it is drawn again

  function build(S, m, at, { root, piece, button, hits }) {
    const css = Knit.css, day = Knit.day(), ink = css('--ink'), come = first(m);
    // Something to press that the drawing shows by a ring when the keyboard chooses it, and shrinks a little under a finger.
    const press = (name, o, w, h, r) => { let ring = null; hits.set(name, S.hand(o, (lit, down) => { if (lit && !ring) piece(ring = S.group(o), `ring|${w}|${h}`, 0, 0, w + 12, h + 12, g => { P().shape(g, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, r + 3); g.strokeStyle = '#ffd45c'; g.lineWidth = 4; g.stroke(); }); if (ring) ring.visible = lit; o.scale.set(down ? .97 : 1); })); };
    const sheet = (name, [x, y, w, h], paints, more = 60) => { const o = S.group(root, x + w / 2, y + h / 2); piece(o, name, 0, 0, w, h, paints, more); return o; };

    if (m.kind === 'earned') {
      const [x, y, w, h] = at.box, t = at.text, cream = css('--cream'), card = sheet(`earned|${cream}`, at.box, g => slip(g, w, h, 22, cream, 6, css('--lip'), ['#0004', 14, 30]));
      if (m.paid) piece(card, 'woolbutton', 14 + 23 - w / 2, 0, 46, 46, g => g.drawImage(P().im('button'), -23, -23, 46, 46), 2);
      const words = sheet(`what|${at.title.join('/')}|${at.say.join('/')}|${ink}`, [t.x, y + (h - t.h) / 2, t.w, t.h], g => { text(g, at.title, -t.w / 2, -t.h / 2, 20.9, F(19), ink, 'left'); text(g, at.say, -t.w / 2, -t.h / 2 + at.title.length * 20.9, 24.65, F(17, 800), ink, 'left'); }, 6);
      if (come && !calm()) { words.alpha = 0; S.frames(words, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1000, easing: 'ease' }); }
      // Each padlock shakes, opens and gives way to what it hid.
      (m.icons || []).forEach((one, i) => {
        const a = at.icons[i], markup = Art.wearIcon(one.id), [, , vw, vh] = view(markup), fig = P().figure(markup, Math.min(a.w, 46 * vw / vh)), hid = S.group(root, a.x, a.y);
        piece(hid, 'wear|' + one.id, 0, 0, fig.w, fig.h, g => fig.paint(g, 0, 0), 4);
        if (!come || calm()) return; hid.alpha = 0; S.frames(hid, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, delay: 920, easing: 'cubic-bezier(.3,1.7,.5,1)' });
        const lock = S.group(root, a.x, a.y), z = 46 / 60, parts = [...P().read(Art.lock(one.tier || 0)).firstElementChild.children], loop = parts.find(n => n.classList.contains('shackle')), shackle = S.group(lock, 12 * z, -2 * z);
        S.pic(shackle, S.piece(`win|loop|${day}`, [-30 * z, -28 * z, 36 * z, 32 * z], g => { g.translate(-42 * z, -28 * z); P().art([loop], z).paint(g); }));
        piece(lock, 'padlock|' + one.tier, 0, 0, 46, 46, g => { g.translate(-30 * z, -30 * z); P().art(parts.filter(n => n !== loop), z).paint(g); }, 6);
        const k = (offset, turn, size = 1, opacity = 1) => ({ offset, opacity, transform: `rotate(${turn}deg) scale(${size})`, easing: 'ease' });
        S.frames(lock, [k(0, 0), k(.12, -9), k(.24, 9), k(.36, -9), k(.48, 9), k(.58, 0), k(.78, 0, 1.2), k(1, 0, 1.7, 0)], { duration: 1150 }).onfinish = () => { lock.visible = false; };
        S.frames(shackle, [{ transform: 'none', offset: 0 }, { transform: 'none', offset: .56, easing: 'ease' }, { transform: `translate(0px, ${-6 * z}px) rotate(24deg)`, offset: .72 }, { transform: `translate(0px, ${-6 * z}px) rotate(24deg)`, offset: 1 }], { duration: 1150 }).onfinish = () => { shackle.position.set(12 * z, -8 * z); shackle.rotation = 24 * Math.PI / 180; };
      });
      press('go', card, w, h, 22);
    }
    if (m.kind === 'fresh') {
      const [, , w, h] = at.box, t = at.text, i = at.icon, r = m.tv ? 14 : 20, card = sheet('freshcard', at.box, g => slip(g, w, h, r, '#fff3dc', 5, '#b79a78', ['#0006', 12, 24])), star = P().figure(Art.icon('star'), i.w);
      piece(card, 'star', i.x - (at.box[0] + w / 2), 0, i.w, i.w, g => star.paint(g, 0, 0), 4);
      piece(card, `news|${at.title.join('/')}|${at.say.join('/')}`, t.x + t.w / 2 - (at.box[0] + w / 2), 0, t.w, h, g => {
        g.translate(-t.w / 2, 0); if (m.tv) { P().write(g, m.title, 0, 0, F(15), '#35205e', { align: 'left' }); return P().write(g, m.say, t.line, 0, F(14, 700), '#35205e', { align: 'left' }); }
        text(g, at.title, 0, -t.h / 2, 21.6, F(18), '#35205e', 'left'); text(g, at.say, 0, -t.h / 2 + at.title.length * 21.6, 21.75, F(15, 700), '#35205e', 'left');
      }, 6);
      press('go', card, w, h, r);
    }
    if (m.kind === 'brag') {
      const [x, y, w, h] = at.panel, q = at.head, L = at.list, hot = css('--hottext'), tint = css('--tint');
      S.pic(root, S.piece(`win|bragpanel|${w.toFixed(1)}|${h.toFixed(1)}|${day}`, [-30, -30, w + 60, h + 90], g => P().plate(g, w, h)), x, y);
      const hw = widest(q.lines, q.size); sheet(`braghead|${q.lines.join('/')}|${ink}`, [q.x, q.y, hw, q.h], g => text(g, q.lines, -hw / 2, -q.lines.length * .525 * q.size, 1.05 * q.size, F(q.size), ink, 'left'), 8);
      const sheetOf = S.group(root), clip = new PIXI.Graphics().rect(L.x - 6, L.y, L.w + 12, L.h + 2).fill(0xffffff); sheetOf.addChild(clip); sheetOf.mask = clip;
      button(root, 'done', m.done, 'line', 18); // after the list: its edge lies over the first cards
      if (at.none) piece(sheetOf, `nothing|${at.none.join('/')}|${ink}`, L.x + L.w / 2, L.y + L.long / 2, L.w, L.long, g => text(g, at.none, -L.w / 2, -L.long / 2, 24.65, F(17, 600), ink, 'left'), 6);
      return { list(box) {
        const el = box.querySelector('.scroller'), roll = S.scroller({ box: sheetOf, ui: S.root.ui }, L.x, L.y, L.w, L.h, L.long, { el });
        at.feats.forEach((f, i) => { const r = at.inner['f' + i]; roll.row(r.y, r.y + r.h, ({ box: o }) => {
          const hold = S.group(o, r.x + r.w / 2, r.y + r.h / 2);
          piece(hold, `feat|${f.value.join('/')}|${f.label.join('/')}|${tint}|${hot}|${ink}`, 0, 0, r.w, r.h, g => { P().shape(g, -r.w / 2, -r.h / 2, r.w, r.h, 16); g.fillStyle = tint; g.fill(); text(g, f.value, 0, -r.h / 2 + f.y, 27.5, F(25), hot); text(g, f.label, 0, -r.h / 2 + f.ly, 20.4, F(17, 700), ink); }, 2);
          press('f' + i, hold, r.w, r.h, 16);
        }); });
        roll.all(); if (m.top) el.scrollTop = m.top; roll.see(); el.onscroll = () => { m.top = el.scrollTop; };
      } };
    }
    if (m.kind === 'dare') {
      const [x, y, w, h] = at.box, said = at.said, v = at.value, fig = P().figure(Art.head(m.cat, 'love', m.look), 64, 'love'), all = S.group(root);
      const card = S.group(all, x + w / 2, y + h / 2); piece(card, 'darecard', 0, 0, w, h, g => slip(g, w, h, 22, '#fff8ea', 5, '#cdb48f', ['#0007', 12, 28]), 60);
      piece(all, `dareface|${m.cat}|${m.look || ''}`, at.face.x, at.face.y, fig.w, fig.h, g => fig.paint(g, 0, 0), 12);
      const ph = said.title.length * 21.25 + said.say.length * 18.75;
      piece(all, `dared|${said.title.join('/')}|${said.say.join('/')}`, said.x + said.w / 2, said.y + ph / 2, said.w, ph, g => { text(g, said.title, -said.w / 2, -ph / 2, 21.25, F(17, 900), '#3b2a6b', 'left'); text(g, said.say, -said.w / 2, -ph / 2 + said.title.length * 21.25, 18.75, F(15, 600), '#3b2a6b', 'left'); }, 6);
      piece(all, `feat|${v.lines.join('/')}`, v.x - v.w / 2, v.y + v.h / 2, v.w, v.h, g => text(g, v.lines, v.w / 2, -v.h / 2, 1.1 * v.size, F(v.size), '#c2255c', 'right'), 8);
      button(all, 'go', m.go, 'hot', 22);
      if (come) S.frames(all, [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease' });
    }
    if (m.kind === 'card') {
      const [x, y, w, h] = at.panel, p = at.pet, colors = [...SPARKS, Art.at(m.cat).scarf], hot = css('--hottext');
      S.ready({ kinds: ['star', 'pom'], colors }); rays(S, root, piece, Art.at(m.cat).scarf);
      sheet(`bragged|${at.parts.map(q => q[0].join('/')).join('|')}|${ink}|${hot}`, at.panel, g => { g.translate(-w / 2, -h / 2); P().plate(g, w, h); g.translate(w / 2, h / 2); at.parts.forEach(({ 0: lines, 1: s, 2: k, 3: weight, y }, i) => text(g, lines, 0, y, s * k, F(s, weight), i === 2 ? hot : ink)); });
      const one = pet(S, root, [p.x + p.w / 2, p.y + .95 * p.h], p.feet, { i: m.cat, look: m.look, wins: m.crown || 0, mood: m.mood });
      if (come) S.frames(one.hold, [{ transform: 'translateY(60%) scale(.5)' }, { transform: 'translateY(-14%) scale(1.08)' }, { transform: 'none' }], { duration: 700, easing: EASE }, [p.w, p.h]);
      return { show: { feel: (pid, mood, ms) => feel(one.cat, mood, ms), burst: () => S.burst(at.feat.x, at.feat.y, 26, colors, ['star', 'pom'], 1.1) } };
    }
    if (m.kind === 'side') {
      const u = at.u, cats = {}, was = m.was?.cols, gold = { 1: 4, 2: 5 };
      S.ready({ kinds: ['star', 'pom'], colors: [...SPARKS, ...m.all.map(x => Art.at(x.cat).scarf)] }); rays(S, root, piece, '#ffc02e');
      for (const [name, t, s, k, weight, color] of [['sidetitle', at.title, 40 * u, 1.1, undefined, '#ffe08a'], ['sideline', at.line, 21 * u, 1.3, 800, '#fff']]) { const lw = widest(t.lines, s, weight), th = t.lines.length * k * s; piece(root, `${name}|${t.lines.join('/')}|${u.toFixed(3)}`, S.W / 2, t.y + th / 2, lw, th, g => text(g, t.lines, 0, -th / 2, k * s, F(s, weight), color), 8); }
      for (const c of at.cols) {
        const high = at.floor - c.pet, mid = c.pet + high / 2, col = S.group(root, c.x, mid), skin = gold[c.place] || 6, sw = c.w, sh = c.h;
        // The spool: thread between two wooden rims, as the styles of the count had it.
        piece(col, `spool|${skin}|${u.toFixed(3)}`, 0, c.top + sh / 2 - mid, sw * 1.02, sh, g => {
          g.save(); g.translate(-sw * .42, -sh / 2 + 14 * u); P().thread(g, sw * .84, sh - 26 * u, '#fff', skin); g.restore();
          const wood = (n, y, h) => P().shadow(g, '#1c103866', 4, 3, () => g.drawImage(P().im(n), -sw * .51, y, sw * 1.02, h)); wood('rim', -sh / 2, 27 * u); wood('foot', sh / 2 - 29 * u, 29 * u);
        }, 8);
        const value = (() => { let t = c.value; while (t.length > 1 && long(t, c.bs) > sw * 1.1) t = t.slice(0, -2) + '…'; return t; })();
        piece(col, `sum|${value}|${c.bs.toFixed(1)}`, 0, c.by - mid, long(value, c.bs) + 8 * u, c.bs, g => { g.font = F(c.bs); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const q = g.measureText('Hx'), base = (q.fontBoundingBoxAscent - q.fontBoundingBoxDescent) / 2; g.strokeStyle = '#3a2562'; g.lineWidth = 6 * u; g.strokeText(value, 0, base); g.fillStyle = '#fff'; g.fillText(value, 0, base); }, 10 * u);
        const ew = .88 * sw, name = (() => { let t = c.name; if (long(t, c.es) <= ew - 8 * u) return t; while (t.length > 1 && long(t + '…', c.es) > ew - 8 * u) t = t.slice(0, -1); return t + '…'; })();
        piece(col, `tagged|${name}|${c.es.toFixed(1)}|${ew.toFixed(1)}`, 0, c.ey + c.eh / 2 - mid, ew, c.eh, g => { g.drawImage(P().im('band'), -ew / 2, -c.eh / 2, ew, c.eh); P().write(g, name, 0, -u, F(c.es), '#3b2a6b'); }, 2);
        const one = pet(S, col, [0, c.feet[1] - mid], [c.feet[0] - c.x, c.feet[1] - mid, c.feet[2]], { i: c.cat, look: c.look, wins: c.crown || 0, mood: c.mood }); cats[c.pid] = one.cat; c.size = [sw, high];
        if (!come) continue; const old = was?.find(o => o.pid === c.pid);
        if (c.pid === m.join) S.frames(col, [{ transform: 'translateY(110%)' }, { transform: 'translateY(-6%)' }, { transform: 'none' }], { duration: 650, easing: EASE }, [sw, high]);
        else if (old) S.frames(col, [{ transform: `translateX(${old.x - c.x}px)` }, { transform: 'none' }], { duration: 450, easing: EASE });
        else S.frames(col, [{ transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 400, easing: EASE });
      }
      m.was = undefined; m.cols = at.cols;
      return { show: { feel: (pid, mood, ms) => { if (cats[pid]) feel(cats[pid], mood, ms); }, burst: pid => { const c = at.cols.find(c => c.pid === pid); if (c) S.burst(c.mid[0], c.mid[1], 26, [...SPARKS, Art.at(c.cat).scarf], ['star', 'pom'], 1.1); } } };
    }
  }
  Windows.add(['earned', 'fresh', 'brag', 'dare', 'card', 'side'], { files, layout, build });
})();
