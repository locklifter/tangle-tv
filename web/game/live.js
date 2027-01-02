// The big screen while a round runs: what the companions get up to, and what the whole table is cheered for.
// It never shows a word, a letter that was used, or a score: those stay secret until the reveal.
const Live = (app, mood) => {
  const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  const seats = () => [...app.querySelectorAll('.couch .seat[data-pid]:not(.away), .crowd [data-pid]')], catOf = s => s?.querySelector('.cat');
  const free = s => { const c = catOf(s); return c && (!c.dataset.rest || c.dataset.mood === c.dataset.rest); };
  let key = '', nextAct = 0, total = 0, last = {}, runs = {}, saidAt = 0, stage = 0, time = 0, notes = {};
  const calm = () => document.body.classList.contains('calm');

  function begin(k) { key = k; total = 0; stage = 0; last = {}; runs = {}; saidAt = 0; notes = {}; nextAct = Date.now() + 2500; }

  /* ---------- A word was found ---------- */
  // The companion throws a ball of its own wool at the board. The tile it hits is picked at random.
  function toss(seat, color, big) {
    const svg = app.querySelector('.stage .board'), cat = catOf(seat); if (!svg || !cat) return;
    const tiles = [...svg.querySelectorAll('.tile')], n = Math.sqrt(tiles.length), low = tiles.slice(-2 * n), i = tiles.indexOf(any(low));
    const [x, y] = Fx.mid(cat), [a, b] = Fx.mid(tiles[i]);
    Fx.toss(x, y - 20, a, b, color, big ? 46 : 34, () => {
      if (!svg.isConnected) return;
      for (const j of [i, i - 1, i + 1, i - n]) {
        if (!tiles[j] || (Math.abs(j % n - i % n) > 1)) continue;
        const k = j === i ? 1 : .45, frames = [{ transform: 'none' }, { transform: `scale(${1 - .14 * k}) rotate(${rnd(-7, 7) * k}deg)` }, { transform: `scale(${1 + .07 * k})` }, { transform: 'none' }];
        [tiles[j], svg.querySelector(`[data-t="${j}"]`)].forEach(e => Fx.anim(e, frames, { duration: 380, easing: 'ease-out' }));
      }
      if (big) Fx.anim(svg, [{ transform: 'none' }, { transform: 'scale(1.03) rotate(-.8deg)' }, { transform: 'none' }], { duration: 340 });
    });
  }
  function wave(m, ms = 1500, from = 0) { seats().forEach((s, i) => setTimeout(() => mood(catOf(s), m, ms), Math.abs(i - from) * 90)); }
  const SHOUTS = { all: '#ffdf5e', long: '#7ff0e2', run: '#ffb0d0' };
  function banner(text, cls) { // drawn; the page says it to a screen reader
    app.querySelectorAll('.cheer').forEach(e => e.remove()); const d = document.createElement('p'); d.className = 'cheer'; d.setAttribute('role', 'status'); d.innerHTML = text; (app.querySelector('.round') || app).append(d);
    table?.say(d.textContent, SHOUTS[cls]); saidAt = Date.now(); setTimeout(() => d.remove(), 2600);
  }
  // pid found a word of this many letters. words: how many everyone has now.
  function found({ pid, name, length, words, color }) {
    const now = Date.now(), all = seats(), at = all.findIndex(s => s.dataset.pid === pid), seat = all[at]; if (!seat) return;
    const note = notes[pid] ||= { first: time, runs: 0 }; note.last = time; last[pid] = now; toss(seat, color, length >= 5);
    const run = runs[pid] = (runs[pid] || []).filter(t => now - t < 9000); run.push(now); note.runs = Math.max(note.runs, run.length);
    const steps = [10, 25, 50, 75, 100, 150, 200, 250, 300], mark = steps.filter(s => s > total && s <= words).at(-1); total = Math.max(total, words);
    if (mark) { banner(T('{0} words, all of you!', mark), 'all'); wave('love', 1700, at); Fx.confetti(calm() ? 24 : 60); Sound.play('go'); return; }
    if (now - saidAt < 5000) return;
    if (length >= 7) { banner(T('{0} finds a word of {1} letters!', name, length), 'long'); all.forEach((s, i) => { if (i !== at) mood(catOf(s), 'shock', 1500); }); Sound.play('crash'); }
    else if (run.length >= 4) { runs[pid] = []; banner(T('{0} is on a roll!', name), 'run'); look(at); Sound.play('chime'); }
  }

  /* ---------- Between words ---------- */
  const headOf = s => s && s.querySelector('.cat .head');
  function look(at, ms = 1500) { seats().forEach((s, i) => { if (i !== at) Fx.anim(headOf(s), [{ transform: 'none' }, { transform: `translateX(${i < at ? 5 : -5}px) rotate(${i < at ? 9 : -9}deg)`, offset: .2 }, { transform: `translateX(${i < at ? 5 : -5}px) rotate(${i < at ? 9 : -9}deg)`, offset: .8 }, { transform: 'none' }], { duration: ms, easing: 'ease-in-out' }); }); }
  // Paws come out for a moment. The poses themselves are in places.css.
  function pose(cat, name, ms) { if (!cat) return; if (cat.closest('.play')) return pen?.pose(name, ms); if (cat.drawn) return cat.drawn.pose(name, ms); cat.dataset.paws = name; clearTimeout(cat.pawsBack); cat.pawsBack = setTimeout(() => { delete cat.dataset.paws; }, ms); }
  // What one of them does without the others: these also suit the companion of someone who plays alone.
  const solos = {
    yawn(c) { mood(c, 'yawn', 1900, false); pose(c, 'yawn', 1900); Fx.anim(c, [{ transform: 'none' }, { transform: 'scale(.95,1.07)', offset: .4 }, { transform: 'scale(1.05,.95)', offset: .75 }, { transform: 'none' }], { duration: 1900, easing: 'ease-in-out' }); },
    scratch(c) { mood(c, 'happy', 1700, false); pose(c, 'scratch', 1700); Fx.anim(c.querySelector('.head'), [{ transform: 'none' }, { transform: 'rotate(9deg)', offset: .15 }, { transform: 'rotate(9deg)', offset: .85 }, { transform: 'none' }], { duration: 1700, easing: 'ease-in-out' }); },
    // Studies the board, a paw on the chin, and has an idea or not.
    think(c) {
      const svg = app.querySelector('.board'), side = svg ? Math.sign(Fx.mid(svg)[0] - Fx.mid(c)[0]) || 1 : 1; pose(c, 'think', 2300);
      Fx.anim(c.querySelector('.head'), [{ transform: 'none' }, { transform: `translate(${3 * side}px,-4px) rotate(${7 * side}deg)`, offset: .2 }, { transform: `translate(${3 * side}px,-4px) rotate(${3 * side}deg)`, offset: .5 }, { transform: `translate(${3 * side}px,-4px) rotate(${8 * side}deg)`, offset: .8 }, { transform: 'none' }], { duration: 2300, easing: 'ease-in-out' });
      setTimeout(() => { if (c.isConnected && (!c.dataset.rest || c.dataset.mood === c.dataset.rest)) mood(c, Math.random() < .6 ? 'happy' : 'sad', 900); }, 2300);
    },
    nerves(c) { mood(c, 'nervous', 1500, false); pose(c, 'bite', 1500); },
    hide(c) { mood(c, 'nervous', 1900, false); pose(c, 'hide', 1900); },
  };
  let aloneAt = 0, aloneLeft = 0;
  function alone(c, left, since) {
    if (!c || Fx.still.matches || document.hidden || (c.dataset.rest && c.dataset.mood !== c.dataset.rest)) return;
    const now = Date.now();
    if (left <= 10) { if (left > 0 && left !== aloneLeft && left % 2 === 0) solos[left <= 4 ? 'hide' : 'nerves'](c); aloneLeft = left; return; }
    if (now < aloneAt) return; const first = !aloneAt || now - aloneAt > 60000; aloneAt = now + rnd(5000, 9000); if (!first) solos[now - since > 20000 ? any(['yawn', 'scratch', 'think']) : any(['think', 'scratch'])](c);
  }
  const acts = {
    scratch: s => solos.scratch(catOf(s)), think: s => solos.think(catOf(s)),
    // Looks at a neighbour, who looks back.
    glance(s, i, all) { const j = i ? i - 1 : 1, o = all[j]; if (!o) return acts.yawn(s); const d = j > i ? 1 : -1; [[s, d], [o, -d]].forEach(([e, k], n) => Fx.anim(headOf(e), [{ transform: 'none' }, { transform: `translateX(${5 * k}px) rotate(${10 * k}deg)`, offset: .25 }, { transform: `translateX(${5 * k}px) rotate(${10 * k}deg)`, offset: .75 }, { transform: 'none' }], { duration: 1700, delay: n * 500, easing: 'ease-in-out' })); setTimeout(() => { if (free(s)) mood(catOf(s), 'happy', 900, false); }, 800); },
    yawn: s => solos.yawn(catOf(s)),
    // Pats a ball of wool over to someone else.
    play(s, i, all) {
      const o = all[i + 1] || all[i - 1]; if (!o) return acts.spin(s);
      const [x] = Fx.mid(catOf(s)), [a] = Fx.mid(catOf(o)), y = catOf(s).getBoundingClientRect().bottom - 14; mood(catOf(s), 'happy', 900);
      Fx.roll(x, y, a, y, s.style.getPropertyValue('--c') || '#ffab91', 38, () => { if (free(o)) mood(catOf(o), 'happy', 900); });
    },
    // Bumps the neighbour.
    tease(s, i, all) {
      const o = all[i + 1] || all[i - 1]; if (!o || !free(o)) return acts.spin(s);
      const d = all.indexOf(o) > i ? 1 : -1; Fx.anim(catOf(s), [{ transform: 'none' }, { transform: `translateX(${-8 * d}%) rotate(${-5 * d}deg)`, offset: .4 }, { transform: `translateX(${30 * d}%) rotate(${8 * d}deg)`, offset: .6 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
      setTimeout(() => { mood(catOf(o), 'shock', 700); setTimeout(() => mood(catOf(s), 'laugh', 1300), 250); }, 520);
    },
    spin(s) { Fx.anim(catOf(s), [{ transform: 'none' }, { transform: 'translateY(-16%) scaleX(.1)' }, { transform: 'translateY(-16%) scaleX(-1)' }, { transform: 'translateY(-16%) scaleX(-.1)' }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' }); },
    // Nobody has found anything for a while: a nap, until its player's next word.
    nap(s) { mood(catOf(s), 'sleep', 5000, false); const [x, y] = Fx.mid(catOf(s)); for (let i = 0; i < 3; i++) setTimeout(() => { if (s.isConnected && !free(s)) Fx.float(x + 26 + i * 8, y - 30, 'z', 'zed'); }, 500 + i * 800); },
  };
  Object.assign(acts, {
    // The whole row dances, every other one the other way.
    dance(s, i, all) { all.forEach((o, n) => { const d = n % 2 ? -1 : 1; Fx.anim(catOf(o), [{ transform: 'none' }, { transform: `translateY(-7%) rotate(${7 * d}deg)` }, { transform: 'scale(1.05,.95)' }, { transform: `translateY(-7%) rotate(${-7 * d}deg)` }, { transform: 'none' }], { duration: 960, iterations: 4, easing: 'ease-in-out' }); if (free(o)) mood(catOf(o), 'happy', 3800); }); },
    // One after the other, like the crowd at a match.
    ola(s, i, all) { all.forEach((o, n) => { Fx.anim(catOf(o), [{ transform: 'none' }, { transform: 'scale(1.08,.88)' }, { transform: 'translateY(-22%) scale(.95,1.08)' }, { transform: 'none' }], { duration: 620, delay: n * 130, easing: 'ease-in-out' }); setTimeout(() => { if (free(o)) mood(catOf(o), 'happy', 700); }, n * 130 + 150); }); },
    // Jumps right over a neighbour and back.
    leap(s, i, all) {
      const o = all[i + 1] || all[i - 1]; if (!o || !free(o)) return acts.spin(s);
      const far = Fx.mid(catOf(o))[0] - Fx.mid(catOf(s))[0], over = far * 1.55, d = Math.sign(far); s.style.zIndex = 5;
      const a = Fx.anim(catOf(s), [{ transform: 'none' }, { transform: 'scale(1.1,.85)', offset: .08 }, { transform: `translate(${over / 2}px,-62%) rotate(${10 * d}deg)`, offset: .25 }, { transform: `translate(${over}px,0)`, offset: .42 }, { transform: `translate(${over}px,0)`, offset: .6 }, { transform: `translate(${over / 2}px,-62%) rotate(${-10 * d}deg)`, offset: .78 }, { transform: 'none' }], { duration: 2300, easing: 'linear' });
      if (a) a.onfinish = () => { s.style.zIndex = ''; }; setTimeout(() => mood(catOf(o), 'shock', 900), 350); setTimeout(() => { if (free(o)) mood(catOf(o), 'laugh', 1000); }, 1500);
    },
    // Two of them jump up and clap paws.
    clap(s, i, all) {
      const o = all[i + 1] || all[i - 1]; if (!o || !free(o)) return acts.spin(s); const d = all.indexOf(o) > i ? 1 : -1;
      [[s, d], [o, -d]].forEach(([e, k]) => { Fx.anim(catOf(e), [{ transform: 'none' }, { transform: 'scale(1.08,.9)' }, { transform: `translate(${16 * k}%,-20%) rotate(${12 * k}deg)` }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' }); pose(catOf(e), 'clap', 1100); mood(catOf(e), 'happy', 1100); });
      setTimeout(() => { const [x, y] = Fx.mid(catOf(s)), [a] = Fx.mid(catOf(o)); if (s.isConnected) Fx.burst((x + a) / 2, y - 34, 8, ['#ffdf5e', '#fffaf0'], ['star'], .6); }, 480);
    },
    // Someone wears something nice: they show it, and the others admire it or grumble about a crown.
    envy(s, i, all) {
      const dressed = all.filter(o => o.querySelector('.worn, .crownart')); if (!dressed.length || all.length < 2) return acts.glance(s, i, all);
      show(any(dressed), all);
    },
  });
  function show(star, all) {
    const at = all.indexOf(star), crown = !!star.querySelector('.crownart'); if (at < 0) return;
    Fx.anim(catOf(star), [{ transform: 'none' }, { transform: 'translateY(-10%) rotate(-8deg) scale(1.08)' }, { transform: 'translateY(-4%) rotate(8deg) scale(1.08)' }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' }); if (free(star)) mood(catOf(star), 'love', 1700); look(at, 1700);
    const o = all[at + 1] || all[at - 1]; if (!o) return;
    setTimeout(() => { if (!free(o)) return; const jealous = crown && Math.random() < .5; mood(catOf(o), jealous ? 'angry' : 'love', 1300); const [x, y] = Fx.mid(catOf(o)); if (!jealous) Fx.burst(x, y - 24, 5, ['#ff3d63', '#ff8fa8'], ['heart'], .5); }, 600);
  }
  const admire = pid => { const all = seats(), s = all.find(o => o.dataset.pid === pid); if (s && !Fx.still.matches) show(s, all); };
  // In the lobby, between rounds and at the end the companions have time for longer games.
  let nextMill = 0, millAt = '';
  function mill(phase) {
    const now = Date.now(); if (millAt !== phase) { millAt = phase; nextMill = now + (phase === 'final' ? 7000 : 2500); return; }
    if (now < nextMill || Fx.still.matches || document.hidden || document.querySelector('.bragcard')) return;
    nextMill = now + rnd(3200, 5600) * (calm() ? 1.6 : 1);
    const all = seats(), list = all.filter(free); if (!list.length) return; const s = any(list);
    acts[any(all.length < 2 ? ['spin', 'yawn', 'scratch'] : calm() ? ['leap', 'clap', 'glance', 'tease'] : phase === 'final' ? ['dance', 'dance', 'ola', 'clap'] : ['dance', 'ola', 'leap', 'clap', 'envy', 'envy', 'tease', 'play', 'glance', 'scratch', 'yawn'])](s, all.indexOf(s), all);
  }
  function idle() {
    const all = seats(), list = all.filter(free); if (!list.length) return;
    const s = any(list), i = all.indexOf(s), quiet = Date.now() - (last[s.dataset.pid] || Date.now()) > 25000;
    acts[quiet && Math.random() < .5 ? 'nap' : any(['glance', 'play', 'tease', 'yawn', 'scratch', 'scratch', 'think', 'think', 'think', 'spin', 'leap', 'clap', 'envy'])](s, i, all);
  }

  /* ---------- Every tick of a round ---------- */
  function tick(k, left) {
    if (k !== key) begin(k);
    time = left;
    document.body.classList.toggle('tense', left <= 10 && left > 0);
    if (Fx.still.matches || document.hidden) return;
    const now = Date.now();
    if (left <= 10) {
      // Nerves: they all jump at ten seconds, then one after the other.
      if (left > 0 && stage !== left) { stage = left; if (left === 10) wave('shock', 1600); else seats().filter(() => Math.random() < (left <= 5 ? .7 : .4)).filter(free).forEach(s => solos[left <= 4 && Math.random() < .5 ? 'hide' : 'nerves'](catOf(s))); }
    } else if (now > nextAct) { nextAct = now + rnd(1700, 3600) * (calm() ? 2 : 1); idle(); }
  }
  /* ---------- Mentions between rounds ---------- */
  // One for each player at most. They tell how someone played, never which words or how many points.
  function awards(players, secs, secret) { // secret: the round is still to be counted, so nothing about how many words
    const out = [], best = (f, least) => players.filter(p => !out.some(a => a.pid === p.pid)).map(p => [f(p, notes[p.pid] || {}), p.pid]).filter(x => x[0] >= least).sort((a, b) => b[0] - a[0])[0];
    const give = (title, text, f, least, n = v => v) => { const b = out.length < 3 && players.length > 1 && best(f, least); if (b) out.push({ pid: b[1], title, text, n: n(b[0]) }); };
    const kinds = [
      () => give('Longest word', '{0} letters', p => Math.max(0, ...p.words.map(w => w.length)), 5),
      () => give('Quickest paw', 'first word after {0} s', (p, n) => n.first === undefined ? -1 : 1000 - (secs - n.first), 985, v => 1000 - v),
      () => give('At the last second', 'a word {0} s before the end', (p, n) => n.last === undefined ? -1 : 100 - n.last, 92, v => 100 - v),
      () => secret || give('On fire', '{0} words in a flash', (p, n) => n.runs || 0, 4),
      () => secret || give('Small word collector', '{0} words of three letters', p => p.words.filter(w => w.length === 3).length, 5),
      () => give('Never the same length', '{0} different lengths', p => new Set(p.words.map(w => w.length)).size, 4),
    ];
    kinds.map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).forEach(k => k[1]());
    return out;
  }
  const stop = () => { document.body.classList.remove('tense'); };
  return { found, tick, stop, awards, mill, admire, pose, alone, solos };
};
