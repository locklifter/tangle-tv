// The journey: four worlds of eight boards, each with a goal of its own. The last board of a world wins that place as the
// background of the game. Everyone gets the same boards. Goals are set from what a board holds, so all can be reached.
const Quest = (() => {
  const worlds = [['forest', 'The forest'], ['beach', 'The beach'], ['chalet', 'The chalet'], ['space', 'Space']].map(([id, name]) => ({ id, name }));
  const PLAN = [
    ['points', 'words', 'long5', 'cover', 'gold', 'words', 'start', 'points+'],
    ['words', 'long5', 'gold', 'points', 'start', 'cover', 'long6', 'words+'],
    ['points', 'cover', 'start', 'long5', 'gold+', 'words', 'long6', 'points+'],
    ['long5', 'gold', 'cover', 'words', 'start', 'long6', 'cover+', 'points+'],
  ];
  const memo = {};
  function level(id) {
    const key = Core.lang() + id; if (memo[key]) return memo[key];
    const [w, i] = id.split('-').map(Number), d = (w * 8 + i) / 31, raw = PLAN[w][i], big = raw.endsWith('+'), type = raw.replace('+', ''), size = big ? 5 : 4;
    const secs = Math.round((type === 'cover' ? 170 - 60 * d + (big ? 40 : 0) : 150 - 40 * d + (big ? 30 : 0)) / 10) * 10, len = type.startsWith('long') ? +type[4] : 0;
    let best = null;
    for (let k = 0; k < 600; k++) {
      const letters = Core.board(size, Core.random(`journey-${key}-${k}`)), list = Core.commonOn(letters, size); if (list.length < (big ? 110 : 60)) continue;
      const l = { id, type: len ? 'long' : type, size, secs, letters, len, gold: -1, letter: '' };
      if (l.type === 'cover') { const seen = new Set(list.flatMap(x => Core.pathFor(letters, size, x) || [])); if (seen.size < size * size) continue; l.goals = [size * size]; }
      else {
        let have, share;
        if (l.type === 'points') { have = list.reduce((s, x) => s + Core.points(x), 0); share = .1 + .16 * d; }
        if (l.type === 'words') { have = list.length; share = .13 + .17 * d; }
        if (l.type === 'long') { have = list.filter(x => x.length >= len).length; share = .16 + .2 * d; if (have < 12) { continue; } }
        if (l.type === 'gold') { const n = letters.map((_, c) => list.filter(x => Core.boosted({ special: 'gold', gold: c, letters, size }, x)).length); l.gold = n.indexOf(Math.max(...n)); have = n[l.gold]; share = .16 + .16 * d; if (have < 22) continue; }
        if (l.type === 'start') { const by = {}; list.forEach(x => { by[x[0]] = (by[x[0]] || 0) + 1; }); [l.letter, have] = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; share = .28 + .1 * d; if (have < 14) continue; }
        const most = { points: 18 + 32 * d, words: 8 + 13 * d, long: len === 5 ? 3 + 5 * d : 2 + 2 * d, gold: 5 + 7 * d, start: 3 + 3 * d }[l.type] * (big ? 1.25 : 1); // what a person can find in the time
        const n = Math.max(l.type === 'points' ? 12 : 2, Math.round(Math.min(most, have * share))); l.goals = [n, Math.ceil(n * 1.45), Math.ceil(n * 1.95)];
      }
      best = l; break;
    }
    return memo[key] = best;
  }
  // How far the words of a round ([word, second, cells]) have come.
  function progress(l, words, gold = l.gold, letters = l.letters) {
    if (l.type === 'points') return words.reduce((s, [w]) => s + Core.points(w), 0);
    if (l.type === 'words') return words.length;
    if (l.type === 'long') return words.filter(([w]) => w.length >= l.len).length;
    if (l.type === 'gold') return words.filter(([w, , cells]) => cells ? cells.includes(gold) : Core.boosted({ special: 'gold', gold, letters, size: l.size }, w)).length;
    if (l.type === 'start') return words.filter(([w]) => w[0] === l.letter).length;
    return new Set(words.flatMap(x => x[2] || [])).size;
  }
  // left: the share of the time that was not needed, which is what counts where every letter must be used.
  function stars(l, n, left = 0) { return l.type === 'cover' ? n < l.goals[0] ? 0 : left >= .5 ? 3 : left >= .25 ? 2 : 1 : l.goals.filter(g => n >= g).length; }
  const goal = (l, n = l.goals[0]) => l.type === 'points' ? T('Score {0} points', n) : l.type === 'words' ? T('Find {0} words', n) : l.type === 'long' ? T('Find {0} words of {1} letters or more', n, l.len) : l.type === 'gold' ? T('Find {0} words through the golden letter', n) : l.type === 'start' ? T('Find {0} words that start with {1}', n, l.letter.toUpperCase()) : T('Use every letter on the board');
  const known = () => { const out = { ...Local.get('journey', {}) }; for (const r of Store.all()) if (r.quest && r.stars > (out[r.quest] || 0)) out[r.quest] = r.stars; return out; };
  function keep(id, n) { const k = known(); if (n > (k[id] || 0)) k[id] = n; Local.set('journey', k); }
  const ids = w => Array.from({ length: 8 }, (_, i) => `${w}-${i}`);
  const open = (id, got = known()) => { const [w, i] = id.split('-').map(Number); return i ? !!got[`${w}-${i - 1}`] : !w || !!got[`${w - 1}-7`]; };
  const won = (got = known()) => worlds.filter((_, w) => got[`${w}-7`]).map(w => w.id);
  const next = id => { const [w, i] = id.split('-').map(Number); return i < 7 ? `${w}-${i + 1}` : w < worlds.length - 1 ? `${w + 1}-0` : ''; };
  const total = (got = known()) => Object.entries(got).filter(([k]) => /^[0-3]-[0-7]$/.test(k)).reduce((s, [, n]) => s + n, 0);
  return { worlds, level, progress, stars, goal, known, keep, ids, open, won, next, total };
})();
