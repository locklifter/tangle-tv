// The end of a party, drawn by knit.js: the winner's name, the crown that flies to its new head, the podium. reveal.js tells the story, this file shows it.
//   Podium.prepare(S, m, wanted)   paints what it needs on the stage of the count, out of sight, during the breath before the name.
//   Podium.open(m)                 m: what `ending` in reveal.js knows. The page keeps the real buttons and what a screen reader tells.
const Podium = (() => {
  const P = () => Knit.paint, NAMES = ['#ee4f86', '#e58a00', '#12998a', '#3f7fe6', '#8f55e0'], METAL = [null, ['-gold', '#ffc02e', 4], ['-silver', '#b9c4ea', 5], ['-bronze', '#f0915a', 6]], SKINS = ['', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold'], BASE = ['felt', 'spool', 'spool-gold', 'spool-silver', 'spool-bronze', 'tag', 'sceptre', 'rosette', ...['gold', 'silver', 'bronze'].flatMap(n => ['rim-' + n, 'foot-' + n])];
  const light = () => lightOf('party'), everyone = m => [...m.steps, ...m.rest].flatMap(t => t.cats);
  const files = m => [...new Set([...BASE, ...P().sceneryFiles(light()), ...m.steps.map(t => SKINS[t.skin]).filter(Boolean), ...everyone(m).flatMap(c => Knit.sheetsIn(Art.cat(c.i, 'idle', c.wins, c.look) + Art.cat(c.i, 'idle', c.wore, c.look) + Art.crownIcon(1)))])];
  const between = (v, a, b) => Math.max(a, Math.min(b, v)), box = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 }), mid = (cx, cy, w, h) => box(cx - w / 2, cy - h / 2, w, h);

  /* ---------- Where everything goes ---------- */
  // Two ways: a big screen (the steps in the middle, the others on both sides), or a phone upright (one thing above the other). u: a pixel of a 960 by 540 screen.
  function layout(m, W, H, [up, low]) {
    const F = (s, w) => P().font(s, w), M = (t, s, w) => P().measure(t, F(s, w)), wide = W > 760, u = Math.min(W / 960, H / 540), top = (H - 540 * u) / 2, n = m.steps.length, out = { wide, u };
    // The name: as big as it can be, on two lines if that makes it clearly bigger.
    const name = (from, cap, room, two) => {
      const words = m.title.split(' '), ways = [[m.title]]; if (two) for (let i = 1; i < words.length; i++) ways.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
      const best = ways.map(ls => ({ ls, f: Math.min(cap, ...ls.map(l => cap * room / M(l, cap))) })).reduce((a, b) => b.f > a.f * 1.25 ? b : a), f = best.f; let i = 0;
      return { h: 1.1 * f * best.ls.length, letters: at => best.ls.flatMap((l, k) => { let x = W / 2 - M(l, f) / 2; return [...l].flatMap(c => { const a = M(c, f), cx = x + a / 2; x += a; return c === ' ' ? [] : [{ x: cx, y: at + (1.1 * k + .55) * f, text: c, f, ink: NAMES[i % 5], turn: (i++ % 2 ? 3 : (i % 5 - 2) * 1.4) * Math.PI / 180 }]; }); }) };
    };
    const ribbon = (t, e0, room, cx, cy) => { const big = t.wins ? 5.3 : 2.6, e = Math.min(e0, e0 * room / (M(t.text, e0, 900) + (big + 3.8) * e0)), tw = M(t.text, e, 900), w = tw + big * e; return { ...mid(cx, cy, w, 2.5 * e), em: e, text: t.text, wins: t.wins, paint: g => P().write(g, t.text, w / 2 - 1.3 * e - tw / 2, 0, F(e, 900), '#fffaf0'), sign: t.wins && (g => { const a = crown(t.wins, 1), k = Math.min(2.9 * e / a.box[2], 1.9 * e / a.box[3]); g.translate(-w / 2 + 2.3 * e, 0); g.scale(k, k); g.translate(-a.box[0] - a.box[2] / 2, -a.box[1] - a.box[3] / 2); a.paint(g); }) }; };
    // One step. em: the size of its wood and writing; tall: from the floor to its rim.
    const step = (t, x, y, w, em, tall, cat) => {
      const duo = m.duo, cloth = w * (duo ? .62 : .81), size = Math.min(1.6 * em, 1.6 * em * cloth * .86 / Math.max(1, M(t.name, 1.6 * em))), scs = Math.min(4, t.got), room = scs ? 9 : 7.5; tall = Math.max(tall, (room + 4.7) * em);
      const k = t.cats.length, each = duo ? Math.min(cat, w * .97 / Math.max(...m.steps.map(s => s.cats.length))) : cat; return { t, x, y, em, w, low: tall, range: 0, tag: [2.4 * em, cloth, room * em], sum: [4.55 * em, 3 * em], name: [6.75 * em, size], count: [8.2 * em, 1.2 * em], won: [9.75 * em, 1.7 * em], medal: [-w * .5 + 1 * em, 1 * em, 3.9 * em], signs: duo ? 1.05 * em : 0,
        riders: t.cats.map((c, j) => ({ x: (j - (k - 1) / 2) * each * 1.02, y: (duo ? -.3 : 1) * em, w: each * .98 })) };
    };
    const others = (t, x, y, w, cat, f, all) => { const ls = [[t.name, F(Math.min(1.2 * f, 1.2 * f * (w - 1.4 * f) / M(t.name, 1.2 * f))), 1.45 * f], [t.points, F(Math.min(f, f * (w - 1.2 * f) / M(t.points, f, 700)), 700), 1.25 * f], ...(all ? [[t.words, F(.86 * f, 700), 1.15 * f]] : [])], h = ls.reduce((s, l) => s + l[2], 0) + 1.05 * f; return { t, card: box(x - w / 2, y - h, w, h), lines: ls, f, cat: { x, y: y - h + .07 * cat, w: cat } }; };
    const order = m.steps, kings = order.filter(t => t.place === 1).length, lone = kings === 1;
    if (wide) {
      const base = top + (m.duo ? 441 : 442.5) * u, sizes = order.map(t => m.duo ? [350, 15.5, t.place === 1 ? 234 : 226, 116] : t.place > 1 ? [150, 14, t.place === 2 ? 211 : 185, 108] : lone ? [184, 16, 227, 130] : [162, 14.5, 222, 118]), gap = (m.duo ? 44 : 20) * u, all = sizes.reduce((s, z) => s + z[0] * u, 0) + gap * (n - 1); let x = W / 2 - all / 2;
      out.steps = order.map((t, i) => { const [w, em, tall, cat] = sizes[i].map(v => v * u), at = x + w / 2; x += w + gap; return step(t, at, base, w, em, tall, cat); });
      const few = m.rest.length < 3; out.rest = m.rest.map((t, i) => { const side = i % 2 ? -1 : 1, w = (few ? 128 : 112) * u; return others(t, W / 2 + side * (480 * u - 26 * u - w / 2), top + (540 - [88, 204, 320][i >> 1]) * u, w, (few ? 96 : 70) * u, (few ? 13 : 11.5) * u, few); });
      const t = name(0, 56 * u, 900 * u); out.letters = t.letters(top + 9 * u); out.ribbons = m.ribbons.map(r => ribbon(r, 15.5 * u, 600 * u, W / 2, top + 441 * u));
      const ws = m.buttons.map((b, i) => M(b.text, (i ? 12.4 : 20.2) * u, i ? 900 : undefined) + (i ? 2.7 * 12.4 : 2.7 * 20.2) * u), long = ws.reduce((s, w) => s + w, 0) + 14 * u * (ws.length - 1); let bx = W / 2 - long / 2; out.buttons = m.buttons.map((b, i) => { const w = ws[i], h = (i ? 33 : 42) * u, r = { ...mid(bx + w / 2, top + 503 * u, w, h), size: (i ? 12.4 : 20.2) * u }; bx += w + 14 * u; return r; });
    } else {
      const tight = H < 700, side = 14, b1 = tight ? 48 : 64, b2 = tight ? 42 : 52, gap = tight ? 8 : 12, foot = b1 + b2 + 2 * gap + 8, t = name(0, W * .125, W - 26, true), rh = m.ribbons.length ? 62 * (tight ? .75 : 1) : 0, k = m.rest.length, cell = Math.min(tight ? 92 : 118, (W - 16) / Math.max(1, k)), full = k < 3 && !tight, cat = Math.min(66, cell * .8) * (tight ? .75 : 1), f = Math.min(13, cell * .17), one = k ? others(m.rest[0], 0, 0, cell - 6, cat, f, full) : null, kh = k ? one.card.h + cat * 1.2 + 6 : 0;
      const first = up + (tight ? 46 : 58), space = H - low - 8 - first - t.h - rh - kh - foot, w0 = m.duo ? (W - 44) / 2 : Math.min(150, (W - 36) / 3), em0 = m.duo ? w0 / 13 : w0 / 9.4, cat0 = m.duo ? w0 * .52 : w0 * 1.02, tall = [0, 15.6, 14.4, 13.2], need = Math.max(...order.map(s => Math.max(tall[s.place] + .1, (s.got ? 9 : 7.5) + 4.7))) * em0 + cat0 * (everyone(m).some(c => c.wins || c.look?.[0]) ? 1.36 : 1.16), z = Math.min(1, space / need), w = w0 * z, em = em0 * z, lead = Math.max(0, space - need * z), y0 = first + lead * .35;
      const base = y0 + t.h + rh + need * z + gap * .5, dx = w + 5; out.steps = order.map((s, i) => step(s, W / 2 + (i - (n - 1) / 2) * (m.duo ? w + 16 : dx), base, w, em, tall[s.place] * em, cat0 * z * (s.place > 1 && !m.duo ? .92 : 1)));
      out.letters = t.letters(y0); out.ribbons = m.ribbons.map(r => ribbon(r, tight ? 13 : 16, W - 20, W / 2, y0 + t.h + rh * .5)); out.rest = m.rest.map((s, i) => others(s, W / 2 + (i - (k - 1) / 2) * cell, base + kh + gap * .5, cell - 6, cat, f, full));
      const y = base + kh + gap + 8, half = (W - 2 * side - 12) / 2; out.buttons = [{ ...box(side, y, half, b1), size: tight ? 21 : 26 }, { ...box(side + half + 12, y + (b1 - b2) / 2, half, b2), size: 16 }, { ...box(side, y + b1 + gap, W - 2 * side, b2), size: 16 }];
    }
    // The lamps hang above the winners; those who stand close share one.
    out.lamps = m.duo && m.winners.length ? (s => [s.x + s.riders[0].x, s.x + s.riders.at(-1).x])(out.steps.find(s => s.t.place === 1)) : out.steps.filter(s => s.t.total && s.t.place === 1).map(s => s.x); out.lamps = out.lamps.reduce((l, x) => { const g = l.at(-1); if (g && x - g.at(-1) < W * .11) g.push(x); else l.push([x]); return l; }, []).map(g => g.reduce((a, b) => a + b) / g.length);
    return out;
  }
  const crown = (wins, k) => P().art([...P().read(Art.crownIcon(wins, true)).firstElementChild.children], k, ['twinkle', 'halo']);

  /* ---------- The pictures behind: the room with its lamps on the winner, then as it always is ---------- */
  function backs(S, m, at) {
    const { W, H } = S, now = light(), day = now === 'day', hung = P().hung(day ? 0 : 1), by = Knit.next('back'), key = [now, document.body.dataset.place, W, H].join('|');
    const pool = (g, x, y, rx, ry, stops) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const G = g.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [t, c] of stops) G.addColorStop(t, c); g.fillStyle = G; g.fillRect(-4 * W, -4 * H * rx / ry, 8 * W, 8 * H * rx / ry); g.restore(); };
    S.back(g => { P().scenery(g, W, H, now, true); hung?.paint(g); if (!day) pool(g, W * .52, H * .66, W * .75, H * .8, [[.45, '#0c0f3a00'], [1, '#0c0f3a88']]); }, 'lit', by, 'lit|' + key);
    if (!at.lamps.length || Fx.still.matches) return hung;
    S.back(g => {
      P().scenery(g, W, H, now, true); P().hung(0)?.paint(g); pool(g, W / 2, H * .66, W * .62, H * .74, day ? [[.2, '#1a0f3a59'], [.72, '#120b33a6'], [1, '#0c0830cc']] : [[.3, '#1a0f3a00'], [.72, '#120b3399'], [1, '#0c0830cc']]);
      const many = at.lamps.length > 1, R = Math.max(.74 * W, .6 * H) / 2; for (const x of at.lamps) {
        g.globalAlpha = many ? .7 : 1; pool(g, x, H * .87, W * .46 * (many ? .6 : 1), H * .13, [[0, '#ffd98ab8'], [.45, '#ffb45c66'], [1, '#ff9a4a00']]); pool(g, x, H * .44, W * .3 * (many ? .6 : 1), H * .48, [[0, '#ffd48a80'], [.55, '#ffb06a33'], [1, '#ff9a4a00']]);
        const G = g.createRadialGradient(x, -.06 * H, 0, x, -.06 * H, .97 * H); G.addColorStop(0, '#fff0bcb0'); G.addColorStop(.45, '#ffd88a66'); G.addColorStop(.85, '#ffc06a1a'); G.addColorStop(1, '#ffc06a00'); g.fillStyle = G; const N = 9, [a, b] = many ? [6, 15] : [9, 22]; g.globalAlpha = 1 / N; // a cone with soft sides: one cone over the other
        for (let i = 0; i < N; i++) { const t = Math.tan((a + (b - a) * i / (N - 1)) * Math.PI / 180) * .97 * H; g.beginPath(); g.moveTo(x, -.06 * H); g.lineTo(x - Math.min(t, R), .91 * H); g.lineTo(x + Math.min(t, R), .91 * H); g.closePath(); g.fill(); } g.globalAlpha = 1;
      }
    }, 'show', by, `show|${key}|${at.lamps.map(Math.round)}`);
    return hung;
  }

  /* ---------- Everything that stands on them ---------- */
  function build(S, m, at) {
    const { W, H } = S, quick = Fx.still.matches; const hung = backs(S, m, at), root = S.root.box, garland = S.garland(root, hung), crowd = S.group(root), front = S.group(root), air = S.group(root), cats = new Map(), font = P().font(1).replace(/^.*?px /, '');
    const seat = (c, o, cat, parent = null) => { cats.set(c.pid, { ...c, cat, at: () => [cat.box.x + (parent ? parent.box.x : 0), cat.box.y + (parent ? parent.box.y + parent.lift.y : 0)], w: cat.w }); cat.old = c.wore && !quick ? cat.crown(c.wore) : null; if (cat.old) cat.old.visible = false; };
    const moods = ['idle', 'happy', 'sad', 'love', 'shock', 'angry', 'laugh'];
    for (const r of at.rest) { const { card, lines, f } = r, c = r.t.cats[0]; seat(c, r, S.cat(crowd, r.cat.x, r.cat.y, r.cat.w, { ...c, mood: 'idle', wins: 0, moods, paws: true }));
      S.pic(crowd, S.piece(`who|${r.t.cats[0].pid}|${lines.map(l => l[0])}|${Math.round(card.w)}`, [-card.w / 2 - 2, -2, card.w + 4, card.h + 8], g => { P().shape(g, -card.w / 2, .22 * f, card.w, card.h, .6 * f); g.fillStyle = '#b48a55'; g.fill(); P().felt(g, -card.w / 2, 0, card.w, card.h, .6 * f, '#f7edd9', 200); P().seam(g, -card.w / 2, 0, card.w, card.h, .6 * f, '#b59b78', 1.5, .35 * f); let y = .5 * f; for (const [t, ft, h] of lines) { P().write(g, t, 0, y + h / 2, ft, '#33245e'); y += h; } }), card.cx, card.y); }
    for (const p of [...at.steps].sort((a, b) => b.t.place - a.t.place)) { // the winner stands in front
      const t = p.t, [metal, c, own] = METAL[t.place], s = S.spool(crowd, p.x, p.y, p.em, { c, skin: t.skin || own, metal, name: t.name, letters: m.small, moods, paws: true, plan: { ...p, won: t.got ? [...p.won, t.got, 0] : null, riders: p.riders.map((r, j) => ({ ...r, ...t.cats[j], mood: t.cats[j].mood })) } });
      s.set(1); s.say(t.total); s.words(t.words); t.cats.forEach((q, j) => seat(q, p, s.cats[j], s));
      const d = p.medal[2]; S.pic(s.lift, S.piece(`ros|${t.place}|${Math.round(d)}`, [-d / 2, -d * .55, d, d * 1.1], g => { const im = P().im('rosette'), w = im.naturalWidth / 3, k = Math.min(3, t.place) - 1; g.rotate(-9 * Math.PI / 180); g.drawImage(im, k * w, 0, w, im.naturalHeight, -d / 2, -d * .55, d, d * 1.1); g.font = P().font(.32 * d); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const q = g.measureText('Hx'), y = (q.fontBoundingBoxAscent - q.fontBoundingBoxDescent) / 2 - .05 * d; g.strokeStyle = '#fffaf0'; g.lineWidth = .05 * d; g.strokeText(t.place, 0, y); g.fillStyle = '#5a3208'; g.fillText(t.place, 0, y); }), p.medal[0], p.medal[1]);
      if (p.signs) t.cats.forEach((q, j) => { const r = p.riders[j], f = Math.min(p.signs, p.signs * (r.w - 4) / (P().measure(q.name, P().font(p.signs, 800)) + 1.2 * p.signs)), w = P().measure(q.name, P().font(f, 800)) + 1.2 * f, h = 1.55 * f; S.pic(s.lift, S.piece(`who|${q.pid}|${q.name}|${f.toFixed(1)}`, [-w / 2, -h / 2, w, h], g => { P().shape(g, -w / 2, -h / 2, w, h, .6 * f); g.fillStyle = '#3b2c70'; g.fill(); P().write(g, q.name, 0, 0, P().font(f, 800), '#fff'); }), r.x, r.y - .1 * p.em); });
    }
    const ribbons = at.ribbons.map(r => { const o = S.pic(front, S.ribbon(r), r.cx, r.cy); o.visible = false; return o; }), letters = at.letters.map((l, i) => { const o = S.group(front, l.x, l.y); S.pic(o, S.wool(l, i, font)); o.rotation = l.turn; o.home = [l.y, l.turn]; return o; });
    const buttons = at.buttons.map((r, i) => S.button({ box: front, ui: null }, { x: r.x, y: r.y, w: r.w, h: r.h, text: m.buttons[i].text, kind: ['hot', 'line', 'leave'][i], size: r.size, el: document.createElement('button') }));
    // The crowns that will fly, as big as they get on the way, and the thread behind them.
    const flights = m.flights.map(({ to, from, wins }, i) => { const b = cats.get(to), a = from && cats.get(from), k = b.w / 120 * 1.9, art = crown(wins, k); return { a, b, from, to, wins, i, k, tex: S.piece(`fly|${wins}|${k.toFixed(2)}`, [art.box[0] - 4, art.box[1] - 4, art.box[2] + 8, art.box[3] + 14], g => P().shadow(g, '#2b123066', 4, 6, () => art.paint(g))) }; });
    S.strand(air, 'crown', '#ffcb45', () => [-99, -99], 1); S.ready({ kinds: ['star', 'pom', 'scrap'], colors: [...Art.wools, '#ffdf5e', '#fff6c4', '#ffffff', '#ff8fc0', '#7ff0e2'] });
    return { garland, crowd, front, air, cats, ribbons, letters, buttons, flights };
  }
  const need = async m => { await Knit.load(); await Knit.need(...files(m)); await document.fonts.ready; }, edges = () => { const probe = Object.assign(document.createElement('i'), { style: 'position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom) 0' }); document.body.append(probe); const s = getComputedStyle(probe), e = [parseFloat(s.paddingTop) || 0, parseFloat(s.paddingBottom) || 0]; probe.remove(); return e; };
  const prepare = async (S, m, wanted) => { await need(m); if (!wanted()) return; const at = layout(m, S.W, S.H, edges()); return S.warm(() => build(S, m, at)); };

  async function open(m, { still, lost }) {
    const t0 = performance.now(); await need(m); if (!still()) return null;
    const holder = document.createElement('div'); holder.id = 'stage'; holder.className = 'getting'; document.getElementById('room').after(holder); let S; try { S = await Knit.open(holder, { lost }); } catch (e) { holder.remove(); throw e; }
    const leave = () => { S.close(); holder.remove(); if (!document.querySelector('#stage')) document.body.classList.remove('drawn'); }; if (!still()) { leave(); return null; }
    const at = layout(m, innerWidth, innerHeight, edges()), had = S.painted(), d = build(S, m, at), made = S.painted() - had, quick = Fx.still.matches, kings = new Set(m.winners), one = pid => d.cats.get(pid);
    // Where a crown sits on a companion, and how big it is there.
    const spot = (c, wins) => { const [x, y] = c.at(), k = c.w / 120; return { x, y: y - 111 * k, k: k * Art.hatSize(wins) }; };
    const ribbon = (i, pop) => { d.ribbons.forEach((o, j) => { o.visible = i === j; }); const o = d.ribbons[i]; if (o && pop && !quick) { o.scale.set(1.25); S.to(o, { scale: 1 }, 300); } S.draw(); };
    const me = {
      S, took: Math.round(performance.now() - t0), at, made, // how many pieces had to be painted
      // Before the crown has flown: the old one on the old head, the lamps on the winner.
      before() { S.turnTo('show'); if (at.lamps.length) d.garland.light(0); S.spell(d.letters); for (const c of d.cats.values()) { if (kings.has(c.pid) && c.cat.worn) c.cat.worn.visible = false; if (c.cat.old) c.cat.old.visible = true; } ribbon(0); if (!m.duo) for (const c of d.cats.values()) if (!kings.has(c.pid) && !c.wore) c.cat.feel('happy', 2200); },
      // As it ends.
      after() { if (!quick && at.lamps.length) S.turnTo('lit'); d.garland.light(1); for (const c of d.cats.values()) { if (c.cat.worn) c.cat.worn.visible = true; if (c.cat.old) c.cat.old.visible = false; } ribbon(d.ribbons.length - 1); },
      dawn() { S.turnTo('lit', 900); S.run(900, v => d.garland.light(v)); },
      // The crown leaves its head, turns in the air with a thread behind it, and lands on the winner. landed: called for each.
      fly(landed) {
        for (const f of d.flights) {
          const { a: from, b: to } = f, b = spot(to, to.wins), a = from ? spot(from, f.wins) : { x: b.x, y: -40, k: b.k * 1.6 }, same = from === to; if (from?.cat.old) from.cat.old.visible = false; if (from && !same) { from.cat.feel('sad', 6000); from.cat.sink(); }
          const up = same ? Math.min(H() * .24, a.y - 60) : from ? Math.max(90, H() * .2) : 0, far = Math.abs(b.x - a.x), way = t => { const e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, q = Math.sin(Math.PI * e); return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - q * up, k: (a.k + (b.k - a.k) * e) * (1 + q * .7), turn: (same || !from || b.x >= a.x ? 1 : -1) * e * 2 * Math.PI }; }, ms = 1900 + Math.min(500, far * .6);
          S.strand(d.air, 'crown', '#ffcb45', t => { const p = way(t); return [p.x, p.y]; }, ms + 600, { ease: 'line', met: ms / (ms + 600) }); const o = S.pic(d.air, f.tex), put = v => { const p = way(v); o.position.set(p.x, p.y); o.rotation = p.turn; o.scale.set(p.k / f.k); }; put(0);
          S.run(ms, put, { ease: 'line', done() { o.destroy(); const c = to.cat; c.worn.visible = true; c.worn.scale.set(2.1); S.to(c.worn, { scale: 1 }, 520, { ease: 'bounce' }); if (!f.i) ribbon(d.ribbons.length - 1, true); S.burst(b.x, b.y - 10, 34, ['#ffdf5e', '#fff6c4', '#ff8fc0', '#7ff0e2'], ['star', 'pom'], 1.1); c.feel('love', 5000); c.hop(.13 * c.w); landed(f.i); } });
          for (let i = 1; i < 14; i++) S.after(ms * i / 14, () => { const p = way(i / 14); S.burst(p.x, p.y, 3, ['#ffdf5e', '#fff6c4', '#ffffff'], ['star'], .35); });
        }
      },
      // Two teams: every crown comes down on the winning side at once.
      rain(landed) { const all = [...kings].map(one); all.forEach(c => { const o = c.cat.worn; if (!o) return; o.visible = true; o.alpha = 0; const y = o.y; S.run(1200, v => { o.alpha = Math.min(1, v * 3); o.y = y - 160 * (1 - v); o.scale.set(1.8 - .8 * v); }, { ease: 'out' }); }); S.after(1200, () => { all.forEach(c => c.cat.hop(.13 * c.w)); landed(0); }); },
      clap(ms) { [...d.cats.values()].filter(c => !kings.has(c.pid)).forEach((c, i) => S.after(250 + i * 120, () => { c.cat.feel('happy', ms); c.cat.clap(ms); })); },
      cheer() { S.confetti(150); S.after(1000, () => { for (const side of [-1, 1]) S.cannon(side, 60); }); },
      feel(pid, mood, ms = 2200) { const c = one(pid); if (!c) return; c.cat.feel(mood, ms); mood === 'sad' ? c.cat.sink() : mood === 'angry' || mood === 'shock' ? c.cat.jolt() : c.cat.hop(.13 * c.w); },
      emote: Troupe.flights(S, d.air, pid => one(pid)?.cat, () => [...d.cats.values()].map(c => c.cat)), companion: pid => one(pid)?.cat, // the reactions of the phones
      // Now and then one of them does something.
      play() { const list = [...d.cats.values()], c = list[Math.floor(Math.random() * list.length)], what = Math.floor(Math.random() * 3); if (what === 0) { c.cat.feel('happy', 1600); c.cat.hop(.12 * c.w); } else if (what === 1) { const s = Math.random() < .5 ? -1 : 1; c.cat.gaze(s, 0); S.after(900, () => c.cat.gaze(-s, 0)); S.after(1800, () => c.cat.gaze(0, 0)); } else { c.cat.feel('happy', 1500); c.cat.clap(1500); } },
      // The real things of the page over the drawn ones: the buttons, and a place for each companion, where a message from its phone flies up.
      page(el) { const put = (e, x, y, w, h) => Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); el.querySelectorAll(':scope>button').forEach((b, i) => { const r = at.buttons[i]; if (!r) return; put(b, r.x, r.y, r.w, r.h); if (d.buttons[i].on !== b) { d.buttons[i].on = b; d.buttons[i].takes(b); } }); for (const c of d.cats.values()) { const e = el.querySelector(`.perch[data-pid="${c.pid}"]`), [x, y] = c.at(); if (e) put(e, x - c.w / 2, y - c.w * 1.15, c.w, c.w * 1.15); } },
      show() { document.body.classList.add('drawn'); holder.className = ''; }, close: leave, give() { holder.remove(); return S; }, // the next drawing goes on with its stage
      get crowned() { return [...d.cats.values()].filter(c => c.cat.worn?.visible || c.cat.old?.visible).map(c => c.pid).sort(); }, get late() { return S.painted() - me.was; },
    };
    function H() { return S.H; } if (!at.ribbons.length) ribbon(-1); me.was = S.painted(); return me;
  }
  const warm = () => Knit.load().then(() => Knit.need(...BASE)).catch(() => {});
  return { open, prepare, warm };
})();
window.Podium = Podium;
