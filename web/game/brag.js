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
  const said = feats => feats.map(f => [value(f), T(kinds[f[0]].title)]), list = feats => feats.map((f, i) => `<button data-feat="${f[0]}" data-at="f${i}"><b>${value(f)}</b> <span>${T(kinds[f[0]].title)}</span></button>`).join('');

  /* ---------- On the big screen ---------- */
  // One player shows a feat. While it is up, the others may show theirs from their phones: the companions then stand side by side, each on a spool as tall as its number.
  let waiting = [], air = null, timer = null, top = {};
  const ALONE = 9000, MORE = 7000;
  function off() { clearTimeout(timer); timer = null; if (air) { air = null; tell(null); } }
  const away = d => { d.remove(); shutPane(d); };
  function clear() { waiting = []; off(); document.querySelectorAll('.bragcard').forEach(away); }
  const reset = () => { clear(); top = {}; };
  const say = () => tell({ id: air.id, pid: air.all[0].pid, in: air.all.map(b => b.pid), feat: air.all[0].feat });
  function add(b) {
    if (air?.up && air.kind === b.feat[0]) { if (!air.all.some(x => x.pid === b.pid)) join(b); return; }
    if (waiting.length < 5) waiting.push(b); if (!timer) next();
  }
  // The card is drawn by notes.js. `show` is its drawing, while there is one.
  const show = d => d.classList.contains('painted') && pane.d?.show;
  function stay(ms) {
    clearTimeout(timer); const d = air.d;
    timer = setTimeout(() => { d.classList.add('bye'); setTimeout(() => away(d), 400); off(); timer = setTimeout(next, 500); }, ms);
  }
  function next() {
    timer = null; const b = waiting.shift(); if (!b) return;
    const { feat, pid, name, cat, look, crown, mood, seat } = b, [k, n] = feat, held = top[k], won = !held || n > held.n || held.pid === pid, same = held && held.pid !== pid && n === held.n;
    const line = !held || held.pid === pid ? T('Can anyone beat that?') : same ? T('Just like {0}!', held.name) : n > held.n ? T('That beats {0}!', held.name) : T('Not enough to beat {0}!', held.name);
    const d = document.createElement('div'); d.className = 'bragcard ' + (won ? 'won' : same ? 'same' : 'less'); d.setAttribute('role', 'status');
    d.innerHTML = `<div class="winpage panel"><p class="who">${esc(name)}</p><p>${T(kinds[k].tv)}</p><div class="feat">${value(feat)}</div><p class="dare">${esc(line)}</p></div>`;
    document.body.append(d);
    if (won) top[k] = { n, pid, name };
    const mine = air = { id: Date.now() % 1e8, kind: k, all: [b], d, up: true }; say(); timer = -1; // taken: the time it stays starts with its picture
    showPane(d, { kind: 'card', cat, look, crown, mood: won ? 'love' : 'happy', name, say: T(kinds[k].tv), value: value(feat), word: !!kinds[k].word, line }, () => {
      if (air !== mine) return; const alone = () => d.isConnected && mine.all.length === 1;
      Sound.play(won ? 'fanfare' : 'go'); setTimeout(() => Sound.play(won ? 'love' : 'laugh', cat), 700);
      setTimeout(() => { if (alone() && won) show(d)?.burst(); }, 500);
      if (held && held.pid !== pid) setTimeout(() => { if (!alone()) return; mood(seat(held.pid), n > held.n ? 'angry' : 'laugh', 2600); if (n < held.n) show(d)?.feel(pid, 'sad', 2500); }, 1700);
      stay(b.others ? ALONE : 5200);
    });
  }
  const units = { longest: 'letter', best: 'point', most: 'word', words: 'word' };
  function join(b) {
    const { all, d, kind } = air, was = Math.max(...all.map(x => x.feat[1])), n = b.feat[1]; all.push(b);
    const order = [...all].sort((x, y) => y.feat[1] - x.feat[1]), best = order[0], ties = order.filter(x => x.feat[1] === best.feat[1]), gap = best.feat[1] - order[1].feat[1];
    if (!top[kind] || n > top[kind].n) top[kind] = { n, pid: b.pid, name: b.name };
    const line = ties.length > 1 ? T('It’s a tie!') : order.length === 2 && units[kind] ? T(best === b ? '{0} takes the lead, by {1}!' : '{0} stays ahead, by {1}!', best.name, plural(gap, units[kind])) : T(best === b ? '{0} takes the lead!' : '{0} stays ahead!', best.name);
    const list = order.map(x => ({ pid: x.pid, cat: x.cat, look: x.look, crown: x.crown, name: x.name, value: value(x.feat), v: x.feat[1], place: 1 + order.filter(y => y.feat[1] > x.feat[1]).length })).map(x => ({ ...x, mood: x.place === 1 ? 'love' : 'happy' }));
    const before = d.m?.cols ? { cols: d.m.cols } : undefined, mine = air, up = all.length;
    clearTimeout(timer); timer = -1; d.className = 'bragcard sidebyside';
    $('.winpage', d).innerHTML = `<h2>${T(kinds[kind].tv)}</h2><p class="dare">${esc(line)}</p><ol class="tpod">${list.map(x => `<li class="p${Math.min(3, x.place)}" data-of="${esc(x.pid)}">${esc(x.name)}: ${x.value}</li>`).join('')}</ol>`;
    say();
    showPane(d, { kind: 'side', title: T(kinds[kind].tv), line, all: list, join: b.pid, was: before }, () => {
      if (air !== mine || all.length !== up) return;
      Sound.play(n > was ? 'fanfare' : 'go'); setTimeout(() => Sound.play(n > was ? 'love' : 'laugh', b.cat), 700);
      setTimeout(() => { const s = d.isConnected && all.length === up && show(d); if (!s) return; if (n > was) { s.burst(b.pid); all.filter(x => x !== b && x.feat[1] === was).forEach(x => s.feel(x.pid, 'angry', 2600)); } else if (n < was) s.feel(b.pid, 'sad', 2500); }, 800);
      stay(MORE);
    });
  }

  /* ---------- On the phones of the others ---------- */
  // What the TV shows now. Comes from another device, so every part is checked.
  const heard = x => { const feat = x && Array.isArray(x.feat) ? check([0, x.feat[0], ...(kinds[x.feat[0]]?.word ? [x.feat[1], x.feat[2], x.feat[3]] : [x.feat[1]])]) : null; return feat && Array.isArray(x.in) ? { id: num(x.id, 0, 1e8, 0), pid: String(x.pid), in: x.in.slice(0, 8).map(String), feat } : null; };
  // What notes.js draws of it, and the real elements.
  const dare = (b, name, cat, look, mine) => {
    const title = T('{0} is showing off!', name), said_ = T(kinds[b.feat[0]].tv), go = T('Me too: {0}', value(mine));
    return { m: { kind: 'dare', cat, look, title, say: said_, value: value(b.feat), go }, html: `<div class="winpage panel"><i data-at="card"></i><p><b>${esc(title)}</b> <span>${said_}</span></p><strong>${value(b.feat)}</strong><button class="btn hot" data-act="metoo" data-kind="${b.feat[0]}" data-at="go">${go}</button></div>` };
  };
  return { kinds, pick, check, said, list, add, clear, reset, heard, dare };
};
