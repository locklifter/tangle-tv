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
  // The points of everyone's words, each counted once, with a golden word's plain points once more. memo keeps what a word is worth on this board.
  function count(lists, r, memo, gold = []) {
    let sum = 0; for (const w of new Set(lists.flat())) { memo[w] ??= /^[a-z]{3,25}$/.test(w) && Core.has(w) && Core.pathFor(r.letters, r.size, w) ? Core.points(w) * (Core.boosted(r, w) ? 2 : 1) : 0; sum += memo[w] + (memo[w] && gold.includes(w) ? Core.points(w) : 0); }
    return sum;
  }
  const balls = n => `<span class="lives" role="img" aria-label="${T('{0} of 3 balls of wool left', n)}">${[0, 1, 2].map(i => `<svg class="${i < n ? '' : 'gone'}" viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg>`).join('')}</span>`;
  const bar = (have, goal) => `<div class="cobar ${have >= goal ? 'done' : ''}" style="--p:${Math.min(1, have / Math.max(1, goal)).toFixed(3)}"><i></i><b>${have} / ${goal}</b></div>`;
  const past = () => Store.all().filter(r => r.kind === 'coop' && Number.isFinite(r.level));
  const best = (but = '') => past().filter(r => r.id !== but).sort((a, b) => b.level - a.level || a.t - b.t)[0];
  return { LIVES, kind, goal, count, balls, bar, past, best };
})();
