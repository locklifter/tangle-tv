// The count of a round, the final climb and the breath before the winner's name, drawn by knit.js. reveal.js tells the story, when and what; this
// file shows it. `layout` says where everything goes, by plain sums from the size of the screen: nothing is measured on a page. The page keeps only the
// real button and what a screen reader tells.
//   Count.open(m)   m: what reveal.js knows (see startShow). Everything the whole count needs is painted now, nothing is while it runs.
const Count = (() => {
  const P = () => Knit.paint;
  const BASE = ['felt', 'spool', 'spool-gold', 'rim', 'foot', 'rim-gold', 'foot-gold', 'tag', 'sceptre', 'thread-a', 'thread-b', 'thread-c', 'ball-a', 'ball-b'], SKINS = ['', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold'];
  const files = m => [...new Set([...BASE, Knit.day() ? 'cord-d' : 'cord-n', ...P().sceneryFiles(), ...m.players.flatMap(p => p.cats || [[p.cat, p.wore, p.look]]).flatMap(([i, w, l]) => Knit.sheetsIn(Art.cat(i, 'idle', w, l))), ...m.players.map(p => SKINS[m.skin(p)]).filter(Boolean), ...Knit.sheetsIn(Art.crownIcon(3) + m.rounds.map(r => Art.tray(r.size)).join('') + Art.tile(0, 0, 0) + Art.glyph('A', 0, 0)), ...(m.rounds.length ? [3, 4, 5, 6, 7].map(n => Art.cord(n)[0]) : [])])];
  // Before a count begins: what it will need is fetched while the round is still being played.
  const warm = () => Knit.load().then(() => Knit.need(BASE)).catch(() => {});
  const wait = ms => new Promise(ok => setTimeout(ok, ms));

  /* ---------- Where everything goes ---------- */
  // Two ways: a big screen (board, word and list side by side over the spools), a phone upright (one above the other, or side by side when there are many
  // spools or little height). Spools are in em: their own size. Gives, for each moment of the count, the place of each thing.
  const mix = (c, n, d) => `color-mix(in oklab,${c} ${n}%,${d})`, WOOL = ['#ff6f8e', '#ffae42', '#ffe066', '#4fc78f', '#43b4ea', '#a17cf2'], TONE = { n4: '#4fc78f', n5: '#43b4ea', n6: '#a17cf2' }, NAMES = ['#ee4f86', '#e58a00', '#12998a', '#3f7fe6', '#8f55e0'], DOTS = { n4: '#5cc78a', n5: '#58aef0', n6: '#a47df0' };
  const box = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 }), mid = (cx, cy, w, h) => box(cx - w / 2, cy - h / 2, w, h), between = (v, a, b) => Math.max(a, Math.min(b, v));
  // It stops for breath now and then (yield), so that a rehearsal can do it little by little.
  function* layout(m, W, H, [up, low, left], paints, apart) {
    const day = Knit.day(), ink = day ? '#234c56' : '#fff3e2', tile = day ? '#234c56' : '#3b2c70', glow = day ? Knit.css('--halo') : '#3f3179', F = (s, w) => P().font(s, w), M = (t, s, w) => P().measure(t, F(s, w)), fit = (t, s, room, w) => Math.min(s, s * room / Math.max(1, M(t, s, w)));
    const { players, wide } = m, k = players.length, tv = document.body.classList.contains('tvbox'), many = k > 4, team = Math.max(...players.map(p => p.cats?.length || 0)), charted = m.rounds.length > 0, lines = !wide && many ? 2 : 1, per = Math.ceil(k / lines);
    let em = wide ? Math.min(H / 40, W / 51) : W * .033; const lowest = lines > 1 ? 9.1 : wide ? 8.9 : 9.3, head = (lines > 1 ? 5 : 6.8) * 1.16 + .5; // head: a companion and its hat
    const button = (at, cx, cy, h, size) => { const t = m.label(at), w = wide ? 7.2 * em : M(t, size, 900) + 2.9 * size; return { ...mid(wide ? cx - w / 2 : cx, cy, w, h), size, label: t }; };

    /* The panels: c is the side of the board. end: where they stop, and the companions' heads may begin. */
    let c, top, end, base, pad, over = {}, rowH = 0, row;
    if (wide) {
      c = Math.min(.305 * H, .21 * W); pad = .03 * W; const need = c + (lowest + head + 8.5 + 3) * em; top = Math.max(tv ? .063 * H : 62, (H - need) / 2); base = Math.min(.885 * H, top + need - 2.9 * em);
      const gap = .018 * W, x = pad + c + gap, w = W - 2 * x, cx = W / 2; end = top + c;
      over = { chart: box(pad, top, c, c), cards: [box(x, top, w, c), box(W - pad - c, top, c, c)], line: mid(W / 2, base + 1.5 * em, .652 * W, 1.9 * em), t: 1.05 * em, le: em, kick: [cx, top + .12 * c, Math.max(13, .086 * c), w - 2 * em], word: [cx, top + .44 * c, Math.min(.09 * H, .3 * c), w - 2 * em], got: [cx, top + .79 * c, .11 * c, w - 2 * em] }; row = at => button(at, W - pad, base + 1.5 * em, Math.max(2.25 * em, tv ? 0 : 40), .95 * em);
    } else {
      const h = H < 700 ? 46 : 52, y = H - low - h - between(.055 * H, 12, 47); base = y - (H < 700 ? 14 : 19); top = up + 62; row = at => button(at, W / 2, y + h / 2, h, 16);
      c = Math.min(.385 * W, base - (lowest + head + 3) * em - top - 190); const side = charted && (many || c < 110);
      if (!charted) { c = 0; end = top + 132; if (lines > 1) { rowH = (base - end) / 2; em = Math.min(em, rowH / (lowest + head + 1)); } }
      else if (side) {
        c = between(base - top - lines * (lowest + head + 2) * em - 8, 104, Math.min(.37 * W, 156)); end = top + c + 4; rowH = (base - end) / lines; em = Math.min(em, rowH / (lowest + head + .8)); const x = 14 + c + 12, w = W - x - 14, cx = x + w / 2;
        over = { chart: box(14, top, c, c), cards: [], line: mid(cx, top + 9, w - 24, 22), t: 13, le: 13, kick: [cx, top + .235 * c, Math.min(15, .14 * c), w], word: [cx, top + .5 * c, Math.min(28, .245 * c), w], got: c > 135 ? [cx, top + .72 * c, 14, w] : null, rows: [x, top + c - 16, w] };
      } else { const y = top + 6 + c; over = { chart: box(W / 2 - c / 2, top + 6, c, c), cards: [], line: mid(W / 2, y + 15, W - 56, 24), t: 14.7, le: 14, kick: [W / 2, y + 43, 20, W - 40], word: [W / 2, y + 92, Math.min(40, W * .097), W - 28], got: [W / 2, y + 136, 17, W - 28], rows: [14, y + 170, W - 28] }; end = y + 188; }
    }
    const spot = over.word && { cx: over.word[0], room: over.word[3], top: over.kick[1] + over.kick[2] * .85, low: over.got ? over.got[1] + over.got[2] * .95 : over.word[1] + over.word[2] * .95 }; // where a bonus is told: over the word and why it is worth more
    if (!charted && wide) end = top + .24 * H; if (staged(m) && m.stops.includes('climb')) end = Math.max(end, .33 * H);

    /* The spools: the same floor and the same widths in every moment, so that nobody walks. */
    const room = wide ? W * .955 : W - 22, dx = Math.min(team ? 20.7 * em : tv && wide && !many ? 12.8 * em : 10.2 * em, room / per), bold = tv && wide && !many && !team, w = Math.min(team ? 20 * em : bold ? 12 * em : 9.5 * em, dx - (wide ? .7 : .3) * em), rider = team ? Math.min(5.4 * em, w / team * .9) : Math.min((lines > 1 ? 5 : 6.8) * em, w);
    const reach = between((lines > 1 || rowH ? rowH : base - end) / em - lowest - head, .8, 8.8), lift = !many && reach > 2.3 ? 1.7 : 0;
    const spools = at => players.map((p, i) => {
      const r = Math.floor(i / per), n = Math.min(per, k - r * per), cloth = w * (team ? .62 : .81), size = Math.min(1.45, 1.47 * cloth / em / Math.max(4, [...p.name].length)), award = at === 'award', lo = lowest + (award ? lift : 0), far = reach - (award ? lift : 0), won = award && m.winners.includes(p.pid), tall = (11 - lo) / far;
      return { pid: p.pid, em, x: W / 2 + (i - r * per - (n - 1) / 2) * dx, y: base - (lines - 1 - r) * rowH, w, low: lo * em, range: far * em, tag: [1.85 * em, cloth, (4.11 + size) * em], sum: [(bold ? 3.6 : 3.37) * em, (bold ? 2.9 : 2) * em], name: [(bold ? 5.05 + size / 2 : 4.3 + size / 2) * em, size * em], count: [(4.87 + size) * em, .95 * em, bold], sc: tall <= 0 ? -1 : Math.min(.98, tall), won: [(6.55 + size) * em, 1.75 * em], held: won ? 9.4 * em : 0,
        riders: (p.cats || [0]).map((_, j, all) => ({ x: (j - (all.length - 1) / 2) * rider * .85, y: (won ? -.1 : .4) * em, w: rider })) };
    });

    /* What is written. */
    const said = (text, [cx, cy, size, wid], kind) => { const s = fit(text, size, wid, kind), w = M(text, s, kind); return { kick: mid(cx, cy, w, s * 1.3), say: g => P().write(g, text, cx, cy, F(s, kind), kind || day ? ink : '#ffdf5e', { glow }) }; };
    const names = (ids, from, to) => { // who won, in big letters of wool, and the ribbon under it
      const t = m.spoils(ids), cap = wide ? .125 * H : W * .14, wid = wide ? W * .8 : W - 34; if (!t.ribbon) { const s = fit(t.title, Math.min(.075 * H, cap), wid * .8); return { slam: { ...mid(W / 2, (from + to) / 2, M(t.title, s), s * 1.2), text: t.title, size: s } }; }
      const e0 = wide ? .03 * H : 16, e = Math.min(e0, e0 * (wid - 6) / (M(t.ribbon, e0, 900) + 8.6 * e0)), rh = 2.9 * e, words = t.title.split(' '), ways = [[t.title]]; if (!wide) for (let i = 1; i < words.length; i++) ways.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
      const best = ways.map(ls => ({ ls, f: Math.min(cap, (to - from - rh - .6 * e) / (1.12 * ls.length + .35), ...ls.map(l => fit(l, cap, wid))) })).reduce((a, b) => b.f > a.f * 1.08 ? b : a), f = best.f, all = 1.12 * f * best.ls.length + .25 * f + rh + .5 * e, y0 = from + Math.max(0, (to - from - all) * (wide ? .3 : .45)); let i = 0;
      const letters = best.ls.flatMap((l, n) => { let x = W / 2 - M(l, f) / 2; return [...l].flatMap(c => { const a = M(c, f), at = x + a / 2; x += a; return c === ' ' ? [] : [{ x: at, y: y0 + (1.12 * n + .58) * f, text: c, f, ink: NAMES[i % 5], turn: (i++ % 2 ? 3 : (i % 5 - 2) * 1.4) * Math.PI / 180 }]; }); });
      const tw = M(t.ribbon, e, 900), rw = tw + 4.7 * e, r = mid(W / 2, y0 + 1.12 * f * best.ls.length + .25 * f + rh / 2, rw, rh); return { letters, font: F(1).replace(/^.*?px /, ''), ribbon: { ...r, em: e, text: t.ribbon, sign: g => { const im = P().im('sceptre'), H = 3.4 * e; g.translate(-rw / 2 + 1.75 * e, 0); g.rotate(14 * Math.PI / 180); g.drawImage(im, -H * 55 / 244, -H / 2, H * 110 / 244, H); }, paint: g => P().write(g, t.ribbon, -rw / 2 + 3.2 * e + tw / 2, 0, F(e, 900), '#fffaf0') } };
    };
    const out = {};
    for (const at of m.stops) {
      const p = out[at] = { row: row(at), towers: spools(at) }; p.label = p.row.label;
      if (at === 'tell') {
        if (!charted) { Object.assign(p, said(m.title(at), [W / 2, top + (wide ? .03 * H : 22), wide ? .034 * H : 21, W - 40])); continue; }
        Object.assign(p, { chart: over.chart, cord: c, cards: over.cards, column: wide, words: {}, looks: {}, got: over.got, gift: spot, line: { ...over.line, t: over.t, em: over.le } }, said(m.title(at), over.kick, wide ? 800 : undefined));
        for (const x of m.words) {
          yield; const n = x.letters.length, key = n + x.cls, f = Math.min(over.word[2], over.word[3] / Math.max(n, wide ? 7 : 1) / 1.17); p.words[key] ||= x.letters.map((_, i) => { const lost = x.cls === 'lost', w = x.cls === 'n7' ? WOOL[i % 6] : TONE[x.cls]; return { x: over.word[0] + (i - (n - 1) / 2) * 1.17 * f, y: over.word[1], w: 1.12 * f, f, bg: lost ? '#cdb7a6' : w ? mix(w, 78, '#fff') : '#ffffff', ink: lost ? '#6b4a55' : tile, edge: lost ? '#9b8172' : w ? mix(w, 65, '#2a1c4d') : '#ffd46a', r: .32 * f, cross: lost }; });
          const q = x.got; if (q && over.got && !paints.got[q.key]) { const [cx, cy, s, room] = over.got, by = '×' + q.n, pw = M(by, s) + .95 * s, tw = q.text ? M(q.text, s) + .45 * s : 0, short = tw + pw > room, all = (short ? 0 : tw) + pw, h = 1.5 * s; paints.got[q.key] = { at: [cx, cy], w: all, h, paint: g => { if (!short && q.text) P().write(g, q.text, -all / 2 + tw / 2 - .2 * s, 0, F(s), ink, { glow }); const a = all / 2 - pw; P().shape(g, a, -h / 2 + .13 * s, pw, h, .6 * s); g.fillStyle = q.gold ? '#b57708' : '#7d1540'; g.fill(); P().shape(g, a, -h / 2, pw, h, .6 * s); g.fillStyle = q.gold ? '#ffc42e' : '#c22a63'; g.fill(); P().write(g, by, a + pw / 2, 0, F(s), q.gold ? '#46308f' : '#fff'); } }; }
          const w = TONE[x.tone], dead = x.tone === 'dead'; p.looks[x.tone] ||= wide ? { dot: DOTS[x.tone] || '#d9c8ae' } : { bg: dead ? '#efdcc6' : w ? mix(w, 72, '#fff') : day ? '#d9f0e2' : '#66549f', ink: dead ? '#7a626b' : w || x.tone === 'n7' ? '#2a1c4d' : ink, edge: dead ? '#0002' : x.tone === 'n7' ? '#7a4fc0' : w ? mix(w, 65, '#2a1c4d') : day ? '#a9d6bf' : '#3d2f6e', r: 12 };
        }
        if (wide) { const b = over.cards[1], n = tv ? 4 : 6, h = (tv ? .172 : .1147) * c, s = (tv ? .1 : .0758) * c, y = b.y + .075 * c, foot = .166 * c; p.rows = { all: Array.from({ length: n }, (_, i) => box(b.x + .085 * c, y + i * h, .83 * c, h)), font: F(s, 800), size: s, ink, alpha: 1, h }; const t = box(b.x + .086 * c, b.y + c - foot - .04 * c, .828 * c, foot); p.told = { ...t, big: F(.1117 * c), small: F(.0827 * c, 800), size: .0827 * c, ink, line: Math.max(1.5, .009 * c), right: false }; }
        else { const [x, cy, wid] = over.rows; p.rows = { all: [box(x, cy - 15.6, 60, 31.2)], frame: box(x, cy - 17, wid - 60, 34), font: F(16, 800), size: 16, ink, alpha: .8, pad: 12, h: 31.2, gap: 8 }; p.told = { ...box(x + wid - 56, cy - 9, 56, 18), big: F(18), small: F(13, 800), size: 13, ink, line: 0, right: true }; }
        p.line.own = m.cut;
      }
      if (at === 'award') { const to = wide ? base - (lowest + reach + head + 1) * em : end, span = [wide ? (tv ? .045 * H : 58) : top, Math.max(to, top + (wide ? .2 * H : 120))]; Object.assign(p, names(m.winners, ...span)); if (apart) { p.each = []; for (const x of players) { yield; p.each.push(names([x.pid], ...span)); } } } // whoever wins, the name is ready
      if (at === 'climb' || at === 'hush') {
        const t = m.title(at), big = staged(m), size = big ? (at === 'hush' ? .07 : .056) * H : wide ? .06 * H : 32, z = Math.min(size, size * (W * .94) / (M(t, size) + 2.6 * size)); p.kick = { cy: big ? (at === 'hush' ? .105 : .09) * H : top + (wide ? .05 * H : 30), size: z };
        if (at === 'climb') { p.says = {}; for (const t of m.says) { yield; const s = big ? .039 * H : 17, ls = P().lines(t, F(s), big ? W * .84 : W - 70), tw = Math.max(...ls.map(l => M(l, s))), h = (ls.length * 1.2 + .95) * s; p.says[t] = { ...mid(W / 2, big ? H * .975 - h / 2 : top + 92, tw + 2.5 * s, h), em: s, paint: g => ls.forEach((l, i) => P().write(g, l, 0, (i - (ls.length - 1) / 2) * 1.2 * s, F(s), big ? '#fff' : ink)) }; } }
        if (at === 'hush' && !big) { const s = 48; p.dots = [-1, 0, 1].map(i => ({ ...mid(W / 2 + i * .9 * s, top + (wide ? .17 * H : 96), s * .6, s), ink: '#fff' })); }
      }
    }
    return out;
  }
  const staged = m => m.wide && m.players.length > 1;

  // A rehearsal: while a round is played, the count that follows is laid out and painted out of sight on the same stage (S), a little at a time, with every
  // letter of the board. The stage keeps its pieces, so that the real count has almost nothing left to paint. Tells how long it took, and the longest picture.
  let rehearsing = null, scene = null; // scene: the room as it was last painted
  const rehearse = (m, still, S) => rehearsing ||= (async () => {
    const t0 = performance.now(); let w = t0, longest = 0, on = true; const f = t => { longest = Math.max(longest, t - w); w = t; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); let d = null;
    try { d = await open(m, { still, apart: S }); if (d) { await d.aside.done(); d.close(); } } catch (e) { console.warn('rehearsal', e); d?.close(); } rehearsing = null; on = false; return `${Math.round(performance.now() - t0)}_longest-${Math.round(longest)}`;
  })();

  async function open(m, { lost, still, from, apart = null }) { // still(): is this count still wanted? apart: the stage of a rehearsal
    const clock = { at: performance.now() }, lap = k => { const t = performance.now(); clock[k] = Math.round((clock[k] || 0) + t - clock.at); clock.at = t; }; if (!apart) await rehearsing; lap('wait');
    await Knit.load(); await Knit.need(...files(m)); await document.fonts.ready; if (!still()) return null; lap('load');
    const holder = document.createElement('div'); holder.id = 'stage'; holder.className = 'getting'; if (!apart) document.getElementById('room').after(holder);
    const leave = () => holder.remove(), W = innerWidth, H = innerHeight, day = Knit.day(), probe = Object.assign(document.createElement('i'), { style: 'position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom) env(safe-area-inset-left)' }); document.body.append(probe); const safe = getComputedStyle(probe), edge = ['Top', 'Bottom', 'Left'].map(k => parseFloat(safe['padding' + k]) || 0); probe.remove();
    const paints = { got: {} }, staged = m.wide && m.players.length > 1, plans = layout(m, W, H, edge, paints, !!apart); let places, worked = performance.now();
    for (;;) { const p = plans.next(); if (p.done) { places = p.value; break; } if (apart && performance.now() - worked > 5) { await wait(20); if (!still()) return null; worked = performance.now(); } } lap('lay');

    /* ---------- The stage and its pieces ---------- */
    let S = apart; if (!S) try { S = await Knit.open(holder, { lost, from }); } catch (e) { leave(); throw e; } lap('stage');
    // Between two parts: a rehearsal lets the screen one is looking at have its turn. gone: nobody wants this count any more.
    const aside = apart && S.aside(still), drop = () => { if (aside) aside.close(); else { S.close(); leave(); } }, gone = async () => { if (aside) { aside.leave(); await wait(45); } if (!still()) { drop(); return true; } aside?.enter(); return false; }; if (!still()) { drop(); return null; } aside?.enter(); try {
    const floor = (g, p) => { if (!m.wide) return; const t = p.towers, em = t[0].em, mid = (t[0].x + t.at(-1).x) / 2, w = Math.min(W * .96, (t.length * 10.2 + 1.6) * em), y = Math.round(t[0].y / 4) * 4; g.save(); g.translate(mid, y); g.scale(1, .75 * em / (w / 2)); const G = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); G.addColorStop(0, '#2a163066'); G.addColorStop(.55, '#2a163066'); G.addColorStop(1, '#2a163000'); g.fillStyle = G; g.fillRect(-w / 2, -w / 2, w, w); g.restore(); };
    const veil = g => { let c = '#170d33'; if (m.wide) { c = g.createLinearGradient(0, 0, 0, H); if (day) { c.addColorStop(.38, '#e6f0e9'); c.addColorStop(.72, '#e6f0e900'); g.globalAlpha = .62; } else { c.addColorStop(.38, '#2c1f5cb0'); c.addColorStop(.72, '#170d3366'); } } else g.globalAlpha = day ? 0 : .4; g.fillStyle = c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
    const dark = (g, to) => { const r = Math.hypot(W, H) / 2; g.save(); g.translate(W / 2, H / 2); g.scale(W / Math.hypot(W, H) * 1.414, H / Math.hypot(W, H) * 1.414); const G = g.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(.45, '#160c3600'); G.addColorStop(1, to); g.fillStyle = G; g.fillRect(-W, -H, 2 * W, 2 * H); g.restore(); };
    // The room is the same from count to count: it is painted once. Its canvas is of the same kind as the one it is laid on.
    const by = Knit.next('back'), kind = [document.body.dataset.scene, document.body.dataset.place, W, H, S.k, by.soft].join('|'), room = () => { if (scene?.kind === kind) return; const c = document.createElement('canvas'); scene = { kind, c }; c.width = Math.round(W * S.k); c.height = Math.round(H * S.k); const g = c.getContext('2d', by.soft ? { willReadFrequently: true } : undefined); g.setTransform(S.k, 0, 0, S.k, 0, 0); g.imageSmoothingQuality = 'high'; P().scenery(g, W, H); };
    if (aside && scene?.kind !== kind) { // in bands too
      const c = document.createElement('canvas'), n = 16; c.width = Math.round(W * S.k); c.height = Math.round(H * S.k); const g = c.getContext('2d', by.soft ? { willReadFrequently: true } : undefined); g.setTransform(S.k, 0, 0, S.k, 0, 0); g.imageSmoothingQuality = 'high';
      for (let i = 0; i < n; i++) aside.job(() => { const a = Math.round(c.height * i / n) / S.k, b = Math.round(c.height * (i + 1) / n) / S.k; g.save(); g.beginPath(); g.rect(0, a, W, b - a); g.clip(); P().scenery(g, W, H); g.restore(); if (i === n - 1) scene = { kind, c }; });
    }
    for (const at of m.stops) {
      const p = places[at], ends = m.wide ? [p.towers[0], p.towers.at(-1)].map(t => [t.em, Math.round(t.x), Math.round(t.y / 4)]) : 0; S.back(g => { room();
        g.drawImage(scene.c, 0, 0, W, H); if (at === 'hush') { g.globalAlpha = .82; g.fillStyle = '#170d33'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } else veil(g); if (staged && (at === 'climb' || at === 'hush')) dark(g, at === 'hush' ? '#160c36c0' : '#160c3680'); floor(g, p);
        for (const c of p.cards || []) { if (!m.wide) { P().shape(g, c.x, c.y, c.w, c.h, 14); g.fillStyle = day ? '#fff8ea' : '#3b2c70'; g.globalAlpha = .7; g.fill(); g.globalAlpha = 1; } P().card(g, c.x, c.y, c.w, c.h, { cord: p.cord }); }
        if (p.line) { const { x, cy, w, t } = p.line; P().shape(g, x, cy - t / 2, w, t, t); g.fillStyle = m.wide ? '#6b5a4a66' : '#8a9a9455'; g.fill(); g.save(); g.clip(); g.translate(x, cy - t / 2); const im = P().im('thread-c'), u = t * im.naturalWidth / im.naturalHeight; for (let a = 0; a < w; a += u) g.drawImage(im, a, 0, u + .3, t); g.restore(); }
        if (p.told?.line) { const y = p.told.y + p.told.line / 2; g.strokeStyle = '#e7d2b0'; g.lineWidth = p.told.line; g.setLineDash([p.told.line * 2.4, p.told.line * 2]); g.beginPath(); g.moveTo(p.told.x, y); g.lineTo(p.told.x + p.told.w, y); g.stroke(); g.setLineDash([]); }
        if (p.slam) P().title(g, p.slam.text, p.slam.cx, p.slam.cy, Math.min(p.slam.size, W * .09), p.slam.cy);
      }, at, by, JSON.stringify([kind.replace(/\|[^|]*$/, ''), m.wide, at === 'climb' || at === 'hush' ? at + staged : '', ends, p.towers.length, p.cards, p.cord, p.line && [p.line.x, p.line.cy, p.line.w, p.line.t], p.told && [p.told.x, p.told.y, p.told.w, p.told.line], p.slam])); if (await gone()) return null;
    }
    lap('back'); const box = S.root.box, signs = S.group(box), lamps = S.group(box), sky = S.group(box), threads = S.group(box), crowd = S.group(box), front = S.group(box), me = { S, aside, places, get at() { return at; } };
    let at = m.now(), here = places[at], word = null; S.turnTo(at);
    // The line at the top, apart from the picture behind: the next round has another one. The same words in the same place stay as they are from moment to moment.
    const lines = new Map(), sign = ms => { const key = here.sign; for (const [id, o] of lines) if (ms) S.to(o, { alpha: id === key ? 1 : 0 }, ms, { ease: 'sine' }); else o.alpha = id === key ? 1 : 0; };
    for (const s of m.stops) { const p = places[s], r = p.kick; if (!p.say) continue; const id = p.sign = [m.title(s), r.x, r.y, r.h].map(v => v.toFixed?.(1) ?? v).join('|'); if (!lines.has(id)) lines.set(id, S.pic(signs, S.piece('sign|' + id, [-r.w / 2 - 24, -r.h / 2 - 16, r.w + 48, r.h + 40], g => { g.translate(-r.cx, -r.cy); p.say(g); }), r.cx, r.cy)); } sign(0);

    // Spools. Those of the last moment are the tallest: the thread is painted long enough for all of them.
    const spools = new Map(), who = pid => spools.get(pid);
    for (const [i, t] of here.towers.entries()) {
      const p = m.players[i], cats = p.cats || [[p.cat, p.wore, p.look]], long = Math.max(...m.stops.map(s => places[s].towers[i].low + places[s].towers[i].range)), win = m.winners.includes(p.pid), scs = (p.got || 0) + (win ? 1 : 0), aw = places.award?.towers[i], won = t.won || aw?.won;
      const s = S.spool(crowd, t.x, t.y, t.em, { c: m.colour(p), skin: p.cats ? 0 : m.skin(p), name: p.name, digits: m.secret ? '?0123456789' : '0123456789', letters: m.small, gild: win, paws: !!places.award, moods: ['idle', 'happy', 'sad', 'love', ...(places.hush ? ['shock'] : [])], plan: { ...t, long, won: scs && won ? [won[0], won[1], scs, t.sc, win] : null, riders: t.riders.map((r, j) => ({ ...r, i: cats[j][0], wins: cats[j][1] || 0, look: cats[j][2] })) } });
      s.plan = t; s.bub = null; s.pid = p.pid; spools.set(p.pid, s); s.sceptres = scs; if (await gone()) return null;
      if (win && aw?.held) { const h = aw.held, w = h * 110 / 244, hold = S.group(s.lift, 0, 0), o = S.pic(hold, S.piece('held|' + Math.round(h), [-w / 2 - 6, -h / 2 - 6, w + 12, h + 20], g => P().shadow(g, '#0006', h * .04, h * .04, () => g.drawImage(P().im('sceptre'), -w / 2, -h / 2, w, h)))); hold.visible = false; s.held = { hold, o, x: t.w / 2 + .9 * t.em - w / 2 - (p.cats ? 1.1 * t.em : 0), y: aw.riders[0].y - aw.riders[0].w * 1.15 - .9 * t.em + h / 2 }; }
    }

    /* ---------- What a word needs ---------- */
    const tell = places.tell; let boards = new Map(), tiles = [], rows = [], n1 = null, n2 = null, run = null, got = null; const gifts = [];
    const bubble = (text, by, none, small) => { const f = (small ? 1.6 : 2) * here.towers[0].em, w = P().measure(text, P().font(f)) + f, h = 1.42 * f; return S.piece(`bub|${text}|${by ? by.n + (by.au ? 'g' : '') : ''}|${none}|${Math.round(f)}`, [-w / 2 - 4, -h / 2 - f * .7, w + f * 1.6, h + f * .95], g => { const c = none ? ['#cdb7a6', '#8d7566'] : ['#ffdf5e', '#b06f08']; P().shape(g, -w / 2, -h / 2 + .12 * f, w, h, .6 * f); g.fillStyle = c[1]; g.fill(); P().shape(g, -w / 2, -h / 2, w, h, .6 * f); g.fillStyle = c[0]; g.fill(); P().write(g, text, 0, -.02 * f, P().font(f), '#3b2340'); if (by) { const q = .62 * f, t = '×' + by.n, W = P().measure(t, P().font(q)) + .9 * q; g.translate(w / 2 + .1 * f, -h / 2 - .02 * f); g.rotate(.17); P().shape(g, -W / 2, -.75 * q + .14 * q, W, 1.5 * q, q); g.fillStyle = '#7d1540'; g.fill(); P().shape(g, -W / 2, -.75 * q, W, 1.5 * q, q); g.fillStyle = '#c22a63'; g.fill(); P().write(g, t, 0, 0, P().font(q), by.au ? '#ffb300' : '#fff'); } }); };
    const many = m.players.length > 4, felt = (b, f) => S.piece(`tile|${b.bg}|${b.edge}|${b.w.toFixed(1)}|${f.toFixed(1)}`, [-b.w / 2, -f * .66, b.w, f * 1.48], g => { P().patch(g, '', 0, 0, b.w, f * 1.32, f, b.bg, b.edge); });
    const glyph = (b, l) => S.piece(`gl|${l}|${b.ink}|${b.f.toFixed(1)}|${b.cross}`, [-b.w / 2, -b.f * .66, b.w, b.f * 1.32], g => { P().thready(g, l, 0, -.02 * b.f, b.f, b.ink); if (b.cross) { g.fillStyle = b.ink; g.fillRect(-b.w / 2, -.02 * b.f, b.w, .07 * b.f); } });
    const leaf = b => S.piece(`leaf|${b.w.toFixed(1)}|${b.f.toFixed(1)}`, [-b.w / 2 - .6 * b.f, -1.2 * b.f, b.w + 1.2 * b.f, 2.4 * b.f], g => { const h = b.f * 1.32, x = -b.w / 2, y = -h / 2, r = Math.min(b.r, b.f * .34), e = .07 * b.f; P().shadow(g, '#ffc400b0', 0, .4 * b.f, () => { P().shape(g, x - e, y - e, b.w + 2 * e, h + 2 * e + .1 * b.f, r + e); g.fillStyle = '#fff8d8'; g.fill(); }); P().shape(g, x, y + .1 * b.f, b.w, h, r); g.fillStyle = '#a86a00'; g.fill(); const G = g.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, '#fff3b0'); G.addColorStop(.62, '#ffc71f'); G.addColorStop(1, '#f5a800'); P().shape(g, x, y, b.w, h, r); g.fillStyle = G; g.fill(); });
    const spark = (g, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .3 : r; g.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } g.closePath(); g.fillStyle = '#fff'; g.fill(); };
    const star = s => S.piece('star|' + s, [-s / 2, -s / 2, s, s], g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? s * .21 : s * .5; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.fillStyle = '#f0ab00'; g.fill(); });
    const goldInk = '#5a3500', rainbow = ['#ff9db2', '#ffc878', '#ffeb99', '#8bdcb6', '#85cff1', '#bfa5f7'];
    if (tell) {
      word = S.group(front); const list = S.group(front), top = Math.max(0, ...m.words.map(x => x.letters.length));
      for (const r of m.rounds) { const c = tell.chart, b = S.board(front, c.x, c.y, c.w, { n: r.size, letters: r.letters, gold: r.gold ?? -1 }); b.box.visible = false; boards.set(r.n, b); if (await gone()) return null; }
      for (let i = 0; i < top; i++) { const o = S.group(word); tiles.push({ o, back: S.pic(o, S.app.stage.texture || PIXI.Texture.EMPTY), face: S.pic(o, PIXI.Texture.EMPTY) }); o.visible = false; }
      if (await gone()) return null; for (const x of m.words) { if (aside && await gone()) return null; const set = tell.words[x.letters.length + x.cls]; x.letters.forEach((l, i) => { const b = set[i]; if (x.gilt.includes(i)) { leaf(b); glyph({ ...b, ink: goldInk }, l); } else { felt(b, b.f); glyph(b, l); } }); for (const pid of x.who) { const t = m.bub(x, pid); bubble(t.text, t.by, t.none, many); } }
      if (await gone()) return null; for (const [key, v] of Object.entries(paints.got)) v.tex = S.piece('got|' + key, [-v.w / 2 - 10, -v.h / 2 - 12, v.w + 20, v.h + 24], v.paint);
      got = S.pic(word, PIXI.Texture.EMPTY); got.visible = false; word.sparkle = S.pic(word, S.piece('spark', [-12, -12, 24, 24], g => { g.shadowColor = '#b87400'; g.shadowBlur = 3; spark(g, 11); })); word.sparkle.visible = false;
      if (tell.rows) { const r = tell.rows; list.alpha = r.alpha; if (!tell.column) for (const [tone, b] of Object.entries(tell.looks)) for (const part of [0, 1, 2]) pill(tone, b, part, r.h); const shown = tell.column ? r.all.length : 8; for (let i = 0; i < shown + 1; i++) { const o = S.group(list), row = { o, say: null, info: null }; row.pill = tell.column ? [S.pic(o, PIXI.Texture.EMPTY)] : [0, 1, 2].map(() => S.pic(o, PIXI.Texture.EMPTY)); row.word = {}; row.pts = {}; row.star = S.pic(o, star(Math.round(r.size * .85))); row.star.visible = false; o.visible = false; rows.push(row); } const letters = m.words.map(x => x.say).join(''); for (const ink of new Set(tell.column ? [r.ink] : Object.values(tell.looks).map(l => l.ink))) { typed(rows[0], ink, r).ready(letters + '0123456789'); } }
      if (tell.told) { const t = tell.told; const o = word.told = S.group(front); n1 = S.type(o, 0, t.cy + t.line / 2, t.big, t.ink); n2 = S.type(o, 0, t.cy + t.line / 2, t.small, t.ink); n1.ready('0123456789'); n2.ready(m.small); }
      if (tell.gift) for (const b of m.gifts || []) { // a bonus: a piece of cloth that hangs where the words were
        const { cx, top, low, room } = tell.gift, h = low - top, long = b.kind === 'long', f1 = Math.min(.37 * h, .37 * h * (room - .5 * h) / P().measure(b.title, P().font(.37 * h))), f2 = Math.min(.27 * h, .27 * h * (room - .5 * h) / P().measure(b.text, P().font(.27 * h))), w = Math.max(P().measure(b.title, P().font(f1)), P().measure(b.text, P().font(f2))) + .5 * h, tall = .94 * h;
        const o = S.pic(front, S.piece(`said|gift|${b.title}|${b.text}|${Math.round(h)}`, [-w / 2 - 12, -h / 2 - 12, w + 24, h + 36], g => { P().cloth(g, { w, h: tall, r: .2 * h, c: long ? '#ffd45c' : '#a9e3cf', e: long ? '#c2820f' : '#4d9a83', lip: .06 * h, seam: long ? '#fff6dc' : '#ffffffc0', felt: 200 }); P().write(g, b.title, 0, -.19 * h, P().font(f1), '#3b2340'); P().write(g, b.text, 0, .22 * h, P().font(f2), long ? '#7a3d00' : '#17493f'); }), cx, (top + low) / 2); o.visible = false; gifts.push(o); for (const pid of b.who) bubble('+' + b.n, null, false, many);
      }
      if (tell.line) line();
      me.column = list;
    }
    function pill(tone, b, part, h) { const r = Math.min(b.r, h / 2); return S.piece(`pill|${tone}|${part}|${Math.round(h)}`, [0, 0, part === 1 ? 40 : r, h + 3], g => { const w = part === 1 ? 40 : 2 * r; if (part === 2) g.translate(-r, 0); const go = (y, c) => { if (part === 1) { g.beginPath(); g.rect(-1, y, 42, h); } else P().shape(g, 0, y, w, h, r); g.fillStyle = c; g.fill(); }; go(3, b.edge); let c = b.bg; if (tone === 'n7') { if (part === 1) { c = g.createLinearGradient(0, 0, 40, 0); rainbow.forEach((q, i) => c.addColorStop(i / 5, q)); } else c = rainbow[part ? 5 : 0]; } go(0, c); }); }
    function typed(row, ink, r) { return row.word[ink] ||= S.type(row.o, 0, 0, r.font, ink); }
    function typed2(row, ink, r) { return row.pts[ink] ||= S.type(row.o, 0, 0, r.font, ink, { align: 'right' }); }

    // The thread of the count: as much of it as has been told is shown, and a ball of yarn rolls at its end.
    function line() {
      const { x, cy, w, t, em } = tell.line, cut = S.snap(w * m.cut), pieces = [], band = (name, a, b) => { if (b - a < 1 && !apart) return; /* painted whole, shown in part */ const tex = S.piece('run|' + name, [0, -t / 2, w, t], g => { P().shape(g, 0, -t / 2, w + t, t, t / 2); g.clip(); const im = P().im(name), u = t * im.naturalWidth / im.naturalHeight; for (let q = 0; q < w; q += u) g.drawImage(im, q, -t / 2, u + .3, t); }, true); if (b - a < 1) return; const f = tex.frame, part = new PIXI.Texture({ source: tex.source, frame: new PIXI.Rectangle(f.x + a, f.y, b - a, f.height), defaultAnchor: tex.defaultAnchor, dynamic: true }), o = S.pic(front, part, x + a, cy); pieces.push({ o, part, a, b }); };
      band('thread-a', 0, cut); band('thread-b', cut, w); let knob = null; if (m.both) knob = S.pic(front, S.piece('knob', [-.8 * em, -.8 * em, 1.6 * em, 1.7 * em], g => { const u = 1.4 * em / 10, dot = (a, b, r, c) => { g.beginPath(); g.arc((a - 5) * u, (b - 5) * u, r * u, 0, 7); g.fillStyle = c; g.fill(); }; P().shadow(g, '#0004', .1 * em, .1 * em, () => dot(5, 5, 5, '#ffd24a')); g.beginPath(); g.arc(0, 0, 3.9 * u, 0, 7); g.strokeStyle = '#c98f16'; g.lineWidth = .5 * u; g.stroke(); for (const [a, b] of [[3.7, 3.7], [6.3, 3.7], [3.7, 6.3], [6.3, 6.3]]) dot(a, b, .8, '#8a5a10'); }), x + cut, cy);
      const size = 2.3 * em, ball = S.group(front, x, cy), two = ['ball-a', 'ball-b'].map(n => S.pic(ball, S.piece(n, [-size / 2, -size / 2, size, size], g => g.drawImage(P().im(n), -size / 2, -size / 2, size, size)))); let p = 0;
      const put = v => { p = v; for (const q of pieces) { const long = Math.max(0, Math.min(q.b, v * w) - q.a); q.o.visible = long > .5; q.part.frame.width = Math.max(.5, long); q.part.update(); q.o.anchor.x = 0; } ball.x = x + v * w; ball.rotation = v * Math.PI * 8; };
      run = { put, go: null, to(v, own, ms = 350) { const a = p; run.go?.stop?.(); run.go = S.run(ms, q => put(a + (v - a) * q), { ease: 'out' }); two[0].visible = !own; two[1].visible = own; }, knob, parts: [...pieces.map(q => q.o), ball, ...(knob ? [knob] : [])] }; put(0); two[1].visible = false; for (const q of pieces) me.undo = [...(me.undo || []), () => q.part.destroy()];
    }

    /* ---------- The end of a round, the climb, the breath ---------- */
    if (await gone()) return null;
    const end = S.group(front); let prize = null, says = null, shown = null, rank = new Map(), buttons = {}, last = null, rest = null;
    if (places.award) { const a = places.award, aw = end.award = S.group(end); aw.visible = false; for (const e of a.each || []) { (e.letters || []).forEach((l, i) => S.wool(l, i, e.font)); if (e.ribbon) S.ribbon(e.ribbon); if (await gone()) return null; }
      aw.letters = (a.letters || []).map((l, i) => { const o = S.group(aw, l.x, l.y); S.pic(o, S.wool(l, i, a.font)); o.rotation = l.turn; o.home = [l.y, l.turn]; return o; }); if (a.ribbon) aw.ribbon = S.pic(aw, S.ribbon(a.ribbon), a.ribbon.cx, a.ribbon.cy); }
    if (places.climb || places.hush) {
      if (places.climb) { says = S.pic(end, PIXI.Texture.EMPTY); says.visible = false; for (const [t, r] of Object.entries(places.climb.says)) r.tex = S.piece('say|' + t, [-r.w / 2 - 8, -r.h / 2 - 6, r.w + 16, r.h + 22], g => { if (staged) { P().shape(g, -r.w / 2, -r.h / 2 + .007 * H, r.w, r.h, .2 * r.em); g.fillStyle = '#7d1a3f'; g.fill(); P().felt(g, -r.w / 2, -r.h / 2, r.w, r.h, .2 * r.em, '#c22d62', 200); P().seam(g, -r.w / 2, -r.h / 2, r.w, r.h, .2 * r.em, '#ffb3cc', 2, 3); } else { P().shape(g, -r.w / 2, -r.h / 2 + .25 * r.em, r.w, r.h, 2 * r.em); g.fillStyle = Knit.css('--lip'); g.fill(); P().shape(g, -r.w / 2, -r.h / 2, r.w, r.h, 2 * r.em); g.fillStyle = Knit.css('--cream'); g.fill(); } r.paint(g); }); }
      for (const s of ['climb', 'hush']) if (places[s]) { const t = m.title(s), z = places[s].kick.size, w = P().measure(t, P().font(z)) + 2.6 * z, o = end[s] = S.pic(end, S.piece(['title', t, z.toFixed(1), Math.round(places[s].kick.cy)].join('|'), [-w / 2, -places[s].kick.cy - z, w, places[s].kick.cy + 2.8 * z], g => P().title(g, t, 0, 0, z, places[s].kick.cy)), W / 2, places[s].kick.cy); o.visible = false; }
      if (staged) {
        const w = .165 * H, a = P().art([...P().read(Art.crownIcon(3)).firstElementChild.children], 1, ['twinkle', 'halo']), k = w / a.box[2], h = a.box[3] * k; prize = S.pic(end, S.piece('prize', [-w, -h / 2 - w * .5, 2 * w, h + w], g => { const G = g.createRadialGradient(0, 0, 0, 0, 0, w * .85); G.addColorStop(0, '#ffd97a77'); G.addColorStop(1, '#ffd97a00'); g.fillStyle = G; g.fillRect(-w, -w, 2 * w, 2 * w); g.scale(k, k); g.translate(-a.box[0] - a.box[2] / 2, -a.box[1] - a.box[3] / 2); a.paint(g); }), W / 2, .225 * H); prize.visible = false;
        const place = places.climb || places.hush; for (const t of place.towers) { const x = t.x, half = t.w * .48, y = t.y - H * .008, x0 = W / 2 + (x - W / 2) * .25, a = Math.min(x0 - 9, x - half), b = Math.max(x0 + 9, x + half), q = 4, tex = S.piece('ray|' + x.toFixed(1), [a / q, 0, (b - a) / q, (y + H * .02) / q], g => { g.scale(1 / q, 1 / q); const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#ffe2a080'); G.addColorStop(.85, '#ffd48a0d'); g.beginPath(); g.moveTo(x0 - 9, 0); g.lineTo(x - half, y); g.quadraticCurveTo(x, y + H * .035, x + half, y); g.lineTo(x0 + 9, 0); g.closePath(); g.fillStyle = G; g.fill(); }), o = S.pic(lamps, tex); o.scale.set(q); o.alpha = 0; who(t.pid).ray = o; }
        for (const n of m.ranks) { const s = 2.1 * 1.15 * here.towers[0].em; rank.set(n, S.piece('rank|' + n, [-s / 2 - 1, -s / 2 - 1, s + 2, s * 1.1 + 2], g => { P().shape(g, -s / 2, -s / 2 + .08 * s, s, s, s); g.fillStyle = '#8d7a63'; g.fill(); P().felt(g, -s / 2, -s / 2, s, s, s, '#f1e7d6', 90); P().seam(g, -s / 2, -s / 2, s, s, s / 2, '#a58f74', 1.6, .1 * s); P().write(g, n, 0, 0, P().font(s / 2.1), '#46308f'); })); }
      }
      if (places.hush?.dots) { const d = places.hush.dots; rest = S.group(end); rest.visible = false; const f = d[0].h * .36; for (const e of d) S.pic(rest, S.piece('dot|' + f, [-f, -f, 2 * f, 2 * f], g => { if (day) { g.shadowColor = Knit.css('--halo'); g.shadowBlur = 8 * S.k; } g.beginPath(); g.arc(0, 0, f * .72, 0, 7); g.fillStyle = e.ink; g.fill(); }), e.cx, e.cy); }
    }
    const reels = S.group(front); for (const s of m.stops) { const r = places[s].row, b = S.button({ box: reels, ui: null }, { x: r.x, y: r.y, w: r.w, h: r.h, text: places[s].label, kind: 'line', size: r.size, el: document.createElement('button') }); b.box.visible = false; buttons[s] = b; }
    if (await gone()) return null;
    // Fireworks and stars of this count, painted with the rest.
    { const works = []; for (const x of m.words) fireworks(x.count, 0, 0, 1, 0, m.wide, (...a) => works.push([a[5], a[6]])); S.ready({ kinds: ['star', 'pom', 'scrap'], colors: places.award ? [...Art.wools, '#ffdf5e', '#fff6c4', '#ff8fae', '#c9b6ff'] : [], works }); S.ready({ kinds: ['star'], colors: ['#ffdf5e', '#fffaf0'] }); if (tell && m.words.some(x => x.gilt.length)) S.raw('gleam', Fx.starring()); for (const p of m.players) S.strand(threads, m.colour(p), m.colour(p), () => [-99, -99], 1); S.strand(threads, 'gold', '#ffc42e', () => [-99, -99], 1); }

    /* ---------- What the story asks for ---------- */
    const quick = Fx.still.matches, tint = (s, c) => { s.lift.tint = c; S.draw(); }, dim = (pids, c) => { for (const [pid, s] of spools) if (!s.out) tint(s, pids && !pids.includes(pid) ? c : 0xffffff); };
    Object.assign(me, {
      head: pid => { const s = who(pid), c = s.cats[0]; return [s.box.x + (c ? c.box.x : 0), s.box.y + s.lift.y + (c ? c.box.y - 60 * here.towers[0].riders[0].w / 120 : 0)]; },
      sum(pid, n, hop) { who(pid).say(n, hop); }, under(pid, t) { if (!staged || !m.secret) who(pid).words(t); },
      high(pid, h, ms = 450, opt) { who(pid).set(h, ms, opt); },
      // A word: its letters, why it is worth more, its way on the board, the list and the number of words so far.
      word(x, sec, n, p, own) {
        const set = tell.words[x.letters.length + x.cls]; tiles.forEach(({ o, back, face }, i) => { const b = set[i]; o.visible = !!b && i < x.letters.length; if (!o.visible) return; const g = x.gilt.includes(i); S.face(back, g ? leaf(b) : felt(b, b.f)); S.face(face, glyph(g ? { ...b, ink: goldInk } : b, x.letters[i])); o.position.set(Math.round(b.x * S.k) / S.k, Math.round(b.y * S.k) / S.k); o.scale.set(g ? 1.08 : 1); o.hopping?.stop(); o.rotation = 0; const y = o.y; if (g) word.swapChildren(o, word.children[tiles.length - 1]); if (!quick) o.hopping = S.run(400, v => { const q = Math.sin(Math.min(1, v) * Math.PI); o.y = y - 12 * q; o.rotation = -.105 * q; }, { ease: 'line', wait: i * 32, done: () => { o.y = y; o.rotation = 0; } }); });
        for (let i = x.letters.length; i < tiles.length; i++) tiles[i].o.hopping?.stop(); const g = paints.got[x.got?.key]; got.visible = !!g; if (g) { S.face(got, g.tex); got.position.set(...g.at); } word.sparkle.visible = false; word.glint?.stop?.();
        if (x.gilt.length && !quick) { const b = set[x.gilt.at(-1)], o = word.sparkle; word.addChild(o); o.visible = true; o.position.set(b.x + b.w / 2, b.y - b.f * .72); word.glint = S.run(500, v => { o.scale.set(1 - .45 * v); o.rotation = Math.PI / 4 * v; }, { loop: true, back: true, ease: 'sine' }); }
        for (const [n, b] of boards) { const on = n === x.round; if (b.box.visible && !on) b.trace([]); b.box.visible = on; } const b = boards.get(x.round); if (b) { const at = last = {}; if (x.path) { if (sec < .5 || quick) b.trace(x.path); else { const gap = Math.min(340, sec * 400) / Math.max(1, x.path.length - 1); x.path.forEach((_, i) => i ? S.after(gap * i, () => { if (last === at) b.trace(x.path.slice(0, i + 1)); }) : b.trace(x.path.slice(0, 1))); } } else b.trace([]); }
        me.told(n, true); run?.to(p, own); S.draw();
      },
      told(n, hop) { if (!n1) return; const t = tell.told, [a, ...b] = plural(n, 'word').split(' '), gap = .35 * t.size; n1.set(a); n2.set(b.join(' ')); const w = n1.w + gap + n2.w, x = t.right ? t.x + t.w - w : t.cx - w / 2; n1.box.x = x; n2.box.x = x + n1.w + gap; if (hop && !quick) { n1.box.scale.set(1.35); S.to(n1.box, { scale: 1 }, 240); } },
      // The words already told, the newest first. They slide to make room.
      list(words, slide) {
        if (!rows.length) return; const r = tell.rows, max = rows.length - 1, free = rows.filter(w => !words.includes(w.info)), had = new Map(rows.filter(w => words.includes(w.info)).map(w => [w.info, w])); let x = 0;
        words.slice(0, max).forEach((info, i) => {
          let row = had.get(info); const fresh = !row; if (fresh) { row = free.shift() || rows.at(-1); row.info = info; const l = tell.looks[info.tone], ink = tell.column ? r.ink : l.ink; for (const o of [...Object.values(row.word), ...Object.values(row.pts)]) o.box.visible = false; const w = typed(row, ink, r), p = typed2(row, ink, r); w.box.visible = p.box.visible = true; w.set(info.say); p.set(String(info.pts)); p.box.alpha = .7; row.star.visible = info.gilt.length > 0; const extra = info.gilt.length ? 1.2 * r.size : 0;
            if (tell.column) { S.face(row.pill[0], dot(info.tone, l.dot, r.size)); w.box.x = r.size * 1.15; const wide = r.all[0].w - r.size * .4, room = wide - w.box.x - p.w - r.size * .5 - extra; w.box.scale.set(Math.min(1, room / Math.max(1, w.w)), 1); p.box.x = wide; row.star.position.set(w.box.x + Math.min(w.w, room) + .78 * r.size, 0); row.w = wide; }
            else { const wide = r.pad * 2 + w.w + extra + .45 * r.size + p.w, c = Math.min(l.r, r.h / 2); [0, 1, 2].forEach(k => { S.face(row.pill[k], pill(info.tone, l, k, r.h)); row.pill[k].y = -r.h / 2; }); row.pill[1].x = c; row.pill[1].scale.x = (wide - 2 * c) / 40; row.pill[2].x = wide - c; w.box.x = r.pad; p.box.x = wide - r.pad; row.star.position.set(r.pad + w.w + .78 * r.size, 0); row.w = wide; } }
          const goal = tell.column ? [r.all[0].x + .2 * r.size, r.all[0].cy + i * r.h] : [r.frame.x + x, r.all[0].cy], out = tell.column ? 1 : goal[0] + row.w > r.frame.x + r.frame.w ? 0 : goal[0] + row.w > r.frame.x + r.frame.w * .8 ? .5 : 1; x += row.w + Math.max(4, r.gap); row.o.visible = out > 0 || !fresh; const quickly = !slide || quick;
          if (fresh || quickly) { row.o.position.set(...(quickly ? goal : tell.column ? [goal[0], goal[1] - r.h * .6] : [goal[0] - 20, goal[1]])); row.o.alpha = quickly ? out : 0; } if (!quickly) S.to(row.o, { x: goal[0], y: goal[1], alpha: out }, 170);
        }); for (const w of rows) if (!words.slice(0, max).includes(w.info)) { w.info = null; w.o.visible = false; }
      },
      // Whoever found the word: their spool stays bright, the points land on its rim, a thread runs to it.
      light(pids, x, sec) { me.unlight(sec > .45 && !quick ? pids : null); for (const pid of pids) { const s = who(pid), t = m.bub(x, pid), b = s.bub = S.pic(s.lift, bubble(t.text, t.by, t.none, many), 0, .75 * here.towers[0].em); if (!quick) { b.scale.set(.3); b.visible = sec <= .45; S.after(sec > .45 ? 300 : 0, () => { if (b.destroyed) return; b.visible = true; S.to(b, { scale: 1 }, 220, { ease: 'bounce' }); }); } for (const c of s.cats) { c.feel(t.none ? 'sad' : t.love ? 'love' : 'happy', Math.max(500, sec * 900)); if (!t.none) S.after(sec > .45 ? 300 : 0, () => { if (!c.box.destroyed) c.hop(.9 * here.towers[0].em); }); else c.sink(); } } },
      // A bonus: its cloth comes down over the last word, and the points land on the spools.
      gift(b) {
        const o = gifts[m.gifts.findIndex(x => x.kind === b.kind)]; for (const q of gifts) q.visible = q === o; if (word) word.visible = !o; for (const q of boards.values()) q.trace([]); me.unlight(quick ? null : b.who);
        if (o && !quick) { S.frames(o, [{ transform: 'translateY(-40px) rotate(-5deg) scale(.6)' }, { transform: 'translateY(4px) rotate(2deg) scale(1.06)', offset: .6 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }); S.burst(o.x, o.y, 22, ['#ffdf5e', '#fffaf0'], ['star'], .9); }
        for (const pid of b.who) { const s = who(pid), q = s.bub = S.pic(s.lift, bubble('+' + b.n, null, false, many), 0, .75 * here.towers[0].em); if (!quick) { q.scale.set(.3); q.visible = false; S.after(300, () => { if (q.destroyed) return; q.visible = true; S.to(q, { scale: 1 }, 260, { ease: 'bounce' }); }); } for (const c of s.cats) { c.feel('love', 2200); c.hop(1.2 * here.towers[0].em); } } S.draw();
      },
      unlight(pids = null) { for (const s of spools.values()) { s.bub?.destroy(); s.bub = null; } dim(pids, 0xe2e0e4); },
      spin(pid, gold) { if (!word || quick) return; const s = who(pid), set = tiles.filter(t => t.o.visible).map(t => t.o); if (!set.length) return; const xs = set.map(o => o.x), f = tell.words[Object.keys(tell.words)[0]][0], half = f.w / 2 + 6, w = s.plan.w, x1 = s.box.x, y1 = s.box.y + s.lift.y + 1.4 * here.towers[0].em, mid = (Math.min(...xs) + Math.max(...xs)) / 2, side = x1 < mid ? -1 : 1, x0 = side < 0 ? Math.min(...xs) - half : Math.max(...xs) + half, y0 = set[0].y, x2 = x1 + side * w * .3, hh = f.f * 1.3, A = [x0, y0], B = [x0 + side * hh * .7, y0 + (y1 - y0) * .2], C = [x2 + side * w * .45, y0 + (y1 - y0) * .5], D = [x2, y1], p = gold ? 'gold' : m.colour(m.players.find(q => q.pid === pid)); S.strand(threads, p, gold ? '#ffc42e' : p, t => [0, 1].map(i => (1 - t) ** 3 * A[i] + 3 * (1 - t) ** 2 * t * B[i] + 3 * (1 - t) * t * t * C[i] + t ** 3 * D[i])); },
      works(n, pid) { const [a, b] = me.head(pid); fireworks(n, a, b, 1, 1, m.wide, (...v) => S.rocket(...v, sky)); },
      struck(x) { const b = tell.words[x.letters.length + x.cls][x.gilt[0]]; if (!quick) { const o = S.pic(front, S.raw('gleam', Fx.starring()), b.x, b.y); S.run(850, t => { const out = 1 - (1 - t) ** 3; o.scale.set(S.k * (.2 + .8 * out)); o.rotation = out * .5; o.y = b.y + t * t * 30; o.alpha = t < .5 ? 1 : 2 - 2 * t; }, { ease: 'line', done: () => o.destroy() }); } boards.get(x.round)?.strike(); },
      knob() { const o = run?.knob; if (!o || quick) return; S.run(500, v => { o.scale.set(2.2 - 1.2 * v); o.rotation = Math.PI * (1 - v); }, { ease: 'spring' }); S.burst(o.x, o.y, 12, ['#ffdf5e', '#fffaf0'], ['star'], .7); },
      shake(far) { if (!quick) { S.run(320, v => { crowd.x = Math.sin(v * Math.PI * 4) * 6 * (1 - v); }, { ease: 'line', done: () => { crowd.x = 0; } }); [...spools.values()].forEach((s, i) => s.cats.forEach(c => S.after(i * 50, () => { if (!c.box.destroyed) c.hop(far * s.plan.em); }))); } },
      // Another moment of the count: what was there goes, the spools walk to their new places.
      turn(next, ms = 500) {
        if (next === at || !places[next]) return; const was = at; at = next; here = places[next]; me.unlight(); S.turnTo(next, ms); sign(ms); for (const o of [word, ...gifts, word?.told, me.column, ...[...boards.values()].map(b => b.box), ...(run?.parts || [])]) if (o) o.visible = false; word?.glint?.stop?.();
        for (const t of here.towers) { const s = who(t.pid); s.plan = t; s.move(t.x, t.y, t.low, t.range, t.sc, quick ? 0 : 450); } if (says) says.visible = false; me.button();
        for (const s of ['climb', 'hush']) if (end[s]) end[s].visible = s === next; if (staged && (next === 'climb' || next === 'hush')) { prize.visible = true; if (was !== 'climb') { prize.scale.set(.2); S.to(prize, { scale: 1 }, 500, { ease: 'bounce' }); } for (const s of spools.values()) S.to(s.ray, { alpha: s.out ? .12 : 1 }, 700); if (next === 'hush') { S.to(prize, { y: .245 * H }, 400); S.run(1500, v => { prize.rotation = (v * 2 - 1) * .14; }, { loop: true, back: true, ease: 'sine' }); } } else for (const s of spools.values()) if (s.ray) s.ray.alpha = 0;
        if (next === 'hush' && !staged) { S.run(500, v => { const q = (a, b) => Math.round(a + (b - a) * v); crowd.tint = q(255, 84) << 16 | q(255, 76) << 8 | q(255, 128); }); S.to(reels, { alpha: .25 }, 500); } if (next === 'hush' && rest) { rest.visible = true; rest.children.forEach((o, i) => { const y = o.y; S.run(450, v => { o.y = y - v * 14; }, { loop: true, back: true, ease: 'sine', wait: i * 150 }); }); }
        S.draw();
      },
      award() {
        const a = end.award; a.visible = true; dim(m.winners, 0xdbd8de); S.spell(a.letters);
        if (a.ribbon && !quick) { a.ribbon.scale.set(.3); a.ribbon.alpha = 0; S.to(a.ribbon, { scale: 1, alpha: 1 }, 450, { ease: 'bounce', wait: 200 }); }
        for (const pid of m.winners) { const s = who(pid), h = s.held; s.gild(); s.add(); if (!h) continue; h.hold.visible = true; const y = h.y, x = h.x; h.hold.x = x; S.run(1100, v => { const t = Math.min(1, v / .8), e = 1 - (1 - t) ** 3; h.hold.y = y - (1 - e) * .6 * H; h.hold.rotation = (-540 + 552 * e) * Math.PI / 180; h.hold.scale.set(v < .8 ? 1.7 - .55 * e : 1.15 - .15 * (v - .8) / .2); }, { ease: 'line' }); S.after(quick ? 0 : 950, () => { S.burst(s.box.x + x, s.box.y + s.lift.y + y, 26, ['#ffdf5e', '#fff6c4', '#ff8fae', '#c9b6ff'], ['star', 'pom'], 1); for (const c of s.cats) { c.feel('love', 4500); c.hop(20); } }); }
        S.confetti(50); [...spools.values()].forEach((s, i) => { if (!m.winners.includes(s.pid)) S.after(1100 + i * 90, () => s.cats.forEach(c => { c.feel('happy', 3000); c.clap(3000); })); });
      },
      rise(pids, h, ms) { dim(pids, 0xe2e0e4); for (const pid of pids) who(pid).set(h, ms, { ease: 'line' }); },
      say(text) { if (!says) return; const r = places.climb.says[text]; says.visible = !!r; if (r) { S.face(says, r.tex); says.position.set(r.cx, r.cy); if (!quick) { says.scale.set(.7); S.to(says, { scale: 1 }, 300, { ease: 'bounce' }); } } S.draw(); },
      stop(pid, total, under, place, h) { const s = who(pid); s.set(h); s.say(total, true); if (staged) { s.out = true; tint(s, 0xb9b2b9); S.to(s.ray, { alpha: .12 }, 500); const t = rank.get(place), o = t && S.pic(s.lift, t, s.plan.w / 2 - .1 * s.plan.em, 2.65 * s.plan.em); if (o && !quick) { o.scale.set(2); S.to(o, { scale: 1 }, 420, { ease: 'bounce' }); } } else s.words(under); for (const c of s.cats) { c.feel('sad', 1800); c.sink(); } },
      shock(ms) { for (const s of spools.values()) for (const c of s.cats) { c.feel('shock', ms); c.jolt(); } }, drum() { if (!quick) S.run(4600, v => { const i = Math.floor(v * 60); crowd.x = (i % 2 ? 1 : -1) * (.5 + i / 18); crowd.y = (i % 4 < 2 ? 1 : -1) * i / 40; }, { ease: 'line', done: () => { crowd.x = crowd.y = 0; } }); },
      goto(p, own) { run?.to(p, own, 1); }, button() { for (const [s, b] of Object.entries(buttons)) b.box.visible = s === at; const e = !apart && app.querySelector('.reveal [data-act=skip]'), r = here.row; if (e) Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); if (e && buttons[at] && buttons[at].on !== e) { buttons[at].on = e; buttons[at].takes(e); } S.draw(); },
      show() { document.body.classList.add('drawn'); holder.className = ''; S.draw(); },
      give() { me.undo?.forEach(f => f()); leave(); return S; }, // the next drawing goes on with its stage
      close() { me.undo?.forEach(f => f()); drop(); if (!aside && !document.querySelector('#stage')) document.body.classList.remove('drawn'); },
    });
    function dot(tone, c, size) { const w = .5 * size, h = .95 * size; return S.piece('dot|' + tone, [0, -h / 2, w, h], g => { P().shape(g, 0, -h / 2, w, h, .2 * size); if (tone === 'n7') { c = g.createLinearGradient(0, -h / 2, 0, h / 2); ['#ff7d98', '#ffc861', '#5cc78a', '#58aef0', '#a47df0'].forEach((q, i) => c.addColorStop(i / 4, q)); } g.fillStyle = c; g.fill(); }); }
    if (tell?.column) for (const [tone, l] of Object.entries(tell.looks)) dot(tone, l.dot, tell.rows.size);
    // The companion of a player, on their spool or on their team's, and the reactions of the phones.
    me.companion = pid => { for (const [i, p] of m.players.entries()) { const j = p.cats ? p.who.findIndex(r => r.pid === pid) : p.pid === pid ? 0 : -1; if (j >= 0) return who(p.pid).cats[j]; } }; const flight = Troupe.flights(S, S.group(box), me.companion, () => [...spools.values()].flatMap(s => s.cats)); me.emote = (id, pid) => { me.companion(pid)?.feel(Emote.all[id].mood, 2200); return flight(id, pid); };
    me.button(); lap('pieces'); me.clock = Object.entries(clock).filter(([k]) => k !== 'at').map(([k, v]) => `${k}-${v}`).join('_'); aside?.leave(); return me; } catch (e) { drop(); throw e; }
  }
  return { open, warm, rehearse };
})();
window.Count = Count;
