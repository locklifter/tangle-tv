// The numbers of one person: where they stand, their trophies, their words and their parties. On the TV anyone in the
// house can be chosen; on a phone it is the phone's own player.
const Numbers = ({ app, boardAndWords, byValue, records, fix, tables, me, saved, kinds, dateOf, langOf, need, today, here, opened }) => {
  const TV = !!Net.tv, key = s => String(s || '').trim().toLowerCase(), safe = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const st = { tab: 'me', who: '', vs: '', kind: 'all', lang: '', letter: '' };
  let people = [], looked = 0, back = 0, open = null; const kept = new Map();
  const face = (p, m = 'happy', more) => ({ name: p.name, cat: Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), look: (p.look || []).map(x => x | 0), mood: m, ...more }), choice = (num, text, on) => ({ num, text, on: !!on });
  const show1 = (w, l) => Core.show(w, l); // a word with its accents
  const percent = n => n + (lang === 'fr' ? '\u00a0%' : '%');

  /* ---------- Whose numbers ---------- */
  const own = () => { const m = me(); return { key: key(m.name) || '-', name: m.name || T('This device'), cat: m.cat, look: m.look, pids: [m.pid], mine: true }; };
  // Two devices of one person, known by the name, count as one player, as on the household page.
  async function findPeople() {
    if (!Store.saves || Date.now() - looked < 60000) return;
    const list = await Store.players(), by = new Map(), m = own();
    for (const p of list) { const k = key(p.name), e = by.get(k); if (e) e.pids.push(p.pid); else by.set(k, { key: k, name: p.name, cat: p.cat, look: p.look, pids: [p.pid], mine: k === m.key }); }
    if (!by.has(m.key) && (!TV || records().some(r => r.w))) by.set(m.key, m);
    people = [...by.values()]; looked = Date.now();
  }
  const someone = k => people.find(p => p.key === k) || (k === own().key ? own() : null);
  async function fetchFor(p) {
    const at = kept.get(p.key); if (at && Date.now() - at.t < 60000) return;
    const all = new Map(); if (p.pids.includes(me().pid)) for (const r of records()) if (r.w || r.kind === 'match') all.set(r.id, r);
    for (const id of p.pids) for (const r of (await Store.other(id)).records) if (r.kind !== 'table' && r.kind !== 'coop') all.set(r.id, fix(r));
    kept.set(p.key, { t: Date.now(), list: [...all.values()].sort((a, b) => a.t - b.t) });
  }
  // Someone else's result of today's puzzle stays hidden until this device's player has played it, words included.
  function roundsOf(p) {
    const mine = records(), list = p.mine && !TV ? mine : kept.get(p.key)?.list || (p.mine ? mine : []);
    return list.filter(r => r.w && Array.isArray(r.w) && !(r.kind === 'daily' && r.day === today() && !(p.mine && !TV) && !mine.some(x => x.kind === 'daily' && x.day === r.day && langOf(x) === langOf(r))));
  }

  /* ---------- What the rounds say ---------- */
  // For comparing rounds a word is worth its plain points, without the doubles that depend on the others.
  const plain = r => r.w.reduce((s, [w]) => s + Core.points(w), 0), secs = r => Math.max(20, r.used || r.secs || 60);
  const pace = list => list.reduce((s, r) => s + plain(r), 0) / (list.reduce((s, r) => s + secs(r), 0) / 60 || 1);
  const has = r => Array.isArray(r.letters) && r.letters.length === r.size ** 2;
  const worth = (r, w, mark) => { Core.use(langOf(r)); return mark === 1 ? 0 : Core.points(w) * ((mark === 2 ? 2 : 1) + (r.special && has(r) && Core.boosted(r, w) ? 1 : 0)); };
  const ready = l => Core.ready(l) || (need(l).then(() => here() && !open && paint(), () => {}), false);

  function headline(rounds, p) {
    const n = rounds.length, last = rounds.slice(-10), before = rounds.slice(-40, -10), now = pace(last), you = !TV;
    if (before.length < 5) { const left = 15 - n, best = rounds.reduce((b, r) => r.score > b.score ? r : b); return ['happy', best.score, T('points in the best round so far.'), left > 1 ? T('{0} more to see the progress.', plural(left, 'round')) : T('One more round to see the progress.')]; }
    const up = Math.round((now / (pace(before) || 1) - 1) * 100);
    if (up >= 4) return ['love', '+' + percent(up), T(you ? 'Your last 10 rounds bring in more points than the ones before.' : 'The last 10 rounds bring in more points than the ones before.'), T('{0} points a minute now.', decimal(now))];
    if (up <= -4) return ['idle', '−' + percent(-up), T('A slower patch: the last 10 rounds bring in a little less than before.'), T('{0} points a minute now.', decimal(now))];
    return ['happy', decimal(now), T('points a minute, steady over the last 10 rounds.'), ''];
  }

  // A yarn that follows the average of five rounds, a small dot for each round and a star for each new best.
  function curve(rounds) {
    const narrow = innerWidth <= 760;
    const list = rounds.slice(narrow ? -25 : -40), from = rounds.length - list.length, v = rounds.map(r => pace([r])); let best = -1; const stars = new Set();
    v.forEach((x, i) => { if (x > best) { if (i >= 5) stars.add(i); best = x; } });
    const shown = v.slice(from), mean = list.map((_, i) => pace(rounds.slice(Math.max(0, from + i - 4), from + i + 1)));
    const most = Math.max(...shown, 1), step = [1, 2, 5, 10, 20, 50, 100].find(s => most / s <= 4) || 200, max = Math.ceil(most / step) * step;
    return { shown, mean, max, step, marks: [...stars].filter(i => i >= from).slice(-3).map(i => i - from), from: dateOf(list[0].t), to: list.length > 1 ? dateOf(list.at(-1).t) : '', key: [T('average of 5 rounds'), T('one round'), ...([...stars].some(i => i >= from) ? [T('a new best')] : [])],
      said: `${T('Points per minute')}: ${T('from {0} to {1}', decimal(mean[0]), decimal(mean.at(-1)))}`, tips: list.map((r, i) => T('{0}, {1}: {2}, {3} a minute', dateOf(r.t), T(kinds[r.kind] || 'Solo'), plural(r.score, 'point'), decimal(shown[i]))) };
  }

  // The TV shows the last rounds as knitted bars; an older record keeps its place in front of them.
  function knitBars(rounds) {
    const v = new Map(rounds.map(r => [r, pace([r])])), top = rounds.reduce((b, r) => v.get(r) >= v.get(b) ? r : b), kept = rounds.indexOf(top) >= rounds.length - 8, list = kept ? rounds.slice(-8) : [top, ...rounds.slice(-7)], most = v.get(top) || 1;
    return list.map((r, i) => { const best = r === top && list.length > 1; return { n: amount(v.get(r)), p: +(v.get(r) / most).toFixed(3), best, under: best ? T('Record') : i === (kept ? 0 : 1) ? dateOf(r.t) : '' }; });
  }

  /* ---------- Trophies ---------- */
  const STREAK = 2; // days in a row that make a streak
  function longestRun(days) { let best = 0; const set = [...new Set(days)].sort(); let n = 0, was = null; for (const d of set) { n = was && Math.round((Date.parse(d) - Date.parse(was)) / 864e5) === 1 ? n + 1 : 1; was = d; best = Math.max(best, n); } return best; }
  function crownRun(name) { let n = 0, best = 0; for (const t of tables()) { const p = t.players.find(p => key(p.name) === key(name)); if (!p) continue; n = p.place === 1 && p.total ? n + 1 : 0; best = Math.max(best, n); } return best; }
  function trophies(rounds, p) {
    const top = f => rounds.reduce((b, r) => { const n = f(r); return n > 0 && (!b || n > b.n) ? { n, r } : b; }, null);
    let long = null, rich = null;
    for (const r of rounds) for (const [w, , mark] of r.w) { if (!long || w.length > long.w.length) long = { w, r }; const n = Core.ready(langOf(r)) ? worth(r, w, mark) : 0; if (n > (rich?.n || 0)) rich = { n, w, r }; }
    const score = top(r => r.score), most = top(r => r.w.length), fast = top(r => pace([r])), run = longestRun(rounds.filter(r => r.kind === 'daily').map(r => r.day)), crowns = crownRun(p.name), different = new Set(rounds.flatMap(r => r.w.map(w => langOf(r) + w[0]))).size;
    const nice = x => show1(x.w, langOf(x.r));
    return [
      [0, 'Best round', score && plural(score.n, 'point'), score && dateOf(score.r.t), score?.r],
      [1, 'Longest word', long && nice(long), long && T('{0} letters', long.w.length), long?.r, long?.w],
      [2, 'Richest word', rich && nice(rich), rich && plural(rich.n, 'point'), rich?.r, rich?.w],
      [3, 'Most words', most && plural(most.n, 'word'), most && dateOf(most.r.t), most?.r],
      [4, 'Fastest round', fast && decimal(fast.n), fast && T('points a minute'), fast?.r],
      [5, 'Daily streak', run >= STREAK && plural(run, 'day'), T('in a row')],
      [6, 'Crown streak', crowns > 0 && (crowns > 1 ? T('{0} wins running', crowns) : T('1 win')), T('in a row')],
      [7, 'Word collection', different && plural(different, 'word'), T('all different')],
    ];
  }
  // What to do for those still to win, on the TV.
  const GOALS = [['Find your first word'], ['Find your first word'], ['Find your first word'], ['Find your first word'], ['Find your first word'], ['Play the daily puzzle {0} days in a row', STREAK], ['Win a party'], ['Find your first word']];
  const wall = list => ({ type: 'cups', title: T('Trophies'), say: TV ? '' : T('Touch a medal to see the board it was won on.'), win: T('To win'), list: list.map(([i, title, big, small, r, w]) => ({ i, title: T(title), big: big || '', small: small || '', goal: T(...GOALS[i]), num: !big ? '' : i === 7 ? 'tab:words' : i === 6 ? 'tab:games' : r && has(r) ? `see:${r.id}${w ? ':' + w : ''}` : '' })) });

  /* ---------- Advice ---------- */
  const ENDS = { fr: ['s', 'er', 'ee', 'es', 'ent', 'ons', 'ait', 'ais', 'ez', 're', 'te', 'ir'], en: ['s', 'ed', 'er', 'ing', 'es', 'ly', 'est', 'en', 'al'] };
  function advice(rounds) {
    const out = [], size = rounds.filter(r => r.size === 5).length > rounds.length / 2 ? 5 : 4, h = Core.heat(rounds, size), sum = h.reduce((a, b) => a + b, 0), late = rounds.slice(-20);
    if (sum >= 60) {
      const zones = [[0, 0, 'top left'], [1, 0, 'top right'], [0, 1, 'bottom left'], [1, 1, 'bottom right']].map(([cx, cy, name]) => { const cells = h.map((n, i) => [n, i]).filter(([, i]) => (cx ? i % size >= size - 2 : i % size < 2) && (cy ? Math.floor(i / size) >= size - 2 : i / size < 2)); return { name, share: cells.reduce((s, c) => s + c[0], 0) / sum / (cells.length / h.length) }; }).sort((a, b) => a.share - b.share);
      const heat = { heat: h.map(n => +(n / Math.max(1, ...h)).toFixed(2)) };
      out.push([heat, zones[0].share < .85 ? T(`Look more often at the ${zones[0].name} corner.`) : T('You use the whole board. Well done!'), zones[0].share < .85 ? T('It gives you {0} fewer letters than the rest of the board.', percent(Math.round((1 - zones[0].share) * 100))) : T('No corner is left behind.')]);
    }
    // The ending that is missed most often in the latest rounds, among the everyday words of those boards.
    const by = {}, l = late.length ? langOf(late.at(-1)) : 'en';
    if (Core.ready(l)) {
      Core.use(l);
      const hidden = new Set(); // an adventure board never tells which words it still holds
      for (const r of late.filter(r => langOf(r) === l && has(r)).slice(-10)) { const got = new Set(r.w.map(w => w[0])); for (const w of Core.suggest(r.letters, r.size)) for (const e of ENDS[l]) if (w.length >= e.length + 2 && w.endsWith(e)) { const x = by[e] ||= { e, all: 0, miss: [] }; x.all++; if (!got.has(w)) { x.miss.push(w); if (r.quest) hidden.add(w); } } }
      const e = Object.values(by).filter(x => x.miss.length >= 8 && x.e.length > 1 || x.miss.length >= 14).map(x => ({ ...x, score: x.miss.length * (x.miss.length / x.all) ** 3 * (x.e.length > 1 ? 1.6 : .3) })).sort((a, b) => b.score - a.score)[0];
      if (e) { const ex = [...new Set(e.miss)].filter(w => !hidden.has(w)).sort(byValue).slice(0, 3).map(w => show1(w, l)); out.push([{ end: '-' + (e.e === 'ee' && l === 'fr' ? 'ée' : e.e) }, T('Think of words ending in “-{0}”.', e.e === 'ee' && l === 'fr' ? 'ée' : e.e), ex.length ? T('{0} were left on your last boards, such as {1}.', e.miss.length, ex.join(', ')) : '']); }
    }
    const t = [0, 0, 0]; late.forEach(r => r.w.forEach(([, s]) => { t[Math.min(2, Math.max(0, Math.floor(s / r.secs * 3)))]++; }));
    if (t[0] + t[2] >= 20) { const bars = { bars: t.map(n => Math.max(.08, n / Math.max(...t))) }, less = Math.round((1 - t[2] / t[0]) * 100);
      out.push([bars, less > 20 ? T('Keep some breath for the end.') : less < -20 ? T('You finish stronger than you start.') : T('You keep a steady pace to the end.'), less > 20 ? T('You find {0} fewer words in the last third. Turning the board helps to see new ones.', percent(less)) : less < -20 ? T('Look for the easy short words as soon as the round starts.') : T('Same number of words from start to finish.')]); }
    return out.slice(0, 3);
  }
  const tips = list => list.length ? [{ type: 'tips', title: T('To score more'), list: list.map(([pic, a, b]) => ({ ...pic, a, b })) }] : [];

  /* ---------- The pages ---------- */
  function progress(all, p) {
    const inKind = st.kind === 'all' ? all : all.filter(r => r.kind === st.kind), [mood, main, a, b] = headline(all, p), days = all.filter(r => r.kind === 'daily').map(r => r.day);
    const has2 = ['party', 'daily', 'solo'].filter(k => all.some(r => r.kind === k)), streak = Core.streak(days, today());
    const figures = [[all.length, T(all.length > 1 ? 'rounds played' : 'round played')], [all.reduce((s, r) => s + r.w.length, 0), T('words found')], [Math.round(all.reduce((s, r) => s + r.score, 0) / all.length), T('points a round')], ...(streak ? [[streak, T('day daily streak')]] : [])];
    const first = TV && all.length < 15, pic = face(p, mood), kindOf = has2.length > 1 ? [['all', 'Everything'], ['party', 'Party'], ['daily', 'Daily'], ['solo', 'Solo']].filter(([k]) => k === 'all' || has2.includes(k)).map(([k, n]) => choice('kind:' + k, T(n), st.kind === k)) : [];
    return [{ type: 'me', pic, main: String(main), a: first ? T(main > 1 ? 'points in the best round' : 'point in the best round') : a, b, figures: figures.map(([v, l]) => [amount(v), l]) },
      { type: 'pace', title: T('Points per minute'), say: TV ? T('One bar for each round, the latest on the right.') : '', kinds: kindOf, ...(!inKind.length ? { none: T('No rounds of this kind yet') } : TV ? { bars: knitBars(inKind) } : { curve: curve(inKind) }) }];
  }
  function wordsPage(all) {
    const langs = [...new Set(all.map(langOf))], l = langs.includes(st.lang) ? st.lang : langs.includes(lang) ? lang : langs[0]; if (!ready(l)) return [{ type: 'words', parts: [{ title: T('Untangling the letters…'), say: '', words: [], none: '' }] }];
    Core.use(l); const count = new Map(); for (const r of all) if (langOf(r) === l) for (const [w] of r.w) count.set(w, (count.get(w) || 0) + 1);
    const list = [...count.keys()], chip = (w, times = '') => ({ w: show1(w, l), mean: w, n: w.length, times }), rare = list.filter(w => !Core.everyday(w)).sort((a, b) => count.get(a) - count.get(b) || byValue(a, b));
    const often = list.filter(w => count.get(w) > 1).sort((a, b) => count.get(b) - count.get(a) || byValue(a, b)).slice(0, TV ? 6 : 12), letters = [...new Set(list.map(w => w[0]))].sort(), at = letters.includes(st.letter) ? st.letter : '';
    const len = [3, 4, 5, 6, 7, 8].map(k => [k === 8 ? T('8 or more') : T('{0} letters', k), list.filter(w => Math.min(8, w.length) === k).length]), most = Math.max(1, ...len.map(x => x[1]));
    return [{ type: 'sum', half: true, n: amount(list.length), text: T(list.length > 1 ? 'different words in the collection' : 'word in the collection'), langs: langs.length > 1 ? [['en', 'English'], ['fr', 'Français']].map(([k, n]) => choice('lang:' + k, n, k === l)) : [], bars: len.map(([a, n]) => [a, amount(n), n / most]) },
      { type: 'words', half: true, parts: [{ title: T('The rarest finds'), say: T('Words outside the everyday list. Touch one to see what it means.'), words: rare.slice(0, TV ? 9 : 16).map(w => chip(w)), none: T('None yet. They will come!') }, ...(often.length ? [{ title: T('The favourites'), say: '', words: often.map(w => chip(w, count.get(w) + ' ×')) }] : [])] },
      ...(TV ? [] : [{ type: 'abc', title: T('The whole collection'), letters: letters.map(c => choice('letter:' + c, c.toUpperCase(), c === at)), words: at ? list.filter(w => w[0] === at).sort().map(w => chip(w)) : null, say: T('Choose a letter.') }])];
  }

  // The boards both played: the same round of a party, or the same daily puzzle.
  const boardKey = r => r.kind === 'daily' ? 'd' + r.day + langOf(r) : r.kind === 'party' && /^p-/.test(r.id) ? r.id.slice(0, r.id.lastIndexOf('-')) : '';
  function versus(p, q, mine, theirs) {
    const w = [0, 0]; let met = 0;
    for (const t of tables()) { const a = t.players.find(x => key(x.name) === key(p.name)), b = t.players.find(x => key(x.name) === key(q.name)); if (!a || !b) continue; met++; if (a.total !== b.total) w[a.total > b.total ? 0 : 1]++; }
    const mean = l => l.length ? Math.round(l.reduce((s, r) => s + r.score, 0) / l.length) : 0, long = l => { let b = null; for (const r of l) for (const [x] of r.w) if (!b || x.length > b[0].length) b = [x, langOf(r)]; return b; }, uniq = l => new Set(l.flatMap(r => r.w.map(x => langOf(r) + x[0]))).size;
    const [la, lb] = [long(mine), long(theirs)], rows = [[T('Finished ahead'), amount(w[0]), amount(w[1]), w[0], w[1]], [T('Points a round'), mean(mine), mean(theirs)], [T('Points a minute'), decimal(pace(mine)), decimal(pace(theirs)), pace(mine), pace(theirs)], [T('Different words'), amount(uniq(mine)), amount(uniq(theirs)), uniq(mine), uniq(theirs)], [T('Longest word'), la ? show1(...la) : '0', lb ? show1(...lb) : '0', la?.[0].length || 0, lb?.[0].length || 0]];
    const by = new Map(theirs.map(r => [boardKey(r), r])); let same = 0; const only = [[], []];
    for (const r of mine) { const k = boardKey(r), o = k && by.get(k); if (!o) continue; same++; const a = new Set(r.w.map(x => x[0])), b = new Set(o.w.map(x => x[0])); a.forEach(x => { if (!b.has(x)) only[0].push([x, langOf(r)]); }); b.forEach(x => { if (!a.has(x)) only[1].push([x, langOf(r)]); }); }
    const finds = (who, l) => ({ pic: face(who), text: T('{0} saw {1}', who.name, plural(l.length, 'word')), words: [...new Set([...l].sort((a, b) => byValue(a[0], b[0])).map(x => show1(...x)))].slice(0, 5).join(', ') });
    return { a: face(p, w[0] >= w[1] ? 'love' : 'idle'), b: face(q, w[1] >= w[0] ? 'love' : 'idle'), against: T('against'), rows: rows.map(([n, a, b, x = a, y = b]) => [String(a), n, String(b), Math.sign(y - x)]),
      say: same ? T('On the {0} you both played, words the other one missed:', plural(same, 'board')) : met ? '' : T('No game together yet.'), finds: same ? [finds(p, only[0]), finds(q, only[1])] : [] };
  }
  function gamesPage(all, p) {
    const parties = tables(), others = people.filter(x => x.key !== p.key).slice(0, TV ? 7 : 12), q = others.find(x => x.key === st.vs), got = q && kept.get(q.key);
    const list = Core.standings(parties).slice(0, 8), last = q && TV ? [] : all.slice(TV ? -3 : st.more ? -60 : -8).reverse();
    return [...(others.length ? [{ type: 'duel', title: T('Compare with'), faces: others.map(x => face(x, x.key === st.vs ? 'love' : 'idle', { num: 'vs:' + x.key, on: x.key === st.vs })), say: !q ? T('Choose someone to see you side by side.') : got ? '' : T('Looking…'), versus: q && got ? versus(p, q, all, roundsOf(q)) : null }] : []),
      ...(parties.length ? [{ type: 'table', title: T('Party table'), say: Store.saves ? T('{0} at home.', plural(parties.length, 'party')) : T('{0} hosted or played by passing this device.', plural(parties.length, 'party')), heads: ['Player', 'Wins', 'Played', 'Average', 'Best'].map(x => T(x)), rows: list.map(x => ({ you: key(x.name) === key(p.name), name: x.name, crown: Core.winsInARow(parties, x.name), cells: [x.wins, x.played, Math.round(x.points / x.played), x.best].map(amount) })) }] : []),
      ...(last.length ? [{ type: 'past', title: T('Look at a round again'), list: last.map(r => { const best = [...r.w].map(w => w[0]).sort(byValue)[0]; return { num: has(r) ? 'see:' + r.id : '', day: dateOf(r.t), kind: T(kinds[r.kind] || 'Solo'), word: best ? show1(best, langOf(r)) : '', score: String(r.score) }; }), more: !TV && !st.more && all.length > 8 ? choice('more:1', T('Show more')) : null }] : [])];
  }

  /* ---------- One round again ---------- */
  function see(id, w) {
    const p = person(), r = roundsOf(p).find(x => x.id === id); if (!r || !has(r)) return;
    if (!ready(langOf(r))) return;
    Core.use(langOf(r)); if (!open) back = app.querySelector('.hall.stats .scroller')?.scrollTop || 0; open = id;
    app.innerHTML = `<div class="stack again"><div class="bar topline"><button class="btn line quiet" data-num="back">${T('Back')}</button><div class="grow"><h2>${plural(r.score, 'point')}</h2><p>${dateOf(r.t)}, ${T(kinds[r.kind] || 'Solo')}, ${plural(r.w.length, 'word')}</p></div></div><div class="two top">${boardAndWords(r.letters, r.size, r.w.map(x => x[0]), null, false, false, r)}</div></div>`;
    opened(); scrollTo(0, 0); if (w) [...app.querySelectorAll('[data-word]')].find(b => b.dataset.word === w)?.click();
  }

  const person = () => TV ? someone(st.who) || people.find(p => p.mine) || people[0] || own() : own();
  const tabs = () => TV ? [['me', 'Progress'], ['cups', 'Trophies'], ['words', 'Words'], ['games', 'Parties']] : [['me', 'Me'], ['words', 'My words'], ['games', 'My parties']];
  // All there is to show, as ledger.js draws it.
  function ledgerOf() {
    const p = person(), all = roundsOf(p), parties = tables();
    for (const l of new Set(all.map(langOf))) ready(l); // for the accents
    const none = [{ type: 'none', pic: face(p), title: T(TV ? 'No rounds yet' : 'Your numbers start with your first round'), text: T('You’ll see your progress, your trophies, all the words you have found and who wins your parties.'), go: { at: 'go', text: T('Play a round') }, find: Store.saves && !TV ? { at: 'find0', text: T('Find my results') } : null }];
    const cards = st.tab === 'games' && (all.length || parties.length) ? gamesPage(all, p) : !all.length ? none : st.tab === 'words' ? wordsPage(all) : st.tab === 'cups' ? [wall(trophies(all, p))] : [...progress(all, p), ...(TV ? [] : [wall(trophies(all, p)), ...tips(advice(all))])];
    let n = 0; for (const c of cards) for (const w of [...(c.parts || []).flatMap(x => x.words), ...(c.type === 'abc' && c.words || [])]) w.at = 'word' + n++;
    return { kind: 'stats', tv: TV, tab: st.tab, title: TV && people.length ? p.name : T('Statistics'), faces: TV && people.length ? people.slice(0, 8).map(x => face(x, x.key === p.key ? 'love' : 'idle', { num: 'who:' + x.key, on: x.key === p.key })) : [], tabs: tabs().map(([k, t]) => choice('tab:' + k, T(t), st.tab === k)), cards, foot: TV ? null : saved() };
  }
  // The page under the drawing: the real buttons, and what a screen reader tells.
  const press = (o, text = o.text || o.name, at = o.num) => o.num ? `<button data-num="${safe(o.num)}" data-at="${safe(at)}" ${o.on === undefined ? '' : `aria-pressed="${o.on}"`}>${safe(text)}</button>` : `<p>${safe(text)}</p>`, p1 = t => t ? `<p>${safe(t)}</p>` : '', chip1 = w => `<button data-mean="${safe(w.mean)}" data-at="${w.at}">${safe([w.w, w.times].filter(Boolean).join(' '))}</button>`;
  const WRITE = {
    me: c => p1(`${c.main} ${c.a}`) + p1(c.b) + c.figures.map(f => p1(f.join(' '))).join(''), pace: c => c.kinds.map(o => press(o)).join('') + p1(c.none) + (c.bars ? p1(c.bars.map(b => b.n).join(', ')) : '') + (c.curve ? p1(c.curve.said) + c.curve.tips.map((t, i) => `<i data-tip="${safe(t)}" data-at="tip${i}"></i>`).join('') : ''),
    cups: c => c.list.map(o => press(o, `${o.title}: ${o.big || c.win}${o.big ? ', ' + o.small : TV ? ', ' + o.goal : ''}`, 'cup' + o.i)).join(''), tips: c => c.list.map(o => p1(`${o.a} ${o.b}`)).join(''), sum: c => p1(`${c.n} ${c.text}`) + c.langs.map(o => press(o)).join('') + c.bars.map(b => p1(`${b[0]}: ${b[1]}`)).join(''),
    words: c => c.parts.map(x => `<h2>${safe(x.title)}</h2>${p1(x.say)}${x.words.length ? x.words.map(chip1).join('') : p1(x.none)}`).join(''), abc: c => c.letters.map(o => press(o)).join('') + (c.words ? c.words.map(chip1).join('') : p1(c.say)),
    duel: c => c.faces.map(o => press(o)).join('') + p1(c.say) + (c.versus ? p1(`${c.versus.a.name} ${c.versus.against} ${c.versus.b.name}`) + c.versus.rows.map(r => p1(`${r[1]}: ${r[0]}, ${r[2]}`)).join('') + p1(c.versus.say) + c.versus.finds.map(f => p1(`${f.text}: ${f.words}`)).join('') : ''),
    table: c => p1(c.say) + c.rows.map(r => p1([r.name, ...r.cells.map((v, i) => `${c.heads[i + 1]} ${v}`)].join(', '))).join(''), past: c => c.list.map(o => press(o, [o.day, o.kind, o.word, o.score].filter(Boolean).join(', '))).join('') + (c.more ? press(c.more) : ''),
    none: c => p1(c.text) + `<button data-act="solo-go" data-at="go">${c.go.text}</button>` + (c.find ? `<button data-act="find" data-at="find0">${c.find.text}</button>` : ''),
  };
  const written = m => `<div class="topline"><h1>${safe(m.title)}</h1><div class="faces">${m.faces.map(f => press(f)).join('')}</div></div><div class="bar pages">${m.tabs.map(o => press(o)).join('')}</div><div class="charts">${m.cards.map(c => (c.title && c.type !== 'words' ? `<h2>${safe(c.title)}</h2>` : '') + WRITE[c.type](c)).join('')}</div>${m.foot ? `${p1(m.foot.text)}<button data-act="find" data-at="find">${m.foot.link}</button>` : ''}`;
  function paint(top) {
    open = null; const m = ledgerOf(), at = app.querySelector('.hall.stats .scroller'), as = JSON.stringify([m, lang]); if (app.querySelector('.hall.stats') && paint.as === as && top === undefined) return; paint.as = as; const y = top ?? (at ? at.scrollTop : 0), high = at ? at.firstElementChild.style.height : '', size = at?.style.cssText || '';
    hallPage(() => { app.innerHTML = `<div class="hall porch stats drawnlong ${TV ? 'tvp tvs ' : ''}at-${st.tab}">${TV ? written(m) : `<div class="scroller" style="${size}"><div style="height:${high}">${written(m)}</div></div>`}</div>`; const box = app.querySelector('.scroller'); if (box) box.scrollTop = y; if (TV && hall?.m.kind === 'stats') Ledger.ready(app.firstElementChild, m); }, ledgerOf, () => { const box = app.querySelector('.hall.stats .scroller'); if (box && Math.abs(box.scrollTop - y) > 2) box.scrollTop = y; });
  }
  let turn = 0;
  // Draws what is known at once, then again once the home server has answered.
  async function show(fresh) {
    if (fresh) { st.tab = TV ? 'me' : st.tab; st.vs = st.letter = st.more = ''; looked = 0; kept.clear(); open = null; }
    if (open) return;
    const now = ++turn, first = TV && Store.saves && !people.length;
    if (first) app.innerHTML = `<div class="stack center stats"><p>${T('Gathering everyone’s results…')}</p></div>`; else paint();
    if (!Store.saves) return;
    try {
      const had = people.length, p0 = kept.size; await findPeople(); if (now !== turn || !here() || open) return;
      const p = person(), q = st.tab === 'games' && people.find(x => x.key === st.vs);
      if (TV && !kept.has(p.key)) await fetchFor(p); if (q) await fetchFor(q);
      if (now !== turn || !here() || open) return;
      if (first || had !== people.length || p0 !== kept.size) paint();
    } catch { if (now === turn && here() && !open && first) paint(); }
  }
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-num]'); if (!b) return; const [k, ...rest] = b.dataset.num.split(':'), v = rest.join(':');
    if (k === 'back') return paint(back);
    if (k === 'see') { const [, id, w] = b.dataset.num.match(/^see:([\w-]+)(?::(.+))?$/); return see(id, w); }
    if (k === 'tab') { st.tab = v; const box = app.querySelector('.hall.stats .scroller'); if (box) box.scrollTop = 0; return show(); }
    if (k === 'who') { st.who = v; st.vs = st.vs === v ? '' : st.vs; return show(); }
    st[k] = k === 'vs' && st.vs === v || k === 'letter' && st.letter === v ? '' : v; show();
  });
  return { show, back: () => { if (!open) return false; paint(back); return true; } };
};
