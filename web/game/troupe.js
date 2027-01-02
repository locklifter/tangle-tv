// The players' companions on a screen drawn by knit.js, and all they get up to: they sit on their cushions, change their faces, throw wool, and take off
// when their player sends a reaction. What happens and when is told elsewhere (live.js, bigscreen.js); here is how it is shown. `flights` shows the reactions on the other drawn screens too (count.js, podium.js).
//   Troupe.open(S, seats, { low, crowd, air, sky })   seats: { pid, name, cat, look, wins, c (colour of the cushion, none without one), ink (of the name's label), x, y, w, tag: [size, room], big }
// An element of the page that stands for a companion (`bind`) passes on what is asked of it: Fx.anim(el, …) then moves the drawing.
const Troupe = (() => {
  const P = () => Knit.paint, MOODS = ['idle', 'happy', 'love', 'laugh', 'shock', 'angry', 'nervous', 'yawn', 'sad', 'sleep'], out = () => Knit.css('--out') || '#3b2c70';
  const files = seats => [...new Set(['rx', 'ball-coral', ...Knit.sheetsIn(seats.map(s => Art.cat(s.cat, 'idle', s.wins, s.look)).join('') + Art.power('shield'))])];

  /* ---------- Reactions: how each one flies (emote.js says what they are) ---------- */
  // Steps as in the styles; the way of moving counts between one step and the next. body: the companion, on: the point it turns around (0 top, 1 bottom).
  // prop: [cell of rx.webp, how many, width, left, top, its steps, { duration, easing, direction, after: between one and the next }], in widths and heights of the companion.
  const T = transform => ({ transform }), TO = (transform, opacity, offset) => ({ transform, opacity, offset }), swing = (a, b) => [T(a), T(b)], ever = (duration, easing = 'ease-in-out', more) => ({ duration, easing, iterations: Infinity, ...more }), both = { direction: 'alternate' };
  const beat = [[T('none'), { ...T('scale(1.13)'), offset: .35 }, { ...T('scale(.98)'), offset: .55 }, { ...T('scale(1.07)'), offset: .75 }, T('none')], ever(520)], tremble = swing('translateX(-3%)', 'translateX(3%)'), cross = swing('translateX(-4%) rotate(-3deg) scale(1.05)', 'translateX(4%) rotate(3deg) scale(1.05)');
  const WAYS = {
    love: { body: beat }, laugh: { body: [swing('rotate(-11deg)', 'translateY(-7%) rotate(11deg)'), ever(300, 'ease-in-out', both)], on: .9 },
    shock: { body: [[T('none'), T('translateY(-16%) scale(.8,1.4)'), T('scale(1.16,.84)'), T('none')], { duration: 900, easing: 'ease-out' }], then: [tremble, ever(90, 'linear', both)] },
    angry: { body: [cross, ever(110, 'linear', both)], prop: [6, 2, .36, [-.26, .88], .02, i => [TO(`translateX(${i ? -60 : 60}%) scale(.2)`, 1), TO(`translate(${i ? 40 : -40}%,-60%) scale(1.1)`, 0)], ever(700, 'ease-out')] },
    sad: { body: [swing('rotate(-9deg)', 'rotate(9deg)'), ever(1300, 'ease-in-out', both)], on: 0, prop: [2, 2, .22, [.04, .74], .46, () => [TO('scale(.2)', 0), TO('none', 1, .25), TO('translateY(260%)', 0)], ever(800, 'ease-in', { after: 400 })] },
    clap: { body: [swing('scale(1.08,.92)', 'translateY(-14%) scale(.95,1.07)'), ever(340, 'ease-out', both)] },
    nap: { body: [swing('translateX(-14%) rotate(-14deg)', 'translateX(14%) rotate(12deg)'), ever(2000, 'ease-in-out', both)], prop: [0, 3, .44, [.7, .7, .7], -.06, () => [TO('scale(.2)', 0), TO('translate(15%,-39%) rotate(5deg) scale(.5)', 1, .3), TO('translate(50%,-130%) rotate(16deg) scale(1.15)', 0)], ever(1500, 'ease-out', { after: 500 })] },
    hmm: { body: [swing('rotate(-8deg)', 'rotate(10deg)'), ever(1400, 'ease-in-out', both)], on: .8, prop: [1, 1, .56, [.24], -.48, () => swing('translateY(8%) rotate(-12deg)', 'translateY(-10%) rotate(12deg) scale(1.1)'), ever(700, 'ease-in-out', both)] },
    oops: { body: [[T('none'), { ...T('translateY(13%) scale(1.15,.7)'), offset: .2 }, { ...T('scale(.72)'), offset: .45 }, { ...T('rotate(-10deg) scale(.72)'), offset: .6 }, { ...T('rotate(10deg) scale(.76)'), offset: .75 }, T('scale(1.02)')], { duration: 1400, easing: 'ease-in-out' }] },
    flood: { body: [tremble, ever(120, 'linear', both)], prop: [2, 6, .26, Array(6).fill(.37), .34, i => [TO('scale(.2)', 0), TO(`translate(${(i - 2.5) * 24}%,-43%) scale(.47)`, 1, .15), TO(`translate(${(i - 2.5) * 72}%,-130%)`, 1, .45), TO(`translate(${(i - 2.5) * 144}%,240%) scale(.8)`, 0)], ever(750, 'cubic-bezier(.3,0,.8,1)', { after: 130 })] },
    kiss: { body: beat, prop: [5, 1, .64, [.18], .34, () => [TO('scale(.2)', 0), TO('scale(.7)', 1, .18), TO('translateY(-46%) rotate(-10deg) scale(1.7)', 1, .7), TO('translateY(-80%) rotate(8deg) scale(2.1)', 0)], ever(1150, 'ease-out')] },
    party: { body: [[T('none'), { ...T('rotate(180deg) scale(1.14)'), offset: .45 }, T('rotate(360deg)')], ever(1100, 'cubic-bezier(.5,0,.4,1)')] },
    fire: { body: [cross, ever(90, 'linear', both)], prop: [3, 3, 1.04, [-.34, -.02, .3], [-.14, -.42, -.14], () => swing('scale(.94,1)', 'scale(1.05,1.15)'), ever(230, 'ease-in-out', { ...both, after: 80 })], under: true, hold: .92 },
    rocket: { body: null, prop: [4, 1, 1.18, [-.09], .28, null], slim: .74 }, king: { body: [swing('translateY(4%) rotate(-4deg)', 'translateY(-6%) rotate(4deg) scale(1.06)'), ever(1200, 'ease-in-out', both)], rays: true },
  };
  const eased = ([list, o]) => [list.map(f => ({ ...f, easing: o.easing })), { ...o, easing: 'linear' }];
  // Up and away: up, in points, is how far. It shrinks as it leaves.
  const rise = up => [T('scale(.15)'), { ...T(`translateY(${-up * .02}px) scale(1.22,.86)`), offset: .07 }, { ...T(`translateY(${-up * .1}px) scale(.92,1.14)`), offset: .15 }, { ...T(`translateY(${-up * .22}px)`), offset: .24 }, { ...T(`translateY(${-up * .9}px) scale(1.06)`), offset: .9 }, T(`translateY(${-up}px) scale(.05)`)].map(f => ({ ...f, easing: 'cubic-bezier(.3,.1,.45,1)' }));
  const launch = up => [T('scale(.2)'), { ...T('scale(1.1,.9)'), offset: .07 }, ...[.1, .13, .16, .19, .22, .25].map((offset, i) => ({ ...T(i % 2 ? 'translate(3%,2%)' : 'translate(-3%,0)'), offset })), { ...T('translateY(5%) scale(1.12,.86)'), offset: .28, easing: 'cubic-bezier(.5,0,.8,.6)' }, T(`translateY(${-up * 1.9}px) scale(.94,1.12)`)];

  /* ---------- A reaction, on any drawn screen ---------- */
  const rays = (S, s) => S.piece(`rays|${Math.round(s)}`, [-s / 2, -s / 2, s, s], g => { const G = g.createRadialGradient(0, 0, 0, 0, 0, s / 2); G.addColorStop(.3, '#ffe37acc'); G.addColorStop(.72, '#ffe37a00'); g.fillStyle = G; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s / 2, i * Math.PI / 6, i * Math.PI / 6 + .21); g.closePath(); g.fill(); } });
  const capped = (look, hat) => Object.assign([...(look || [])], { 0: hat }), sheets = c => Knit.sheetsIn(Art.cat(c.i, 'idle', 0, capped(c.look, Emote.all.party.hat)));
  const cell = (S, n, s) => S.piece(`rx|${n}|${Math.round(s)}`, [-s / 2, -s / 2, s, s], g => { const p = P().im('rx'), z = p.naturalWidth / 8; g.drawImage(p, n * z, 0, z, p.naturalHeight, -s / 2, -s / 2, s, s); });
  // The companion of a reaction with all that goes with it, around x, y, size wide. who: { i, look, wins, w: how wide its pieces are painted }. move(): its own movement starts. The windows show one where it is (windows.js).
  function actor(S, air, x, y, id, who, size, quick, paws = 2800) {
    const r = Emote.all[id], way = WAYS[id], tall = size * 7 / 6, box = S.group(air, x, y), fly = S.group(box), on = ((way.on ?? .5) - .5) * tall, body = S.group(fly, 0, on), back = S.group(body, 0, -on), mid = S.group(body, 0, -on), front = S.group(body, 0, -on); box.label = id;
    // The same drawing as the one that sits there, made bigger: nothing has to be painted while everything moves.
    const k = way.slim || 1, hat = r.hat && Knit.have(sheets(who)), /* the party hat takes the place of what it has on its head */ twin = S.cat(mid, 0, tall * (k < 1 ? .5 * k - .36 : .486), who.w, { i: who.i, look: hat ? capped(who.look, r.hat) : who.look, wins: hat ? 0 : who.wins, mood: r.mood, live: false, paws: !!r.paws }); if (hat) box.label += ' hat'; twin.box.scale.set(size * k / who.w); twin.box.children[0].visible = false; if (r.crown) { if (twin.worn) twin.worn.visible = false; twin.crown(r.crown); } if (r.paws) twin.pose(r.paws, paws);
    if (way.rays) { const o = S.pic(back, rays(S, 1.9 * size), 0, -.1 * size); S.frames(o, [T('none'), T('rotate(360deg)')], ever(5000, 'linear')); }
    if (way.prop && Knit.have(['rx'])) { const [n, many, w, left, top, steps, o] = way.prop, z = w * size, to = way.under ? back : front, hold = ((way.hold ?? .5) - .5) * z; for (let i = 0; i < many; i++) { const at = S.group(to, (left[i] + w / 2 - .5) * size, (top[i] ?? top) * tall + z / 2 - tall / 2 + hold), p = S.group(at); S.pic(p, cell(S, n, z), 0, -hold); if (steps && !quick) { const list = steps(i); if (list[0].opacity === 0) p.alpha = 0; S.frames(p, ...eased([list, { ...o, delay: i * (o.after || 0) }]), [z, z]); } } }
    const move = () => { if (way.body) { const go = S.frames(body, ...eased(way.body), [size, tall]); if (way.then) go.onfinish = () => S.frames(body, ...eased(way.then), [size, tall]); } };
    return { box, fly, twin, tall, move };
  }
  // How far it reaches above and below its middle, in widths of the companion: a hat, a question mark, a rocket.
  function reach(id, hatted) { const way = WAYS[id], r = Emote.all[id], [, , w, , top] = way.prop || [], low = way.slim ? .02 : .583, high = way.slim ? -.86 : -.583; let a = high - (hatted || r.hat || r.crown ? .27 : 0), b = low; if (w) for (const t of [top].flat()) { const y = (t - .5) * 7 / 6; a = Math.min(a, y); b = Math.max(b, y + w); } return [a, b]; }
  // find: the companion of a player (S.cat), all: every companion there. Each one takes off from where it is drawn at that moment, in air.
  function flights(S, air, find, all) {
    const { W, H } = S, quick = Fx.still.matches, size = Math.min(230, Math.max(112, .135 * W)); let flying = [];
    function emote(id, pid) {
      const r = Emote.all[id], way = WAYS[id], s = find(pid); if (!r || !way || !s || s.box.destroyed) return; if (flying.length > 5) flying.shift().destroy({ children: true });
      const tall = size * 7 / 6, at = s.box.getGlobalPosition(), x0 = at.x, y0 = at.y - .6 * s.w, y = y0 - 30 - .1 * tall, x = Math.max(size * .6, Math.min(W - size * .6, x0)), up = Math.max(size * .9, Math.min(y - size * .62, .62 * H)), { box, fly, move } = actor(S, air, x, y, id, s, size, quick); flying.push(box);
      const gone = () => { flying = flying.filter(b => b !== box); if (!box.destroyed) box.destroy({ children: true }); }; if (quick) { S.after(1600, gone); return box; }
      move(); S.frames(fly, id === 'rocket' ? launch(up) : rise(up), { duration: 2800 }, [size, tall]).onfinish = gone;
      if (r.bits) for (const t of [120, 420, 720, 1020, 1320, 1620, ...(r.heavy ? [270, 570, 870, 1170, 1470, 1920] : [])]) S.after(t, () => { if (!box.destroyed) S.burst(x + fly.x, y + fly.y + .25 * tall, r.heavy ? 6 : 4, r.bits[0], r.bits[1], .42); }); return box;
    }
    // What any of them may need is painted now, little by little: painting it as they take off held the picture up (217 ms for one, 2027-01-01).
    S.after(200, async () => {
      const here = all(), on = () => here.some(c => !c.box.destroyed), ways = Object.values(WAYS).filter(w => w.prop); await Knit.need('rx', here.flatMap(sheets)).catch(() => {}); if (!on()) return;
      await S.warm(at => { for (const w of ways) cell(S, w.prop[0], w.prop[2] * size); rays(S, 1.9 * size); for (const { bits } of Object.values(Emote.all)) if (bits) S.ready({ colors: bits[0], kinds: [...new Set(bits[1])] }); });
      for (const c of here) if (on()) await S.warm(at => { const t = S.cat(at.box, 0, 0, c.w, { i: c.i, look: c.look, wins: c.wins, live: false, paws: true, moods: [...new Set(Object.values(Emote.all).map(r => r.mood))] }); t.crown(Emote.all.king.crown); S.cat(at.box, 0, 0, c.w, { i: c.i, look: capped(c.look, Emote.all.party.hat), live: false, moods: [Emote.all.party.mood] }); });
      // Shown once out of sight: the first picture and the first pom-pom have the chip get its programs ready, which held the first flight up (117 ms, 2027-01-01).
      if (on() && !quick) { const o = S.pic(air, cell(S, 0, WAYS.nap.prop[2] * size), -2 * W, 0); S.burst(-2 * W, 0, 1, Emote.all.laugh.bits[0], ['pom'], 0); S.after(300, () => { if (!o.destroyed) o.destroy(); }); }
    });
    return emote;
  }

  function open(S, seats, { low, crowd, air, sky }) {
    const { W, H } = S, F = (s, w) => P().font(s, w), quick = Fx.still.matches, all = new Map(), one = pid => all.get(pid), crew = S.group(crowd), names = S.group(crowd), /* a name is never behind a hat */ snap = S.snap, big = Math.max(34, Math.min(90, .046 * W)), voice = F(big), rim = .16 * big;

    /* ---------- Each on their cushion ---------- */
    for (const s of seats) {
      const g = S.group(crew, snap(s.x), snap(s.y)), tag = S.group(names, g.x, g.y), w = s.w, cw = .94 * w, ch = .22 * w, [f0, room] = s.tag;
      if (s.c) S.pic(S.group(low, g.x, g.y), S.piece(`cushion|${s.c}|${Math.round(w)}`, [-cw / 2, -ch / 2, cw, ch], g => { g.beginPath(); g.ellipse(0, 0, cw / 2, ch / 2, 0, 0, 7); g.fillStyle = s.c; g.fill(); g.clip(); g.beginPath(); g.rect(-cw, -ch, 2 * cw, 2 * ch); g.ellipse(0, -.22 * ch, cw / 2, ch / 2, 0, 0, 7); g.fillStyle = '#0000002e'; g.fill('evenodd'); }));
      const stand = S.group(g), cat = S.cat(stand, 0, .02 * w, w, { i: s.cat, look: s.look, wins: s.wins, moods: MOODS, paws: true });
      // The name: smaller if it is long, cut if even that is not enough.
      let text = s.name, f = f0; const wide = () => P().measure(text, F(f, 800)) + 1.5 * f; if (wide() > room) f = Math.max(.72 * f0, f * room / wide()); while (wide() > room && text.length > 2) text = text.replace(/….?$/u, '').slice(0, -1).trimEnd() + '…';
      const tw = wide(), th = 1.5 * f, label = S.group(tag, 0, snap(.11 * w)); if (text) S.pic(label, S.piece(`name|${s.pid}|${text}|${s.ink}|${f.toFixed(1)}`, [-tw / 2, -th / 2, tw, th], g => { P().shape(g, -tw / 2, -th / 2, tw, th, .6 * f); g.fillStyle = s.ink || out(); g.fill(); P().write(g, text, 0, 0, F(f, 800), '#fff'); }));
      const t = { ...s, kind: s.cat, tag0: room, text, g, tag, stand, cat, label, marks: S.group(g), badges: '', away: false, lines: [], foot: label.y + .75 * f0 + 2, at: () => [g.x, g.y - .58 * w] }; all.set(s.pid, t); if (s.mood) cat.feel(s.mood);
    }
    // Under a name: one line or two, each [text, size, colour].
    const under = (pid, parts) => { const s = one(pid); if (!s) return; parts.forEach(([text, size, color = '#fff'], i) => { const l = s.lines[i] ||= S.type(s.tag, 0, s.foot + (i ? parts[0][1] * 1.02 : 0) + size * .56, F(size), color, { align: 'center', line: [out(), size * .22] }); l.set(text); l.box.scale.set(Math.min(1, s.tag0 / Math.max(1, l.w))); l.box.visible = true; }); s.lines.slice(parts.length).forEach(l => { l.box.visible = false; }); S.draw(); };
    const away = (pid, on) => { const s = one(pid); if (!s || s.away === on) return; s.away = on; s.g.tint = s.tag.tint = on ? 0x8a84a6 : 0xffffff; S.draw(); };
    const badgeOf = k => { const z = .29 * seats[0].w; return S.piece(`badge|${k}|${z.toFixed(1)}`, [-z / 2 - 3, -z / 2 - 3, z + 6, z + 10], g => P().shadow(g, '#0004', 2, 2, () => P().figure(Art.power(k), z).paint(g, 0, 0))); };
    const badges = (pid, list) => { const s = one(pid), key = list.join(); if (!s || s.badges === key) return; const had = s.badges.split(','); s.badges = key; s.marks.removeChildren().forEach(o => o.destroy()); list.forEach((k, i) => { const o = S.pic(s.marks, badgeOf(k), .4 * s.w, (-.92 + .31 * i) * s.w); if (!had.includes(k)) S.frames(o, [{ transform: 'scale(.3)' }, { transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 350 }); }); S.draw(); };

    /* ---------- In the air ---------- */
    const ball = c => S.raw('ball|' + c, Fx.sprite('ball', c)), arc = (x, y, a, b, up) => t => (t = Math.max(0, t), [x + (a - x) * t, y + (b - y) * t - Math.sin(Math.PI * t) * up]);
    function thrown(x, y, a, b, color, size, done, ms, up) {
      if (quick) return done?.(); const way = arc(x, y, a, b, up), turn = 9 * Math.sign(a - x || 1); S.strand(air, color, color, way, ms * 1.45, { ease: 'line', met: 1 / 1.45 }); const o = S.pic(air, ball(color), x, y); o.scale.set(size * S.k / 64);
      S.run(ms, v => { o.position.set(...way(v)); o.rotation = v * turn; }, { ease: 'line', done() { o.destroy(); if (up) { const r = -2.2 + Math.random() * 1.3, v = 160 + Math.random() * 140; S.toss([{ x: a, y: b, vx: Math.cos(r) * v, vy: Math.sin(r) * v, size, life: 1.5, g: 900, drag: .3, sway: 0, spin: 4, kind: 'ball', color }]); S.burst(a, b, 6, [color, '#fffaf0'], ['scrap', 'pom'], .5); } done?.(); } });
    }
    const KINDS = { streak: ['#7ff0e2', .62, 1400], zed: ['#d9d2ff', .8, 2200] };
    // Something that is said, or a power that is shown, over a companion: it rises and goes.
    function float(x, y, html, cls = '') {
      const box = S.group(air, x, y); let ms = 1800, size = 1; if (cls === 'face') { const z = Math.min(84, .07 * W); S.figure(box, 'face|' + html.length + html.slice(-90), html, z); } else { const [c, z, long] = KINDS[cls] || KINDS.streak, t = S.type(box, 0, 0, voice, c, { align: 'center', line: [out(), rim] }), text = new DOMParser().parseFromString(html, 'text/html').body.textContent; t.set(text); size = Math.min(z, .9 * W / t.w); ms = long; const half = t.w * size / 2 + 8; box.x = Math.max(half, Math.min(W - half, x)); }
      if (quick) { box.scale.set(size); return S.after(ms, () => box.destroy({ children: true })); } const up = cls === 'streak' ? 90 : 190, x0 = box.x;
      S.run(ms, v => { const a = Math.min(1, v / .18); box.y = y - 14 * a - (up - 14) * Math.max(0, (v - .18) / .82); if (up > 90) { box.x = x0 + Math.sin(v * 6) * 9; box.rotation = Math.sin(v * 7) * .13; } box.scale.set(size * (v < .18 ? .25 + a : v < .3 ? 1.25 - (v - .18) * 2.1 : 1) * (v > .88 ? (1 - v) / .12 : 1)); }, { ease: 'line', done: () => box.destroy({ children: true }) });
    }

    const emote = flights(S, air, pid => one(pid)?.cat, () => [...all.values()].map(s => s.cat));

    // What may fly is painted now, and what an element of the page that stands for a companion passes on.
    const scarves = [...new Set(seats.map(s => Art.at(s.cat).scarf))]; S.ready({ kinds: ['pom', 'scrap', 'ball', 'star'], colors: [...Art.wools, ...scarves, '#fffaf0', '#ffdf5e'], works: scarves.map(c => [c, '#fffaf0']) }); S.ready({ kinds: ['heart'], colors: ['#ff3d63', '#ff8fa8'] }); S.ready({ kinds: ['pom', 'scrap'], colors: ['#e8745e', '#ffc9b8'] });
    for (const c of scarves) { ball(c); S.strand(air, c, c, () => [-99, -99], 1); }
    const words = S.type(air, 0, 0, voice, '#fff', { line: [out(), rim] }); words.box.visible = false;
    return {
      all, one, under, away, badges, badgeOf, emote, voice, rim, big, letters: text => words.ready(text),
      digits(size, letters) { const t = S.type(air, 0, 0, F(size), '#fff', { line: [out(), size * .22] }); t.ready(letters); t.box.destroy({ children: true }); },
      // One acts on another: they come forward, the others step back. d: the way, 1 to the right. No one: all as before.
      stage(from, to, d = 1) { for (const s of all.values()) { const me = s.pid === from ? [1.14, 6, 0xffffff] : s.pid === to ? [1.05, 5, 0xffffff] : from ? [.9, 0, 0xb3a9c9] : [1, 0, 0xffffff]; s.stand.tint = me[2]; if (quick) s.stand.scale.set(me[0]); else S.to(s.stand, { scale: me[0], rotation: me[1] * d * Math.PI / 180 }, 300, { ease: 'bounce' }); } if (from && one(from)) crew.addChild(one(from).g); S.draw(); },
      // The last seconds: nobody can sit still.
      shiver: (() => { let go = null; return on => { if (!on === !go) return; go?.stop(); go = null; for (const s of all.values()) s.stand.x = 0; if (on && !quick) go = S.run(160, v => { const q = Math.sin(v * 2 * Math.PI); for (const s of all.values()) s.stand.x = q; }, { loop: true, ease: 'line' }); S.draw(); }; })(),
      // el: the .seat of the page, laid over the drawing; its .cat and .head are then the drawn ones.
      bind(el) { const s = one(el.dataset.pid), cat = el.querySelector('.cat'), head = el.querySelector('.head'); if (!s || !cat) return; Object.assign(el.style, { left: s.x - s.w / 2 + 'px', top: s.y - 1.15 * s.w + 'px', width: s.w + 'px', height: s.w * 7 / 6 + 'px' }); cat.drawn = s.cat; s.cat.feel(cat.dataset.mood || 'idle'); cat.knit = (list, o) => { if (/%,-62%|px,-62%/.test(list.map(f => f.transform).join())) crew.addChild(s.g); return S.frames(s.cat.act, list, o, [s.w, s.w * 7 / 6]); }; if (head) head.knit = (list, o) => S.frames(s.cat.nod, list, o, [s.w, s.w], s.cat.u); },
      // All that Fx does, here on the drawing.
      ink: { burst: S.burst, confetti: S.confetti, cannon: S.cannon, rocket: (x, y, a, b, r, c, d, wait = 0) => S.rocket(x, y, a, b, r, c, d, wait, sky), toss: (x, y, a, b, c, size, done) => thrown(x, y, a, b, c, size, done, 620, 120 + Math.abs(b - y) * .25), roll: (x, y, a, b, c, size, done) => thrown(x, y, a, b, c, size, done, 900, 0), float, emote: (id, pid) => emote(id, pid), clear() {} },
    };
  }
  // A line over the room, on a strip that lets it be read.
  const strip = (S, to, name, text, x, y, size, w = 800) => { const f = P().font(size, w), l = P().measure(text, f) + 1.6 * size, h = 1.7 * size; return S.pic(to, S.piece(`strip|${name}|${text}|${size.toFixed(1)}|${Knit.day()}`, [-l / 2, -h / 2, l, h], g => { P().shape(g, -l / 2, -h / 2, l, h, .7 * size); g.fillStyle = `color-mix(in srgb, ${Knit.css('--halo')} 84%, transparent)`; g.fill(); P().write(g, text, 0, 0, f, Knit.css('--fg')); }), x, y); };
  // What a table that plays together has: the balls of wool that are left, its points, and the scarf it knits, a piece for each player, as long as their share.
  //   c: { balls: { x, y, size }, tally: { x, y, size, w }, scarf: { x, y, w, h, flat, fringe } }   flat: lying, from left to right   m: { lives, goal, have, parts: [{ pid, c, cat, look, p }] }
  function shared(S, desk, c, m, k) {
      const F = s => P().font(s), z = c.balls.size, whole = P().figure(`<svg viewBox="-9 -8.5 117 117">${Art.ball()}</svg>`, z), balls = [0, 1, 2].map(i => S.pic(desk, S.piece(`life|${z.toFixed(1)}`, [-z / 2 - 2, -z / 2 - 2, z + 4, z + 8], g => P().shadow(g, '#0003', 3 * k, 0, () => whole.paint(g, 0, 0))), c.balls.x + (i - 1) * z * 1.12, c.balls.y)), big = F(c.tally.size * 1.3), small = F(c.tally.size), line = [Knit.css('--out') || '#2a1c4d', c.tally.size * .22], total = S.group(desk, c.tally.x, c.tally.y), sum = S.group(total), n1 = S.type(sum, 0, -1 * k, big, '#ffd45c', { line }), n2 = S.type(sum, 0, 0, small, '#fff', { line }); n1.ready('0123456789'); n2.set(`/ ${m.goal}`);
      const r = c.scarf, { w, h, fringe } = r, cuts = [], lift = fringe ? .36 * w : 0, bar = S.group(desk, r.x, r.y), strips = new Map(), dash = Math.max(3, 3 * k), chevron = (g, w, h) => { const s = w / Math.max(4, Math.round(w / (12 * k))), q = s * 10 / 12; for (let y = 0; y < h + q; y += q) for (let x = -w / 2; x < w / 2 - 1; x += s) { const v = (a, b, c, d, e, f) => { g.beginPath(); g.moveTo(x + a * s / 12, y + b * s / 12); g.lineTo(x + c * s / 12, y + d * s / 12); g.lineTo(x + e * s / 12, y + f * s / 12); g.stroke(); }; g.lineCap = 'round'; g.strokeStyle = '#ffffff6b'; g.lineWidth = s / 4; v(1.5, 1.5, 6, 7, 10.5, 1.5); g.strokeStyle = '#180a3557'; g.lineWidth = s / 9; v(0, 4, 6, 10, 12, 4); } };
      if (r.flat) bar.rotation = -Math.PI / 2; S.pic(bar, S.piece(`scarfbed|${!!fringe}|${Math.round(w)}|${Math.round(h)}`, [-w / 2 - 2, -2, w + 4, h + 4], g => { P().shape(g, -w / 2, fringe ? 0 : -12, w, h + (fringe ? 0 : 12), 10 * k); g.save(); g.clip(); g.fillStyle = '#1c1145b0'; g.fillRect(-w / 2, 0, w, h); g.restore(); g.setLineDash([9 * k, 6 * k]); g.strokeStyle = '#cdbcff'; g.lineWidth = dash; P().shape(g, -w / 2 + dash / 2, fringe ? dash / 2 : -12, w - dash, h + (fringe ? -dash : 12 - dash / 2), 10 * k); g.stroke(); })); const wool = S.group(bar), heads = S.group(bar);
      for (const p of m.parts) { const t = S.piece(`strip|${p.c}|${Math.round(w)}|${Math.round(h)}`, [-w / 2, 0, w, h], g => { g.fillStyle = p.c; g.fillRect(-w / 2, 0, w, h); chevron(g, w, h); g.fillStyle = '#ffffff40'; g.fillRect(-w / 2, 0, 4 * k, h); g.fillStyle = '#180a3547'; g.fillRect(w / 2 - 4 * k, 0, 4 * k, h); }), cut = new PIXI.Texture({ source: t.source, frame: t.frame.clone(), defaultAnchor: t.defaultAnchor, dynamic: true }), o = S.pic(wool, cut), hz = fringe ? 1.34 * w : r.flat ? 1.02 * w : Math.min(50 * k, w * .58), seam = S.pic(wool, S.piece(`seam|${Math.round(w)}`, [-w / 2, -dash / 2, w, dash], g => { g.strokeStyle = '#fff3dc'; g.lineWidth = dash; g.setLineDash([9 * k, 6 * k]); g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke(); })), head = S.figure(heads, `face|${p.pid}|${p.cat}|${p.look || ''}`, Art.head(p.cat, 'happy', p.look), hz, lift, 0, 'happy'); if (r.flat) head.rotation = Math.PI / 2; strips.set(p.pid, { o, cut, tall: t.frame.height, seam, head, hz, long: 0 }); cuts.push(cut); }
      // Lying on a page it has a fringe at both ends; hanging, a rod.
      const ends = fringe ? [0, 1].map(i => S.group(bar, 0, i ? h : 0)) : [], tassel = (o, c, d) => { const l = 13 * k; o.removeChildren(); S.pic(o, S.piece(`fringe|${c}|${Math.round(w)}|${d}`, [-w / 2, d < 0 ? -l : 0, w, l], g => { g.fillStyle = c; for (let x = -w / 2 + 4 * k; x < w / 2 - 5 * k; x += 7 * k) g.fillRect(x, d < 0 ? -l : 0, 5 * k, l); })); }; if (fringe) for (const p of m.parts) for (const d of [-1, 1]) tassel(ends[0], p.c, d); // both painted now
      if (!fringe) S.pic(bar, S.piece(`rod|${Math.round(w)}`, [-w / 2 - 15 * k, -8 * k, w + 30 * k, 17 * k], g => { P().shape(g, -w / 2 - 14 * k, -4 * k, w + 28 * k, 11 * k, 6 * k); g.fillStyle = '#a8743d'; g.fill(); P().shape(g, -w / 2 - 14 * k, -7 * k, w + 28 * k, 11 * k, 6 * k); g.fillStyle = '#f0c98f'; g.fill(); })); let was = null, go = null, said = -1;
      const put = () => { let y = 0, first = true; for (const s of strips.values()) { const l = s.long, on = l > .5; s.o.visible = on; s.seam.visible = on && !first; s.head.visible = l > s.hz * .3; if (!on) continue; s.cut.frame.height = Math.min(s.tall, l); s.cut.update(); s.o.anchor.y = 0; s.o.y = s.seam.y = y; s.head.y = y + l / 2; s.head.scale.set(Math.min(1, l * 1.15 / s.hz)); y += l; first = false; } };
      return { parts: { balls, sum, bar }, clean() { for (const c of cuts) c.destroy(); }, set({ lives, goal, have, parts }) { const key = JSON.stringify([lives, goal, have, parts.map(p => p.p)]); if (key === was) return; const fresh = was === null; was = key; if (fringe) { const on = parts.filter(p => p.p > 0), full = have >= goal; ends[0].visible = !!on.length; ends[1].visible = full && !!on.length; if (on.length) { tassel(ends[0], on[0].c, -1); tassel(ends[1], on.at(-1).c, 1); } } balls.forEach((b, i) => { b.alpha = i < lives ? 1 : .3; b.tint = i < lives ? 0xffffff : 0x999999; }); if (have !== said) { n1.set(have); n2.set(`/ ${goal}`); const all = n1.w + 8 * k + n2.w; n1.box.x = -all / 2; n2.box.x = all / 2 - n2.w; total.scale.set(Math.min(1, (c.tally.w || all) / all)); if (!fresh) S.frames(sum, [{ transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 260 }); said = have; }
        const sumOf = parts.reduce((n, p) => n + p.p, 0), to = new Map(parts.map(p => [p.pid, h * p.p / Math.max(1, goal, sumOf)])), from = new Map([...strips].map(([id, s]) => [id, s.long])); go?.stop?.(); const step = v => { for (const [id, s] of strips) s.long = from.get(id) + ((to.get(id) || 0) - from.get(id)) * v; put(); }; if (fresh) { step(1); S.draw(); } else go = S.run(420, step, { ease: 'spring' }); } };
  }
  return { open, files, strip, flights, actor, reach, shared, MOODS };
})();
window.Troupe = Troupe;
