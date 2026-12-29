// The wool fight: a long word, or six good words in a row, earns a power. The player picks one of two: a trick on an
// opponent, or help for themselves. The screen that hosts the party is the referee: it chooses whom a trick lands on.
const Fight = (() => {
  const NEED = 6, REST = 10, MORE = 5, MOST = 3; // words in a row (and letters in a word); seconds of peace after a trick; seconds of extra time, and how often
  const lasts = { knots: 7, fog: 7, cat: 8, spin: 4 };
  const tricks = Object.keys(lasts), helps = ['time', 'hint', 'golden', 'shield'], all = [...tricks, ...helps];
  const names = { knots: 'Knots', fog: 'Fog', cat: 'Nap on the board', spin: 'Whirl', time: '+5 seconds', hint: 'Hint', golden: 'Golden word', shield: 'Shield' };
  const does = { knots: 'Ties up 3 letters', fog: 'Hides 4 letters', cat: 'Your companion sits down there', spin: 'Turns their board', time: 'At the end, just for you', hint: 'Shows where a word starts', golden: 'Your next word counts double', shield: 'Stops the next trick' };
  const some = (list, rnd) => list[Math.floor(rnd() * list.length)];
  // Two powers to pick from: a trick and a help, or two helps when there is nobody to play tricks on.
  function offer({ rivals, before = [], time = 0, shield, golden }, rnd = Math.random) {
    const free = (list, not = []) => { const ok = list.filter(k => !not.includes(k)); return some(ok.filter(k => !before.includes(k)).length ? ok.filter(k => !before.includes(k)) : ok, rnd); };
    const can = helps.filter(k => !(k === 'time' && time >= MOST) && !(k === 'shield' && (shield || !rivals)) && !(k === 'golden' && golden));
    const help = free(can);
    return [rivals ? free(tricks) : free(can, [help]), help].filter(Boolean);
  }
  const some3 = (n, count, rnd = Math.random) => { const c = Array.from({ length: n }, (_, i) => i), out = []; while (out.length < count) out.push(c.splice(Math.floor(rnd() * c.length), 1)[0]); return out; };
  const cellsFor = (kind, n, rnd) => kind === 'knots' ? some3(n, 3, rnd) : kind === 'fog' ? some3(n, 4, rnd) : [];

  /* The referee. seen: how many powers of each player are dealt with; peace: until when nobody may play a trick on them. */
  const fresh = () => ({ seen: {}, peace: {}, count: {}, shield: {}, more: {}, golden: {}, queue: [], id: 0 });
  // Takes in what a player has used so far this round, and tells which powers are new.
  function take(ref, pid, used) {
    const news = used.filter(k => all.includes(k)).slice(ref.seen[pid] || 0, 40); ref.seen[pid] = (ref.seen[pid] || 0) + news.length;
    for (const k of news) {
      if (tricks.includes(k)) ref.queue.push({ from: pid, kind: k });
      else if (k === 'time') ref.more[pid] = Math.min(MOST * MORE, (ref.more[pid] || 0) + MORE);
      else if (k === 'shield') ref.shield[pid] = true;
      else if (k === 'golden') ref.golden[pid] = (ref.golden[pid] || 0) + 1;
    }
    return news;
  }
  // Lets the waiting tricks land: one at a time on each player, on whoever has had the fewest. The score never plays a part, since it is a secret.
  function land(ref, now, rivalsOf, rnd = Math.random) {
    const out = [], wait = [];
    for (const q of ref.queue) {
      const rivals = rivalsOf(q.from); if (!rivals.length) continue;
      const free = rivals.filter(p => !(ref.peace[p] > now)); if (!free.length) { wait.push(q); continue; }
      const least = Math.min(...free.map(p => ref.count[p] || 0)), to = some(free.filter(p => (ref.count[p] || 0) === least), rnd), blocked = !!ref.shield[to];
      ref.count[to] = (ref.count[to] || 0) + 1; delete ref.shield[to]; ref.peace[to] = now + (blocked ? REST / 2 : lasts[q.kind] + REST) * 1000;
      out.push({ id: ++ref.id, to, from: q.from, kind: q.kind, blocked });
    }
    ref.queue = wait; return out;
  }
  return { NEED, MORE, MOST, lasts, tricks, helps, names, does, offer, cellsFor, fresh, take, land };
})();
if (typeof module !== 'undefined') module.exports = Fight;
