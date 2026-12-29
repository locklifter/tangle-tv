// What a companion can wear, and what a player must do to earn each thing. It is worked out from the player's own results,
// so whoever finds their results on a new phone finds their accessories too.
const Wear = (() => {
  // slot: 0 on the head, 1 on the eyes, 2 around the neck. n: which one in its slot. need: how many of what is measured.
  const items = [
    { slot: 0, n: 1, name: 'Woolly hat', of: 'rounds', need: 3, how: 'Finish 3 rounds' },
    { slot: 0, n: 2, name: 'Party hat', of: 'parties', need: 1, how: 'Finish a party with others' },
    { slot: 0, n: 3, name: 'Crown of flowers', of: 'words', need: 100, how: 'Find 100 words' },
    { slot: 0, n: 4, name: 'Propeller cap', of: 'daily', need: 5, how: 'Play 5 daily puzzles' },
    { slot: 0, n: 5, name: 'Wizard hat', of: 'longest', need: 8, how: 'Find a word of 8 letters' },
    { slot: 0, n: 6, name: 'Top hat', of: 'wins', need: 5, how: 'Win 5 parties' },
    { slot: 1, n: 1, name: 'Round glasses', of: 'daily', need: 1, how: 'Play a daily puzzle' },
    { slot: 1, n: 2, name: 'Heart glasses', of: 'parties', need: 5, how: 'Finish 5 parties with others' },
    { slot: 1, n: 3, name: 'Star glasses', of: 'most', need: 20, how: 'Find 20 words in one round' },
    { slot: 1, n: 4, name: 'Monocle', of: 'words', need: 500, how: 'Find 500 words' },
    { slot: 2, n: 1, name: 'Bow tie', of: 'wins', need: 1, how: 'Win a party' },
    { slot: 2, n: 2, name: 'Bell', of: 'rounds', need: 10, how: 'Finish 10 rounds' },
    { slot: 2, n: 3, name: 'Rainbow scarf', of: 'days', need: 3, how: 'Play on 3 different days' },
    { slot: 2, n: 4, name: 'Medal', of: 'streak', need: 3, how: 'Win 3 parties in a row' },
    { slot: 2, n: 5, name: 'Flower necklace', of: 'rounds', need: 30, how: 'Finish 30 rounds' },
  ].map(x => ({ ...x, id: 'hgn'[x.slot] + x.n }));
  function measure(records) {
    const m = { rounds: 0, parties: 0, words: 0, daily: 0, longest: 0, wins: 0, most: 0, days: 0, streak: 0 }, days = new Set(); let row = 0;
    for (const r of [...records].sort((a, b) => a.t - b.t)) {
      if (r.kind === 'match') { m.parties++; if (r.place === 1) { m.wins++; m.streak = Math.max(m.streak, ++row); } else row = 0; continue; }
      if (!Array.isArray(r.w) || r.kind === 'table') continue;
      m.rounds++; m.words += r.w.length; m.most = Math.max(m.most, r.w.length); if (r.kind === 'daily') m.daily++;
      for (const [w] of r.w) m.longest = Math.max(m.longest, String(w).length);
      const d = new Date(r.t); days.add(d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate());
    }
    m.days = days.size; return m;
  }
  const state = records => { const m = measure(records); return items.map(x => ({ ...x, now: Math.min(x.need, m[x.of]), got: m[x.of] >= x.need })); };
  return { items, measure, state };
})();
if (typeof module !== 'undefined') module.exports = Wear;
