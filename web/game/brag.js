// Showing off: a player picks one of their feats on the phone, and their companion shows it on the big screen.
// The feats leave out the party being played, because its scores are a secret until the end.
const Feats = ({ word, num, tell }) => {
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
  const value = ([k, n, w, l]) => kinds[k].word ? word(w, l) : kinds[k].of ? `${n} / ${kinds[k].of}` : amount(n);
  // Comes from another device, so every part is checked.
  const check = b => { if (!Array.isArray(b) || !Object.hasOwn(kinds, b[1])) return null; const n = Math.round(num(b[2], 1, 1e6, 0)), w = String(b[3] || ''); if (!n || (kinds[b[1]].word && !/^[a-z]{3,25}$/.test(w))) return null; return kinds[b[1]].word ? [b[1], w.length, w, b[4] === 'fr' ? 'fr' : 'en'] : [b[1], n]; };
  const list = feats => feats.map(f => `<button data-feat="${f[0]}"><b>${value(f)}</b><span>${T(kinds[f[0]].title)}</span></button>`).join('');

  /* ---------- On the big screen ---------- */
  // One player shows a feat. While it is up, the others may show theirs from their phones: the companions then stand side by side, each on a spool as tall as its number.
  let waiting = [], air = null, timer = null, top = {};
  const ALONE = 9000, MORE = 7000;
  function off() { clearTimeout(timer); timer = null; if (air) { air = null; tell(null); } }
  function clear() { waiting = []; off(); document.querySelectorAll('.bragcard').forEach(e => e.remove()); }
  const reset = () => { clear(); top = {}; };
  const say = () => tell({ id: air.id, pid: air.all[0].pid, in: air.all.map(b => b.pid), feat: air.all[0].feat });
  function add(b) {
    if (air?.up && air.kind === b.feat[0]) { if (!air.all.some(x => x.pid === b.pid)) join(b); return; }
    if (waiting.length < 5) waiting.push(b); if (!timer) next();
  }
  function stay(ms) {
    clearTimeout(timer); const d = air.d;
    timer = setTimeout(() => { d.classList.add('bye'); setTimeout(() => d.remove(), 400); off(); timer = setTimeout(next, 500); }, ms);
  }
  function next() {
    timer = null; const b = waiting.shift(); if (!b) return;
    const { feat, pid, name, cat, look, crown, mood, seat } = b, [k, n] = feat, held = top[k], won = !held || n > held.n || held.pid === pid, same = held && held.pid !== pid && n === held.n;
    const line = !held || held.pid === pid ? T('Can anyone beat that?') : same ? T('Just like {0}!', held.name) : n > held.n ? T('That beats {0}!', held.name) : T('Not enough to beat {0}!', held.name);
    const d = document.createElement('div'); d.className = 'bragcard ' + (won ? 'won' : same ? 'same' : 'less'); d.setAttribute('role', 'status'); d.style.setProperty('--c', Art.at(cat).scarf);
    d.innerHTML = `<div class="rays"></div>${Art.cat(cat, won ? 'love' : 'happy', crown, look)}<div class="panel"><p class="who">${name}</p><p>${T(kinds[k].tv)}</p><div class="big feat ${kinds[k].word ? 'aword' : ''}">${value(feat)}</div><p class="dare">${line}</p></div>`;
    document.body.append(d); Sound.play(won ? 'fanfare' : 'go'); setTimeout(() => Sound.play(won ? 'love' : 'laugh', cat), 700);
    const c = d.querySelector('.cat'), alone = () => d.isConnected && !d.classList.contains('sidebyside'); Fx.anim(c, [{ transform: 'translateY(60%) scale(.5)' }, { transform: 'translateY(-14%) scale(1.08)' }, { transform: 'none' }], { duration: 700 });
    setTimeout(() => { if (alone() && won) { const [x, y] = Fx.mid(d.querySelector('.feat')); Fx.burst(x, y, 26, ['#ffdf5e', '#fff6c4', Art.at(cat).scarf], ['star', 'pom'], 1.1); } }, 500);
    if (held && held.pid !== pid) setTimeout(() => { if (!alone()) return; mood(seat(held.pid), n > held.n ? 'angry' : 'laugh', 2600); if (n < held.n) mood(c, 'sad', 2500); }, 1700);
    if (won) top[k] = { n, pid, name };
    air = { id: Date.now() % 1e8, kind: k, all: [b], d, up: true }; say(); stay(b.others ? ALONE : 5200);
  }
  const units = { longest: 'letter', best: 'point', most: 'word', words: 'word' };
  function join(b) {
    const { all, d, kind } = air, was = Math.max(...all.map(x => x.feat[1])), n = b.feat[1], first = all.length === 1; all.push(b);
    const order = [...all].sort((x, y) => y.feat[1] - x.feat[1]), best = order[0], ties = order.filter(x => x.feat[1] === best.feat[1]), gap = best.feat[1] - order[1].feat[1];
    if (!top[kind] || n > top[kind].n) top[kind] = { n, pid: b.pid, name: b.name };
    const line = ties.length > 1 ? T('It’s a tie!') : order.length === 2 && units[kind] ? T(best === b ? '{0} takes the lead, by {1}!' : '{0} stays ahead, by {1}!', best.name, plural(gap, units[kind])) : T(best === b ? '{0} takes the lead!' : '{0} stays ahead!', best.name);
    const old = new Map([...d.querySelectorAll('[data-of]')].map(e => [e.dataset.of, e.getBoundingClientRect()])), count = order.length, tall = innerHeight > innerWidth, room = tall ? 500 : 900, space = count < 3 ? 80 : count < 5 ? 24 : 10, w = Math.min(count < 3 ? 210 : 180, (room - space * (count - 1)) / count), size = (text, most, wide) => Math.max(9, Math.min(most, w * wide / (Math.max(1, text.length) * .54)));
    const plain = x => kinds[kind].word ? x.feat[2] : value(x.feat), big = Math.min(...order.map(x => size(plain(x), count < 3 ? 54 : 42, .82))).toFixed(1); // one size for all: a long word is not to look smaller than a short one
    d.className = 'bragcard sidebyside'; d.style.setProperty('--c', '#ffc02e');
    d.innerHTML = `<div class="rays"></div><h2>${T(kinds[kind].tv)}</h2><p class="dare">${line}</p><div class="tpod" style="--w:${w.toFixed(1)};--gap:${space};--cw:${Math.min(count < 3 ? 165 : 130, w * .92).toFixed(1)}">${order.map(x => { const v = x.feat[1], place = 1 + order.filter(y => y.feat[1] > v).length; return `<div class="p${Math.min(3, place)}" data-of="${x.pid}">${Art.cat(x.cat, place === 1 ? 'love' : 'happy', x.crown, x.look)}<div class="sp" style="--hh:${Math.round(112 + 104 * v / best.feat[1])}"><b style="font-size:calc(${big}*var(--u))">${value(x.feat)}</b><em style="font-size:calc(${size(x.name.replace(/&#?\w+;/g, '_'), 21, .8).toFixed(1)}*var(--u))">${x.name}</em></div></div>`; }).join('')}</div>`;
    d.querySelectorAll('[data-of]').forEach(e => { const r = e.getBoundingClientRect(), from = old.get(e.dataset.of); if (e.dataset.of === b.pid) Fx.anim(e, [{ transform: 'translateY(110%)' }, { transform: 'translateY(-6%)' }, { transform: 'none' }], { duration: 650 }); else if (from) Fx.anim(e, [{ transform: `translateX(${from.left - r.left}px)` }, { transform: 'none' }], { duration: 450 }); else Fx.anim(e, [{ transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 400 }); });
    const at = pid => d.querySelector(`[data-of="${pid}"] .cat`), up = all.length; Sound.play(n > was ? 'fanfare' : 'go'); setTimeout(() => Sound.play(n > was ? 'love' : 'laugh', b.cat), 700);
    setTimeout(() => { if (!d.isConnected || all.length !== up) return; if (n > was) { const [x, y] = Fx.mid(at(b.pid)); Fx.burst(x, y, 26, ['#ffdf5e', '#fff6c4', Art.at(b.cat).scarf], ['star', 'pom'], 1.1); all.filter(x => x !== b && x.feat[1] === was).forEach(x => b.mood(at(x.pid), 'angry', 2600)); } else if (n < was) b.mood(at(b.pid), 'sad', 2500); }, 800);
    say(); stay(MORE);
  }

  /* ---------- On the phones of the others ---------- */
  // What the TV shows now. Comes from another device, so every part is checked.
  const heard = x => { const feat = x && Array.isArray(x.feat) ? check([0, x.feat[0], ...(kinds[x.feat[0]]?.word ? [x.feat[1], x.feat[2], x.feat[3]] : [x.feat[1]])]) : null; return feat && Array.isArray(x.in) ? { id: num(x.id, 0, 1e8, 0), pid: String(x.pid), in: x.in.slice(0, 8).map(String), feat } : null; };
  const dare = (b, name, cat, look, mine) => `${Art.head(cat, 'love', look)}<p><b>${T('{0} is showing off!', name)}</b><span>${T(kinds[b.feat[0]].tv)}</span></p><strong>${value(b.feat)}</strong><button class="btn hot" data-act="metoo" data-kind="${b.feat[0]}">${T('Me too: {0}', value(mine))}</button>`;
  return { kinds, pick, check, list, add, clear, reset, heard, dare };
};
