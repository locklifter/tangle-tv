// A round on the big screen, drawn by knit.js: the board, the clock, the companions on both sides, the pennant of a wool fight and the scarf of a table
// that plays together. bigscreen.js tells what happens, troupe.js shows what the companions do. Everything has its place from `layout`, in page units.
//   Table.open(m, { lost, still })   m: { letters, size, gold, title, left and right: the companions, fight, coop: { lives, goal, have, parts }, says: all that may be said, small: what is written under the names, gone: of someone who left, end: { says: what may be said at the end, small: the line under it } }
//   Table.prepare(m, still, S)       paints most of it on the stage of the count before the round, while that is looked at
// When its time is over the board gives way to a few words (finish); the companions stay where they are.
const Table = (() => {
  const P = () => Knit.paint, quick = Fx.still, everyone = m => [...m.left, ...m.right];
  const files = m => [...new Set(['felt', 'ball-pink', 'ball-gold', 'ball-coral', ...P().sceneryFiles(lightOf('night')), ...Troupe.files(everyone(m)), ...Knit.sheetsIn(Art.tray(m.size) + Art.tile(0, 0, 0) + Art.glyph('A', 0, 0) + Art.ball() + everyone(m).map(s => Art.head(s.cat, 'happy', s.look)).join('') + [...Fight.tricks, ...Fight.helps, 'shield'].map(Art.power).join(''))])];

  /* ---------- Where everything goes ---------- */
  function layout(m, W, H, [up, down, gear]) {
    const many = Math.max(m.left.length, m.right.length) > 2, out = { W, H }, M = (t, s, w) => P().measure(t, P().font(s, w)), fit = (s, room) => Math.min(s, s * room / (M(m.title, s) + 1.7 * s));
    if (W > H * 1.05) {
      const k = Math.min(H / 720, W / 1280), bw = Math.round(Math.min(.847 * H, .48 * W)), bx = Math.round((W - bw) / 2), side = bx, cx = side * .515, d = Math.min((many ? .27 : .364) * H, side * (many ? .6 : .785)), cy = (many ? .05 : .078) * H + d / 2, size = fit((many ? 21 : 24) * k, side * .95), ty = cy + d / 2 + (many ? 46 : 62) * k;
      Object.assign(out, { k, wide: true, board: { x: bx, y: Math.round(Math.max(.03 * H, (H - bw) / 2 - .0375 * H)), w: bw }, clock: { x: cx, y: cy, d }, title: { x: cx, room: side * .97, y: ty, size, hang: ty - cy - d * .36 }, pennant: { x: W - side / 2, y: Math.max(92 * k, 56 + 32 * k), /* under the gear */ w: Math.min(270 * k, side * .86), h: 190 * k }, cheer: { x: W / 2, y: .675 * H, w: .92 * W } });
      const cw = Math.min((many ? 114 : 134) * k, side * .43), dx = Math.min(137 * k, side * .45), floor = H - (many ? (m.coop ? 74 : 51) : (m.coop ? 108 : 57)) * k, step = (m.coop ? 171 : 149) * k, f = (many ? 18 : 20.5) * k;
      const wing = (list, x0) => { const rows = list.length > 2 ? [list.slice(0, list.length - 2), list.slice(-2)] : [list]; return rows.flatMap((l, r) => l.map((s, i) => ({ ...s, x: x0 + (i - (l.length - 1) / 2) * dx, y: floor - (rows.length - 1 - r) * step, w: cw, tag: [f, dx - 6 * k] }))); };
      out.seats = [...wing(m.left, side / 2), ...wing(m.right, W - side / 2)]; const x = W - side / 2;
      if (m.coop) out.coop = many ? { k, balls: { x: x + 38 * k, y: 120 * k, size: 34 * k }, tally: { x: x + 40 * k, y: 178 * k, size: 27 * k, w: 106 * k }, scarf: { x: x - 68 * k, y: 82 * k, w: 62 * k, h: 236 * k }, lines: 1 } : { k, balls: { x, y: 95 * k, size: 45 * k }, tally: { x, y: 147 * k, size: 32 * k }, scarf: { x, y: 180 * k, w: 88 * k, h: 246 * k }, lines: 2 };
      return out;
    }
    const all = everyone(m), k = Math.max(.74, Math.min(W / 411, H / 800, 1.6)), e = 14 * k, rows = Math.ceil(all.length / 4), cw = Math.min(all.length > 4 ? 72 * k : 82 * k, (W - 2 * e) / Math.min(4, all.length) * .84), under = (!m.coop ? 34 : rows > 1 ? 44 : 60) * k, row = cw * 1.22 + under + 2 * k, aside = m.fight || m.coop, d = (rows > 1 ? 92 : 108) * k, size = fit(21 * k, gear - e - 8), half = (M(m.title, size) + 1.8 * size) / 2, tx = Math.min(W / 2, gear - 8 - half); /* beside the gear */
    const head = 62 * k + d + 14 * k + (m.coop ? 46 * k : 0), bw = Math.round(Math.min(W - 2 * e, H - up - down - head - rows * row - 18 * k)), free = H - up - down - head - bw * 1.014 - rows * row - 18 * k, y0 = up + Math.max(0, free * .2), cy = y0 + 62 * k + d / 2, cx = aside ? W * .25 : W / 2, by = Math.round(y0 + head + free * .1), x = W * .66, foot = by + bw * 1.014 + 10 * k + free * .25;
    Object.assign(out, { k, wide: false, board: { x: Math.round((W - bw) / 2), y: by, w: bw }, clock: { x: cx, y: cy, d }, title: { x: tx, room: 2 * Math.min(tx - 4, gear - 6 - tx), y: y0 + 30 * k, size, hang: y0 + 40 * k }, pennant: { x: W * .7, y: y0 + 64 * k, w: W * .5, h: d + 6 * k }, cheer: { x: W / 2, y: by + bw * .5, w: .94 * W } });
    out.seats = all.map((s, i) => { const r = Math.floor(i / 4), n = Math.min(4, all.length - r * 4), dx = Math.min((W - 2 * e) / n, cw * 1.55); return { ...s, x: W / 2 + (i - r * 4 - (n - 1) / 2) * dx, y: foot + (r + 1) * row - under, w: cw, tag: [14 * k, dx - 5 * k] }; });
    if (m.coop) out.coop = { k, balls: { x, y: cy - 22 * k, size: 34 * k }, tally: { x, y: cy + 20 * k, size: 27 * k }, scarf: { x: e + 6 * k, y: cy + d / 2 + 30 * k, w: 32 * k, h: W - 2 * e - 12 * k, flat: true }, lines: rows > 1 ? 1 : 2 };
    return out;
  }

  /* ---------- Everything that stands there ---------- */
  function build(S, m, at) {
    const { W, H } = S, { k } = at, root = S.root.box, F = (s, w) => P().font(s, w), day = Knit.day(), place = P().behind('night', W, H), { hung } = place, by = Knit.next('back');
    const room = place.paint; S.back(room, '', by, place.key);
    S.back(g => { room(g); const G = g.createRadialGradient(0, 0, 0, 0, 0, 1); G.addColorStop(.25, '#1b0f3a00'); G.addColorStop(1, '#1b0f3ad9'); g.save(); g.translate(W / 2, H * .45); g.scale(W * .707, H * .778); g.fillStyle = G; g.fillRect(-2, -2, 4, 4); g.restore(); }, 'late', by, 'late' + place.key); // the last seconds: the room goes dark around the board
    const garland = S.garland(root, hung), sky = S.group(root), signs = S.group(root), clock = S.group(root), slab = S.group(root, S.snap(at.board.x + at.board.w / 2), S.snap(at.board.y + at.board.w / 2)), desk = S.group(root), low = S.group(root), crowd = S.group(root), air = S.group(root), over = S.group(root);
    const t = at.title, label = (name, text, look) => { const size = Math.min(t.size, t.size * t.room / (P().measure(text, F(t.size)) + 1.7 * t.size)), w = P().measure(text, F(size)) + 4 * size, top = Math.max(t.hang, 2 * size); return S.piece(`sign|${name}|${text}|${size.toFixed(1)}`, [-w / 2, -top - size, w, top + 3.2 * size], g => P().title(g, text, 0, 0, size, top, look)); };
    const title = S.pic(signs, label('title', m.title, day ? { thread: '#e58a78' } : { cloth: '#5a47a0', lip: '#2b1d5c', ink: '#fff3e2', thread: '#f08fbb' }), t.x, t.y), dial = S.dial(clock, at.clock); dial.set('0:00', 1, false);
    const board = S.board(slab, -at.board.w / 2, -at.board.w / 2, at.board.w, { n: m.size, letters: m.letters, gold: m.gold ?? -1, loose: true, watch: true }), troupe = Troupe.open(S, at.seats, { low, crowd, air, sky });

    /* ---------- What is said to everyone ---------- */
    troupe.letters(m.says.join('') + '0123456789+z!'); if (m.coop) { const f = 20 * k; for (const z of at.coop.lines > 1 ? [f, .8 * f] : [.72 * f]) troupe.digits(z, m.small); troupe.digits(20 * k, m.gone); } else troupe.digits(15 * k, m.gone); const cheer = S.group(over, at.cheer.x, at.cheer.y); cheer.visible = false; let cheering = null;
    const say = (text, color) => { cheering?.cancel(); cheer.removeChildren().forEach(o => o.destroy({ children: true })); const l = S.type(cheer, 0, 0, troupe.voice, color, { align: 'center', line: [Knit.css('--out'), troupe.rim] }); l.set(text); const z = Math.min(1, at.cheer.w / (l.w + troupe.rim)); l.box.scale.set(z); cheer.visible = true;
      if (quick.matches) { cheer.rotation = -.05; return S.after(2600, () => { cheer.visible = false; }); } const up = [{ transform: 'rotate(-9deg) scale(.2)' }, { transform: 'rotate(-3deg) scale(1.12)', offset: .12 }, { transform: 'rotate(-3deg)', offset: .18 }, { transform: 'rotate(-3deg)', offset: .84 }, { transform: 'translateY(-60px) rotate(-3deg) scale(.1)', offset: 1 }]; cheering = S.frames(cheer, up, { duration: 2600 }); cheering.onfinish = () => { cheer.visible = false; }; };

    /* ---------- Wool fight: the pennant, and the ball that is thrown ---------- */
    const fight = !m.fight ? null : (() => {
      const p = at.pennant, f = Math.min(at.wide ? 40 * k : 26 * k, p.h * .22), box = S.group(desk, p.x, p.y), deep = .15 * p.w * .6, cloth = good => S.piece(`pennant|${good}|${Math.round(p.w)}|${Math.round(p.h)}`, [-p.w / 2 - 12, -32 * k, p.w + 24, p.h + 46 * k], g => {
        const [c, e] = good ? ['#86e2bd', '#3a9474'] : ['#ff7f5e', '#a33a26'], w = p.w / 2, h = p.h, cut = y => { g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); for (let i = 0; i <= 6; i++) g.lineTo(w - i * w / 3, y + h - (i % 2 ? deep : 0)); g.closePath(); };
        for (const s of [-1, 1]) { g.fillStyle = '#fff4dc'; g.fillRect(s * w * .7 - 1.5, -32 * k, 3, 48 * k); } P().shadow(g, '#1008', 6 * k, 8 * k, () => { cut(6 * k); g.fillStyle = e; g.fill(); }); cut(6 * k); g.fillStyle = e; g.fill(); cut(0); g.fillStyle = c; g.fill(); P().multiply(g, () => { g.fillStyle = P().weave(g, 'felt', 0, 0, 200); g.fill(); }); g.setLineDash([8 * k, 6 * k]); g.lineWidth = 2.5 * k; g.strokeStyle = '#fff9'; g.beginPath(); g.moveTo(-w + 9 * k, 9 * k); g.lineTo(w - 9 * k, 9 * k); g.stroke(); });
      const two = [cloth(false), cloth(true)], back = S.pic(box, two[0]), rows = [0, 1, 2].map(i => S.type(box, 0, 0, F(f), '#34123f', { align: 'center' })); rows[0].ready(m.says.join('')); box.visible = false; for (const s of troupe.all.values()) for (const n of [...Fight.tricks, 'shield']) troupe.badgeOf(n);
      const ball = S.group(air), size = Math.min(.62 * at.seats[0].w, .15 * H); S.pic(ball, S.piece(`thrown|${Math.round(size)}`, [-size / 2, -size / 2, size, size], g => g.drawImage(P().im('ball-coral'), -size / 2, -size / 2, size, size))); const marks = S.pic(ball, S.piece(`struck|${Math.round(size)}`, [-size, -size, 2 * size, size], g => { g.strokeStyle = '#fff4dc'; g.lineWidth = .06 * size; g.lineCap = 'round'; for (const a of [-52, -20, 14]) { g.save(); g.rotate(a * Math.PI / 180); g.beginPath(); g.moveTo(0, -.58 * size); g.lineTo(0, -.75 * size); g.stroke(); g.restore(); } })); ball.visible = false; S.strand(air, 'thrown', '#ff8a6b', () => [-99, -99], 1); let scene = 0;
      // The way of the wool: through the gap between two rows of letters to the other side of the board, or over the heads to somebody on the same side. In 25 equal steps, so that the ball keeps its speed.
      const ways = (p0, p1, over) => {
        const b = at.board, n = m.size, unit = b.w / (n + .36), mix = (a, b, u) => a + (b - a) * u, out = [], d = Math.sign(p1[0] - p0[0]) || 1, curve = (a, b, c, e, k = 14) => { for (let i = out.length ? 1 : 0; i <= k; i++) { const u = i / k, v = 1 - u; out.push([0, 1].map(j => v ** 3 * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u ** 3 * e[j])); } };
        if (over) { const high = Math.min(p0[1], p1[1]) - size * .5, row = Math.max(1, Math.min(n - 1, Math.round((high - b.y) / unit - .18))), y = b.y + (row + .18) * unit, x0 = d > 0 ? b.x : b.x + b.w, x1 = d > 0 ? b.x + b.w : b.x; curve(p0, [mix(p0[0], x0, .5), p0[1]], [mix(p0[0], x0, .6), y], [x0, y]); curve([x0, y], [x0, y], [x1, y], [x1, y]); curve([x1, y], [mix(x1, p1[0], .4), y], [mix(x1, p1[0], .5), p1[1]], p1); }
        else if (Math.abs(p1[0] - p0[0]) > size * .7) { const y = Math.min(p0[1], p1[1]) - size * 1.1; curve(p0, [mix(p0[0], p1[0], .15), y], [mix(p0[0], p1[0], .8), y], p1, 28); } else { const x = p0[0] + size * 1.5; curve(p0, [x, mix(p0[1], p1[1], .2)], [x, mix(p0[1], p1[1], .8)], p1, 28); } // one above the other
        const far = [0]; out.slice(1).forEach((p, i) => far.push(far[i] + Math.hypot(p[0] - out[i][0], p[1] - out[i][1]))); const all = Array.from({ length: 25 }, (_, i) => { const t = far.at(-1) * i / 24, k = Math.max(1, far.findIndex(f => f >= t - 1e-6)), u = (t - far[k - 1]) / (far[k] - far[k - 1] || 1); return [0, 1].map(j => mix(out[k - 1][j], out[k][j], u)); }); return v => { v = Math.max(0, v); const i = Math.min(23, Math.floor(v * 24)), u = v * 24 - i; return [0, 1].map(j => mix(all[i][j], all[i + 1][j], u)); };
      };
      return {
        box,
        // rows: who, does what, to whom. good: a help, in green.
        say(list, good) { S.face(back, two[+!!good]); const wide = .86 * p.w; list.forEach((text, i) => { const r = rows[i]; r.set(text); r.box.scale.set(Math.min(i === 1 ? .66 : 1, wide / Math.max(1, r.w))); r.box.visible = !!text; }); let y = (p.h - deep) * .5 - f * 1.22 + 5 * k; rows.forEach((r, i) => { r.box.y = y + f * [.5, 1.42, 2.3][i] - f * .15; }); box.visible = true; box.rotation = -.035; if (quick.matches) return S.draw(); S.frames(box, [{ transform: `translateY(${-.9 * p.h}px) rotate(-9deg)` }, { transform: 'translateY(8px) rotate(3deg)', offset: .6 }, { transform: 'rotate(-2deg)' }], { duration: 480, easing: 'ease-out' }).onfinish = () => { box.rotation = -.035; S.draw(); }; },
        clear() { scene++; box.visible = ball.visible = false; troupe.stage(); S.draw(); },
        // A ball of wool runs from one to the other, and lands on their head or bounces off their shield. landed: given where.
        wool(from, to, blocked, landed) {
          const a = troupe.one(from), b = troupe.one(to), mine = ++scene; if (!a || !b) return; const over = at.wide && (a.x < W / 2) !== (b.x < W / 2), d = Math.sign(b.x - a.x) || 1, way = ways([a.x + (over ? d * .42 * a.w : 0), a.y - (over ? .44 : .93) * a.w], [b.x, b.y - 1.13 * b.w - size * .08], over), [x, y] = way(1), here = () => mine === scene; troupe.stage(from, to, d); marks.visible = false; marks.rotation = -d * .24;
          const end = () => { if (!here()) return; landed(x, y); if (!blocked) { marks.visible = true; return S.draw(); } const out = over ? -d : -Math.sign(x - W / 2); S.run(900, v => { if (!here()) return; const q = v * 6, i = Math.min(5, Math.floor(q)), u = q - i, l = [[0, 0], [.6, -.9], [1.3, -.9], [2, 0], [2.6, 2], [3, 5], [3.4, 9]]; ball.position.set(x + out * size * (l[i][0] + (l[i + 1][0] - l[i][0]) * u), y + size * (l[i][1] + (l[i + 1][1] - l[i][1]) * u)); }, { ease: 'line', done: () => { if (here()) ball.visible = false; } }); };
          if (quick.matches) return end(); ball.visible = true; S.strand(air, 'thrown', '#ff8a6b', way, 2600, { ease: 'line', met: 800 / 2600 }); air.addChild(ball); S.run(800, v => { if (!here()) return; ball.position.set(...way(v)); ball.children[0].rotation = d * 3 * Math.PI * v; }, { ease: 'line', done: end });
        },
      };
    })();

    /* ---------- Everyone together: the balls of wool that are left, the points, the scarf ---------- */
    const coop = m.coop && Troupe.shared(S, desk, at.coop, m.coop, k); if (coop) off.push(coop.clean);

    /* ---------- The last seconds: a glow at the edges of the screen ---------- */
    const glow = S.group(over), edge = S.piece('edge', [0, 0, 4, 64], g => { const G = g.createLinearGradient(0, 0, 0, 64); G.addColorStop(0, '#ff3d6370'); G.addColorStop(.4, '#ff3d6330'); G.addColorStop(1, '#ff3d6300'); g.fillStyle = G; g.fillRect(0, 0, 4, 64); }); glow.visible = false; for (const [x, y, turn, long] of [[0, 0, 0, W], [W, 0, Math.PI / 2, H], [W, H, Math.PI, W], [0, H, -Math.PI / 2, H]]) { const o = S.pic(glow, edge, x, y); o.rotation = turn; o.scale.set(long / 4, 1); }
    const lines = new Map(), says = (pid, parts) => { const key = JSON.stringify(parts); if (lines.get(pid) === key || !parts.length && !lines.has(pid)) return; lines.set(pid, key); troupe.under(pid, parts); };
    // All that stands in the room goes, its sky stays.
    const empty = () => { for (const o of [signs, clock, slab, desk, low, crowd, over]) o.visible = false; S.draw(); };
    /* ---------- The time is over ---------- */
    const mid = at.wide ? .34 * H : at.board.y + at.board.w * .42, ends = m.end.says.map(t => { const f0 = (at.wide ? 122 : 62) * k, f = Math.min(f0, f0 * W * .94 / (P().measure(t, F(f0)) + .4 * f0)), w = P().measure(t, F(f)) + 1.2 * f, o = S.pic(over, S.piece(`over|${t}|${f.toFixed(1)}|${day}`, [-w / 2, -f, w, 2 * f], g => P().write(g, t, 0, 0, F(f), '#fff6e6', { glow: '#1b0f3a', under: ['#b2492a', .07 * f] })), W / 2, mid); o.visible = false; return { o, f }; }), line = Troupe.strip(S, over, 'end', m.end.small, W / 2, mid + ends[0].f * .5 + 40 * k, Math.min((at.wide ? 21 : 15) * k, W * .05), 800); line.visible = false;
    const finish = i => { for (const o of [signs, clock, slab, desk, cheer, glow]) o.visible = false; const e = ends[i] || ends[0]; e.o.visible = line.visible = true; S.frames(e.o, [{ transform: 'scale(1.5) rotate(-4deg)' }, { transform: 'scale(.96)', offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); S.draw(); };
    return { says, finish, empty, garland, title, label, dial, clock, slab, board, troupe, say, fight, coop, glow };
  }
  let off = []; const clean = () => { for (const f of off) f(); off = []; };
  const edges = () => { const e = Object.assign(document.createElement('i'), { style: 'position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom) 0' }); document.body.append(e); const s = getComputedStyle(e), out = [parseFloat(s.paddingTop) || 0, parseFloat(s.paddingBottom) || 0]; e.remove(); const gear = [...document.querySelectorAll('header button')].map(b => b.getBoundingClientRect()).filter(r => r.width); return [...out, Math.min(innerWidth, ...gear.map(r => r.left))]; };
  const need = async m => { await Knit.load(); await Knit.need(...files(m)); await document.fonts.ready; }, hold = () => { const e = document.createElement('div'); e.id = 'stage'; e.className = 'getting'; document.getElementById('room').after(e); return e; };
  async function prepare(m, still, S) { await need(m); if (still()) await S.warm(() => { build(S, m, layout(m, S.W, S.H, edges())); clean(); }); }

  async function open(m, { lost, still, from }) {
    const t0 = performance.now(); await need(m); if (!still()) return null; const holder = hold(); let S; try { S = await Knit.open(holder, { lost, from }); } catch (e) { holder.remove(); throw e; }
    const leave = () => { clean(); S.close(); holder.remove(); if (!document.querySelector('#stage')) document.body.classList.remove('drawn'); }; if (!still()) { leave(); return null; }
    const sure = f => { try { return f(); } catch (e) { leave(); throw e; } }, at = sure(() => layout(m, S.W, S.H, edges())), had = S.painted(), d = sure(() => build(S, m, at)), made = S.painted() - had, mine = off; off = []; let late = false, beat = null, over = '', gone = false, ended = false; const was = S.painted();
    const me = {
      S, at, made, /* how many pieces had to be painted */ parts: { title: d.title, clock: d.dial.box, board: d.slab, glow: d.glow }, troupe: d.troupe, took: Math.round(performance.now() - t0), late: () => S.painted() - was, ink: d.troupe.ink, fight: d.fight, coop: d.coop, says: d.says, say: d.say, deal() { d.board.deal(); },
      finish(i) { if (ended) return; ended = true; beat?.stop?.(); beat = null; d.troupe.shiver(false); d.garland.light(1); S.turnTo('late', 400); d.finish(i); },
      clock(text, left, last) { if (ended) return; d.dial.set(text, left, last); if (last === late) return; late = last; S.turnTo(last ? 'late' : '', 1200); d.troupe.shiver(last); d.glow.visible = last; beat?.stop?.(); beat = null; if (last && !quick.matches) beat = S.run(1000, v => { const q = Math.sin(v * Math.PI); d.glow.alpha = q; d.garland.light(.1 + .9 * Math.abs(1 - 2 * v)); }, { loop: true, ease: 'line' }); else d.garland.light(1); },
      // The time of the round is over, but someone has won a few seconds more.
      extra(text) { if (text === over) return; over = text; S.face(d.title, d.label('extra', text, { cloth: '#2a8a86', lip: '#154b52', ink: '#fff', thread: '#bff0e6' })); S.frames(d.title, [{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 300 }); },
      // The page over the drawing: where the board, its letters, the clock and the companions are. What is asked of them there moves the drawing.
      page(box) {
        const lay = (e, x, y, w, h) => { if (e) Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }, b = at.board, u = b.w / (m.size + .36), board = box.querySelector('.board'), timer = box.querySelector('#timer'), c = at.clock; box.querySelectorAll('.seat').forEach(d.troupe.bind); if (!board) return; lay(board, b.x, b.y, b.w, b.w); board.knit = (list, o) => S.frames(d.slab, list, o, [b.w, b.w]);
        board.querySelectorAll('.tile').forEach((e, i) => { lay(e, (i % m.size + .24) * u, (Math.floor(i / m.size) + .24) * u, .88 * u, .88 * u); e.knit = (list, o) => d.board.bump(i, list, o); }); lay(timer, c.x - c.d / 2, c.y - c.d / 2, c.d, c.d); timer.knit = (list, o) => S.frames(d.dial.box, list, o, [c.d, c.d]);
      },
      show() { document.body.classList.add('drawn'); holder.className = ''; S.draw(); }, close() { if (gone) return; gone = true; mine.forEach(f => f()); leave(); }, give() { if (gone) return null; gone = true; mine.forEach(f => f()); holder.remove(); return S; }, // the next drawing goes on with its stage
      // The next page is there already: only the room stays behind it, until the last firework is over.
      rest() { beat?.stop?.(); d.glow.visible = false; d.empty(); S.turnTo('', 400); document.body.classList.remove('drawn'); setTimeout(me.close, 1500); },
    }; return me;
  }
  return { open, prepare, layout };
})();
window.Table = Table;
