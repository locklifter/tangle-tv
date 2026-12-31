// Everyone together: the whole table winds one ball of wool. A word counts once, whoever finds it, and each level asks for
// more. A missed level costs one of three balls of wool. Points show here while playing, because nobody plays against anybody.
const Coop = (() => {
  const LIVES = 3;
  // From level 3, every other level is a special round.
  const kind = (level, extra, size) => { const k = extra && level > 2 ? ['gold', '', 'flash', '', 'fight', '', 'big', ''][(level - 3) % 8] : ''; return k === 'big' && size === 5 ? 'gold' : k; };
  // What this table should be able to find in the time, times how hard the level is, never more than most of the board.
  function goal({ letters, size, secs, level, special, gold }, players) {
    const r = { letters, size, special, gold }, have = Core.commonOn(letters, size).reduce((s, w) => s + Core.points(w) * (Core.boosted(r, w) ? 2 : 1), 0);
    const pace = 17 * (secs / 90) ** .8 * Math.max(1, players) ** .6 * Math.min(1.35, Math.max(.7, Math.sqrt(have / 190))) * (special === 'flash' ? 1.5 : 1);
    return Math.max(6, Math.round(Math.min(have * .7, pace * (.5 + .15 * level))));
  }
  // What a word is worth here, with a golden word's plain points once more. memo keeps what a word is worth on this board.
  const worth = (w, r, memo, gold = []) => { memo[w] ??= /^[a-z]{3,25}$/.test(w) && Core.has(w) && Core.pathFor(r.letters, r.size, w) ? Core.points(w) * (Core.boosted(r, w) ? 2 : 1) : 0; return memo[w] + (memo[w] && gold.includes(w) ? Core.points(w) : 0); };
  // The points of everyone's words, each counted once.
  const count = (lists, r, memo, gold = []) => [...new Set(lists.flat())].reduce((s, w) => s + worth(w, r, memo, gold), 0);
  // Each word goes to whoever found it first, so the shares add up to the points of the table. first (word → player) keeps the order of the finds.
  function split(seats, words, first, value) {
    const has = Object.fromEntries(seats.map(p => [p, new Set(words[p] || [])])), out = Object.fromEntries(seats.map(p => [p, [0, 0]]));
    for (const p of seats) for (const w of has[p]) if (!has[first.get(w)]?.has(w)) first.set(w, p);
    for (const [w, p] of first) { const v = has[p]?.has(w) && value(w) || 0; if (v) { out[p][0] += v; out[p][1]++; } }
    return seats.map(p => out[p]);
  }
  // One kind fact for each player, never the same twice: [what, word].
  function facts(seats, first, value, goal, gold) {
    const all = [...first].filter(([w]) => value(w)), mine = p => all.filter(x => x[1] === p).map(x => x[0]).sort((a, b) => b.length - a.length), firstOf = f => all.find(x => f(x[0]));
    let sum = 0; const long = Math.max(0, ...all.map(x => x[0].length)), counts = seats.map(p => mine(p).length), most = Math.max(...counts);
    const held = [['goal', firstOf(w => (sum += value(w)) >= goal)], ['long', firstOf(w => w.length === long)], ['first', all[0]], ['gold', firstOf(gold)], ['last', all.at(-1)]], nice = ['find', 'sewn', 'eye'];
    return seats.map((p, i) => { const f = held.find(x => x[1]?.[1] === p); return f ? [f[0], f[1][0]] : !counts[i] ? ['paw', ''] : counts[i] === most && counts.filter(n => n === most).length === 1 ? ['most', ''] : [nice.shift() || 'paw', mine(p)[0]]; });
  }
  const balls = n => `<span class="lives" role="img" aria-label="${T('{0} of 3 balls of wool left', n)}">${[0, 1, 2].map(i => `<svg class="${i < n ? '' : 'gone'}" viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg>`).join('')}</span>`;
  const tally = (have, goal) => `<div class="cotally"><b>${have}</b> / ${goal}</div>`;
  // The scarf that the table knits: a piece for each player, as long as their share, up to the goal. parts: [{ c: colour, p: points, head }]
  function scarf(parts, goal, way) {
    const on = parts.filter(x => x.p > 0), have = on.reduce((s, x) => s + x.p, 0);
    return `<div class="shawl ${way} ${have < goal ? 'open' : ''}" style="--p:${(100 * Math.min(1, have / Math.max(1, goal))).toFixed(1)}%;--f1:${on[0]?.c || '#0000'};--f2:${on.at(-1)?.c || '#0000'}" aria-hidden="true"><div class="knit">${on.map(x => `<div class="seg1" style="--c:${x.c};flex-grow:${x.p}"><span>${x.head}</span></div>`).join('')}</div></div>`;
  }
  const past = () => Store.all().filter(r => r.kind === 'coop' && Number.isFinite(r.level));
  const best = (but = '') => past().filter(r => r.id !== but).sort((a, b) => b.level - a.level || a.t - b.t)[0];
  return { LIVES, kind, goal, worth, count, split, facts, balls, tally, scarf, past, best };
})();
