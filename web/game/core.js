// Game rules with no page code: word lists, boards, solving, scoring, statistics.
const Core = (() => {
  // One pair of lists for each language: every word, and the everyday ones. Boards, typing and scores use letters
  // without accents, so French has a second list, `nice`, with each word as it is written, in the same order.
  const lists = {};
  let words = [], common = [], at = '';
  const plain = s => s.replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function load(lang, all, easy) {
    all = all.trim(); const split = s => s.trim().split(/\r?\n/);
    lists[lang] = { words: split(lang === 'fr' ? plain(all) : all), nice: lang === 'fr' ? split(all) : null, common: split(easy) };
    if (!at) use(lang);
  }
  // Words that count when somebody plays them, but that the game itself does not bring up: insults, slurs and the coarse.
  const unsaid = new Set(('negre negres batard batards couillon connerie conneries merdier niquer nique pornographie saloperie saloperies sucer travesti gueuler gueules suicidaire suicidee ' +
    'booby cocking cripple crippled crappy erection gypsies gypsy jap japs molested puss queer slag sperm squawks suicidal suicide suicides nazi nazis').split(' '));
  const ready = lang => !!lists[lang];
  function use(lang) { at = lang; ({ words, common } = lists[lang]); }
  function everyday(w) { let lo = 0, hi = common.length; while (lo < hi) { const m = (lo + hi) >> 1; if (common[m] < w) lo = m + 1; else hi = m; } return common[lo] === w; }
  function show(w, lang = at) {
    const l = lists[lang]; if (!l?.nice) return w;
    let lo = 0, hi = l.words.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (l.words[m] < w) lo = m + 1; else hi = m; }
    return l.words[lo] === w ? l.nice[lo] : w;
  }
  // Three letters score 1 and every further letter adds 1.
  const points = w => Math.max(0, w.length - 2);
  // What a word is worth once everyone's words are known. `shared` holds the words found by two or more players, and is
  // null for one player. A word only one player found counts double. With `strike` on, shared words score nothing.
  // `more` counts the other bonuses: a golden letter, a flash round, a golden word. Bonuses add up, they never multiply
  // each other: double for being the only one, and double for the golden letter, make triple.
  const worth = (w, shared, strike, more = 0) => strike && shared?.has(w) ? 0 : points(w) * (1 + (shared && !shared.has(w) ? 1 : 0) + more);

  // First index in list[lo, hi) whose character at position d is >= c.
  // Every word in the range shares its first d letters.
  function lower(list, lo, hi, d, c) {
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      const k = list[m].length > d ? list[m].charCodeAt(d) : -1;
      if (k < c) lo = m + 1; else hi = m;
    }
    return lo;
  }
  function narrow(list, range, prefixLength, text) {
    let [lo, hi] = range;
    for (let i = 0; i < text.length && lo < hi; i++) {
      const c = text.charCodeAt(i);
      lo = lower(list, lo, hi, prefixLength + i, c);
      hi = lower(list, lo, hi, prefixLength + i, c + 1);
    }
    return [lo, hi];
  }
  function has(w) {
    const [lo, hi] = narrow(words, [0, words.length], 0, w);
    return lo < hi && words[lo] === w;
  }

  const near = {};
  function neighbours(size) {
    if (near[size]) return near[size];
    return near[size] = Array.from({ length: size * size }, (_, i) => {
      const r = Math.floor(i / size), c = i % size, out = [];
      for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++)
        if (y >= 0 && x >= 0 && y < size && x < size && (y !== r || x !== c)) out.push(y * size + x);
      return out;
    });
  }

  function solve(letters, size, list = words) {
    const found = new Set(), adj = neighbours(size), used = new Uint8Array(letters.length);
    const walk = (i, range, len) => {
      const next = narrow(list, range, len, letters[i]);
      if (next[0] >= next[1]) return;
      len += letters[i].length;
      const w = list[next[0]];
      if (w.length === len && len >= 3) found.add(w);
      used[i] = 1;
      for (const j of adj[i]) if (!used[j]) walk(j, next, len);
      used[i] = 0;
    };
    letters.forEach((_, i) => walk(i, [0, list.length], 0));
    return [...found];
  }

  // through: a cell the way must pass, when it can.
  function pathFor(letters, size, word, through = -1) {
    const adj = neighbours(size);
    const go = (i, at, path) => {
      if (path.includes(i) || !word.startsWith(letters[i], at)) return null;
      const p = [...path, i], end = at + letters[i].length;
      if (end === word.length) return through < 0 || p.includes(through) ? p : null;
      for (const j of adj[i]) { const r = go(j, end, p); if (r) return r; }
      return null;
    };
    for (let i = 0; i < letters.length; i++) { const r = go(i, 0, []); if (r) return r; }
    return null;
  }

  // Seeded random numbers, so that everyone gets the same daily board.
  function random(seed) {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => {
      h |= 0; h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // How often each letter turns up on a board.
  const mixes = {
    en: { vowels: { a: 8, e: 11, i: 7, o: 7, u: 3 },
      consonants: { b: 2, c: 3.5, d: 4, f: 2, g: 2.7, h: 3, j: .4, k: 1.4, l: 5, m: 3, n: 6, p: 3, qu: .6, r: 6.5, s: 6, t: 7, v: 1.2, w: 1.7, x: .4, y: 2, z: .5 } },
    fr: { vowels: { a: 8, e: 13, i: 7.5, o: 5.5, u: 5 },
      consonants: { b: 1.6, c: 3.5, d: 3.4, f: 1.4, g: 1.6, h: 1.3, j: .5, k: .05, l: 5.5, m: 3.2, n: 6.5, p: 3.2, qu: .8, r: 7.5, s: 7, t: 7, v: 1.7, w: .05, x: .5, y: .3, z: .6 } },
  };
  function pick(weights, rnd) {
    const all = Object.entries(weights);
    let n = rnd() * all.reduce((s, e) => s + e[1], 0);
    for (const [k, v] of all) if ((n -= v) < 0) return k;
    return all[0][0];
  }
  function board(size, rnd = Math.random) {
    const cells = size * size, target = size === 4 ? 40 : 100;
    const { vowels, consonants } = mixes[at] || mixes.en;
    let best = null, bestCount = -1;
    for (let tries = 0; tries < 60; tries++) {
      const v = Math.round(cells * (.34 + rnd() * .1));
      const b = Array.from({ length: cells }, (_, i) => pick(i < v ? vowels : consonants, rnd));
      const most = Math.max(...b.map(x => b.filter(y => y === x).length));
      if (most > (size === 4 ? 3 : 4)) continue;
      for (let i = cells - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      const n = solve(b, size, common).length;
      if (n > bestCount) { best = b; bestCount = n; }
      if (n >= target) break;
    }
    return best;
  }
  function rotate(letters, size) {
    return letters.map((_, i) => letters[(size - 1 - i % size) * size + Math.floor(i / size)]);
  }

  // Can the word be traced through this one letter? (The golden letter of a special round.)
  function uses(letters, size, word, cell) {
    const adj = neighbours(size);
    const go = (i, at, used) => {
      if (used.includes(i) || !word.startsWith(letters[i], at)) return false;
      const u = [...used, i], end = at + letters[i].length;
      if (end === word.length) return u.includes(cell);
      return adj[i].some(j => go(j, end, u));
    };
    return letters.some((_, i) => go(i, 0, []));
  }
  // Special rounds. gold: words through the golden letter count double. flash: half the time, every word counts double.
  // big: a 5 by 5 board. fight: words earn powers (fight.js), when there is somebody to use them on. The first round is always an ordinary one, the last is always special, and no kind comes twice running.
  function special(round, rounds, before, size, rnd = Math.random, rivals = false) {
    if (rounds < 2 || round < 2 || (round < rounds && (before.at(-1) || rnd() < .4))) return '';
    const kinds = ['gold', 'flash', 'big', ...(rivals ? ['fight'] : [])].filter(k => k !== before.filter(Boolean).at(-1) && !(k === 'big' && size === 5));
    return kinds[Math.floor(rnd() * kinds.length)];
  }
  const boosted = (g, w) => g.special === 'flash' || (g.special === 'gold' && uses(g.letters, g.size, w, g.gold));

  // Score everyone's lists. In a team game each list is a team's. boost(word) tells whether a word counts double in this round.
  function tally(lists, letters, size, strike, boost = () => false) {
    const valid = lists.map(l => [...new Set(l)].filter(w => /^[a-z]{3,25}$/.test(w) && has(w) && pathFor(letters, size, w)));
    const count = {};
    valid.flat().forEach(w => { count[w] = (count[w] || 0) + 1; });
    const shared = Object.keys(count).filter(w => count[w] > 1);
    const known = lists.length > 1 ? new Set(shared) : null;
    const value = {}; Object.keys(count).forEach(w => { value[w] = worth(w, known, strike, boost(w) ? 1 : 0); });
    return { shared, value, players: valid.map(l => ({ words: l, score: l.reduce((s, w) => s + value[w], 0) })) };
  }
  // Places with ties: equal scores share a place.
  const place = (scores, mine) => 1 + scores.filter(s => s > mine).length;

  const pad = n => String(n).padStart(2, '0');
  const dayOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function dayBefore(day) { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d - 1)); }
  function streak(days, today) {
    const set = new Set(days);
    let d = set.has(today) ? today : dayBefore(today), n = 0;
    while (set.has(d)) { n++; d = dayBefore(d); }
    return n;
  }

  // A round record: { kind, t, size, secs, used, score, w: [[word, second, 0 normal, 1 worth nothing or 2 double]], rules: 2, cells, common: [found, total] }
  function summary(rounds) {
    const all = rounds.flatMap(r => r.w), count = {};
    all.forEach(([w]) => { count[w] = (count[w] || 0) + 1; });
    const thirds = [0, 0, 0];
    rounds.forEach(r => r.w.forEach(([, s]) => { thirds[Math.min(2, Math.max(0, Math.floor(s / r.secs * 3)))]++; }));
    const lengths = {};
    all.forEach(([w]) => { const k = Math.min(8, w.length); lengths[k] = (lengths[k] || 0) + 1; });
    const sum = f => rounds.reduce((s, r) => s + f(r), 0);
    const seen = sum(r => r.common[1]);
    return {
      rounds: rounds.length, words: all.length, lengths, thirds,
      best: rounds.reduce((b, r) => !b || r.score > b.score ? r : b, null),
      average: rounds.length ? sum(r => r.score) / rounds.length : 0,
      perMinute: rounds.length ? sum(r => r.score) / (sum(r => r.used) / 60) : 0,
      longest: all.reduce((b, [w]) => w.length > b.length ? w : b, ''),
      foundShare: seen ? sum(r => r.common[0]) / seen : 0,
      favourites: Object.entries(count).filter(e => e[1] > 1).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 8),
    };
  }
  function heat(rounds, size) {
    const out = Array(size * size).fill(0);
    rounds.filter(r => r.size === size && r.cells?.length === out.length).forEach(r => r.cells.forEach((n, i) => { out[i] += n; }));
    return out;
  }
  // How many finished parties in a row someone has won, counting only the parties they played in.
  // A player is known by their phone's id, or by nickname where there is none.
  function winsInARow(tables, name, pid) {
    const k = name.trim().toLowerCase();
    let n = 0;
    for (const t of [...tables].reverse()) {
      const p = pid && t.players.find(p => p.pid === pid) || t.players.find(p => p.name.trim().toLowerCase() === k);
      if (!p) continue;
      if (p.place !== 1 || !p.total) break;
      n++;
    }
    return n;
  }
  // The words of a party for the big reveal: [word, who found it, worth, round, language]. Small words come first, so the
  // lead can change until the end.
  // In a party the shared words come first, and those that only one player found are kept for the end.
  const revealOrder = log => [...log].sort((a, b) => (a[1].length < 2) - (b[1].length < 2) || a[2] - b[2] || b[1].length - a[1].length || a[3] - b[3] || (a[0] < b[0] ? -1 : 1));
  // Seconds each word gets: time to read the first ones, a steady middle that goes faster when the list is long, and a
  // little suspense for the last three.
  function revealPace(n, most = 55) {
    const end = [1.2, 1.4, 1.6].slice(Math.max(0, 3 - n)), rest = n - end.length, start = Math.min(8, rest), mid = Math.min(.8, Math.max(.7, (most - 4.2 - start * .8) / Math.max(1, rest - start))); // never under .7 s: everybody must have time to read
    return [...Array.from({ length: rest }, (_, i) => i < 4 ? .9 : i < 8 ? .9 + (mid - .9) * (i - 3) / 5 : mid), ...end];
  }
  // The scores that earn one, two and three stars for one player. They follow what the board holds and the time given.
  function goals(letters, size, secs) {
    const worthAll = solve(letters, size, common).reduce((s, w) => s + points(w), 0), base = Math.min(170, worthAll) * Math.min(1.4, Math.max(.3, secs / 180));
    const a = Math.max(3, Math.round(base * .1)), b = Math.max(a + 3, Math.round(base * .22));
    return [a, b, Math.max(b + 4, Math.round(base * .38))];
  }
  // Party standings by nickname, from finished parties.
  function standings(tables) {
    const by = {};
    tables.forEach(t => t.players.forEach(p => {
      const k = p.name.trim().toLowerCase();
      const e = by[k] ||= { name: p.name, played: 0, wins: 0, points: 0, best: 0 };
      e.name = p.name; e.played++; e.points += p.total; e.best = Math.max(e.best, p.total);
      if (p.place === 1) e.wins++;
    }));
    return Object.values(by).sort((a, b) => b.wins - a.wins || b.points / b.played - a.points / a.played);
  }

  return { load, use, lang: () => at, ready, everyday, show, plain, points, worth, has, neighbours, solve, pathFor, random, board, rotate, tally, uses, special, boosted, place, dayOf, streak, winsInARow, revealOrder, revealPace, goals, summary, heat, standings,
    commonOn: (letters, size) => solve(letters, size, common), suggest: (letters, size) => solve(letters, size, common).filter(w => !unsaid.has(w)) };
})();
if (typeof module !== 'undefined') module.exports = Core;
