// What a companion can wear, and what a player must do to earn each thing. It is worked out from the player's own results,
// so whoever finds their results on a new phone finds their accessories too.
const Wear = (() => {
  // slot: 0 on the head, 1 on the eyes, 2 around the neck. n: which one in its slot. need: how many of what is measured.
  // tier: 0 to begin with, 1 rare, 2 legendary.
  const items = [
    { slot: 0, n: 1, name: 'Woolly hat', of: 'rounds', need: 10, how: 'Finish 10 rounds', tier: 0 },
    { slot: 0, n: 2, name: 'Party hat', of: 'parties', need: 3, how: 'Finish 3 parties with others', tier: 0 },
    { slot: 0, n: 3, name: 'Crown of flowers', of: 'words', need: 300, how: 'Find 300 words', tier: 0 },
    { slot: 0, n: 4, name: 'Propeller cap', of: 'daily', need: 7, how: 'Play 7 daily puzzles', tier: 1 },
    { slot: 0, n: 7, name: 'Chef’s hat', of: 'most', need: 25, how: 'Find 25 words in one round', tier: 1 },
    { slot: 0, n: 8, name: 'Cowboy hat', of: 'rounds', need: 75, how: 'Finish 75 rounds', tier: 1 },
    { slot: 0, n: 5, name: 'Wizard hat', of: 'longest', need: 9, how: 'Find a word of 9 letters', tier: 1 },
    { slot: 0, n: 9, name: 'Pirate hat', of: 'wins', need: 10, how: 'Win 10 parties', tier: 1 },
    { slot: 0, n: 6, name: 'Top hat', of: 'wins', need: 20, how: 'Win 20 parties', tier: 2 },
    { slot: 0, n: 10, name: 'Viking helmet', of: 'long', need: 100, how: 'Find 100 words of 7 letters or more', tier: 2 },
    { slot: 0, n: 11, name: 'Unicorn horn', of: 'dailies', need: 14, how: 'Play the daily puzzle 14 days in a row', tier: 2 },
    { slot: 0, n: 12, name: 'Space helmet', of: 'words', need: 5000, how: 'Find 5,000 words', tier: 2 },
    { slot: 1, n: 1, name: 'Round glasses', of: 'daily', need: 3, how: 'Play 3 daily puzzles', tier: 0 },
    { slot: 1, n: 2, name: 'Heart glasses', of: 'parties', need: 10, how: 'Finish 10 parties with others', tier: 0 },
    { slot: 1, n: 4, name: 'Monocle', of: 'words', need: 1000, how: 'Find 1,000 words', tier: 1 },
    { slot: 1, n: 5, name: '3D glasses', of: 'parties', need: 30, how: 'Finish 30 parties with others', tier: 1 },
    { slot: 1, n: 3, name: 'Star glasses', of: 'most', need: 35, how: 'Find 35 words in one round', tier: 1 },
    { slot: 1, n: 6, name: 'Diving mask', of: 'longest', need: 10, how: 'Find a word of 10 letters', tier: 2 },
    { slot: 1, n: 7, name: 'Hero mask', of: 'best', need: 100, how: 'Score 100 points in one round', tier: 2 },
    { slot: 1, n: 8, name: 'Pixel glasses', of: 'streak', need: 5, how: 'Win 5 parties in a row', tier: 2 },
    { slot: 2, n: 1, name: 'Bow tie', of: 'wins', need: 3, how: 'Win 3 parties', tier: 0 },
    { slot: 2, n: 2, name: 'Bell', of: 'rounds', need: 25, how: 'Finish 25 rounds', tier: 0 },
    { slot: 2, n: 3, name: 'Rainbow scarf', of: 'days', need: 10, how: 'Play on 10 different days', tier: 1 },
    { slot: 2, n: 6, name: 'Pearl necklace', of: 'best', need: 60, how: 'Score 60 points in one round', tier: 1 },
    { slot: 2, n: 4, name: 'Medal', of: 'streak', need: 3, how: 'Win 3 parties in a row', tier: 1 },
    { slot: 2, n: 5, name: 'Flower necklace', of: 'rounds', need: 150, how: 'Finish 150 rounds', tier: 1 },
    { slot: 2, n: 10, name: 'Clown collar', of: 'daily', need: 30, how: 'Play 30 daily puzzles', tier: 1 },
    { slot: 2, n: 7, name: 'Star chain', of: 'wins', need: 35, how: 'Win 35 parties', tier: 2 },
    { slot: 2, n: 8, name: 'Hero cape', of: 'wins', need: 60, how: 'Win 60 parties', tier: 2 },
    { slot: 2, n: 9, name: 'Wings', of: 'streak', need: 7, how: 'Win 7 parties in a row', tier: 2 },
  ].map(x => ({ ...x, id: 'hgn'[x.slot] + x.n }));
  function measure(records) {
    const m = { rounds: 0, parties: 0, words: 0, daily: 0, longest: 0, wins: 0, most: 0, days: 0, streak: 0, best: 0, long: 0, dailies: 0 }, days = new Set(), puzzles = new Set(); let row = 0;
    for (const r of [...records].sort((a, b) => a.t - b.t)) {
      if (r.kind === 'match') { m.parties++; if (r.place === 1) { m.wins++; m.streak = Math.max(m.streak, ++row); } else row = 0; continue; }
      if (!Array.isArray(r.w) || r.kind === 'table') continue;
      m.rounds++; m.words += r.w.length; m.most = Math.max(m.most, r.w.length); m.best = Math.max(m.best, r.score || 0);
      if (r.kind === 'daily') { m.daily++; if (r.day) puzzles.add(Math.round(Date.parse(r.day + 'T12:00:00Z') / 864e5)); }
      for (const [w] of r.w) { const n = String(w).length; m.longest = Math.max(m.longest, n); if (n > 6) m.long++; }
      const d = new Date(r.t); days.add(d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate());
    }
    for (const d of puzzles) { if (puzzles.has(d - 1)) continue; let n = 1; while (puzzles.has(d + n)) n++; m.dailies = Math.max(m.dailies, n); }
    m.days = days.size; return m;
  }
  const state = records => { const m = measure(records); return items.map(x => ({ ...x, now: Math.min(x.need, m[x.of]), got: m[x.of] >= x.need })); };
  return { items, measure, state };
})();
if (typeof module !== 'undefined') module.exports = Wear;
