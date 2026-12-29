// Showing off: a player picks one of their feats on the phone, and their companion shows it on the big screen.
// The feats leave out the party being played, because its scores are a secret until the end.
const Feats = ({ word, num }) => {
  const kinds = {
    longest: { title: 'My longest word', tv: 'Longest word', word: true }, best: { title: 'My best round', tv: 'Best round', unit: 'point' }, most: { title: 'Most words in a round', tv: 'Most words in a round', unit: 'word' },
    words: { title: 'All my words', tv: 'Words in all', unit: 'word' }, wins: { title: 'Parties won', tv: 'Parties won' }, streak: { title: 'My crown', tv: 'Wins in a row' },
    daily: { title: 'My daily streak', tv: 'Daily puzzle, days in a row' }, stars: { title: 'Stars on the journey', tv: 'Stars on the journey', of: 96 }, wear: { title: 'My wardrobe', tv: 'Accessories won', of: 30 },
  };
  const pick = ({ records, crown, days, stars, wear }) => {
    const w = records.filter(r => Array.isArray(r.w)), long = w.flatMap(r => r.w.map(x => [x[0], r.lang === 'fr' ? 'fr' : 'en'])).sort((a, b) => b[0].length - a[0].length)[0];
    return [['longest', long?.[0].length || 0, long?.[0], long?.[1]], ['best', Math.max(0, ...w.map(r => r.score || 0))], ['most', Math.max(0, ...w.map(r => r.w.length))], ['words', w.reduce((n, r) => n + r.w.length, 0)],
      ['wins', records.filter(r => r.kind === 'match' && r.place === 1).length], ['streak', crown], ['daily', days], ['stars', stars], ['wear', wear]].filter(x => x[1] > 0);
  };
  const value = ([k, n, w, l]) => kinds[k].word ? word(w, l) : kinds[k].of ? `${n} / ${kinds[k].of}` : n.toLocaleString(locale());
  // Comes from another device, so every part is checked.
  const check = b => { if (!Array.isArray(b) || !Object.hasOwn(kinds, b[1])) return null; const n = Math.round(num(b[2], 1, 1e6, 0)), w = String(b[3] || ''); if (!n || (kinds[b[1]].word && !/^[a-z]{3,25}$/.test(w))) return null; return kinds[b[1]].word ? [b[1], w.length, w, b[4] === 'fr' ? 'fr' : 'en'] : [b[1], n]; };
  const list = feats => feats.map(f => `<button data-feat="${f[0]}"><b>${value(f)}</b><span>${T(kinds[f[0]].title)}</span></button>`).join('');

  /* ---------- On the big screen ---------- */
  let waiting = [], busy = null, top = {};
  function clear() { waiting = []; clearTimeout(busy); busy = null; document.querySelectorAll('.bragcard').forEach(e => e.remove()); }
  const reset = () => { clear(); top = {}; };
  function add(b) { if (waiting.length < 5) waiting.push(b); if (!busy) next(); }
  function next() {
    const b = waiting.shift(); if (!b) { busy = null; return; }
    const { feat, pid, name, cat, look, crown, mood, seat } = b, [k, n] = feat, held = top[k], won = !held || n > held.n || held.pid === pid, same = held && held.pid !== pid && n === held.n;
    const line = !held || held.pid === pid ? T('Can anyone beat that?') : same ? T('Just like {0}!', held.name) : n > held.n ? T('That beats {0}!', held.name) : T('Not enough to beat {0}!', held.name);
    const d = document.createElement('div'); d.className = 'bragcard ' + (won ? 'won' : same ? 'same' : 'less'); d.setAttribute('role', 'status'); d.style.setProperty('--c', Art.at(cat).scarf);
    d.innerHTML = `<div class="rays"></div>${Art.cat(cat, won ? 'love' : 'happy', crown, look)}<div class="panel"><p class="who">${name}</p><p>${T(kinds[k].tv)}</p><div class="big feat ${kinds[k].word ? 'aword' : ''}">${value(feat)}</div><p class="dare">${line}</p></div>`;
    document.body.append(d); Sound.play(won ? 'fanfare' : 'go'); setTimeout(() => Sound.play(won ? 'love' : 'laugh', cat), 700);
    const c = d.querySelector('.cat'); Fx.anim(c, [{ transform: 'translateY(60%) scale(.5)' }, { transform: 'translateY(-14%) scale(1.08)' }, { transform: 'none' }], { duration: 700 });
    setTimeout(() => { if (d.isConnected && won) { const [x, y] = Fx.mid(d.querySelector('.feat')); Fx.burst(x, y, 26, ['#ffdf5e', '#fff6c4', Art.at(cat).scarf], ['star', 'pom'], 1.1); } }, 500);
    if (held && held.pid !== pid) setTimeout(() => { mood(seat(held.pid), n > held.n ? 'angry' : 'laugh', 2600); if (n < held.n && d.isConnected) mood(c, 'sad', 2500); }, 1700);
    if (won) top[k] = { n, pid, name };
    busy = setTimeout(() => { d.classList.add('bye'); setTimeout(() => d.remove(), 400); busy = setTimeout(next, 500); }, 5200);
  }
  return { kinds, pick, check, list, add, clear, reset };
};
