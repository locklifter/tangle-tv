// The numbers of one person: where they stand, their trophies, their words and their parties. On the TV anyone in the
// house can be chosen; on a phone it is the phone's own player.
const Numbers = ({ app, board, wordButtons, boardAndWords, word, byValue, records, fix, tables, me, saved, kinds, dateOf, langOf, need, today, here, opened }) => {
  const TV = !!Net.tv, key = s => String(s || '').trim().toLowerCase(), safe = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const st = { tab: 'me', who: '', vs: '', kind: 'all', lang: '', letter: '' };
  let people = [], looked = 0, back = 0, open = null; const kept = new Map();
  const face = (p, m = 'happy') => Art.head(Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), m, (p.look || []).map(x => x | 0));
  const btn = (num, html, on, cls = '') => `<button data-num="${safe(num)}" class="${cls}" ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${html}</button>`;
  const percent = n => n + (lang === 'fr' ? '\u00a0%' : '%');

  /* ---------- Whose numbers ---------- */
  const own = () => { const m = me(); return { key: key(m.name) || '-', name: m.name || T('This device'), cat: m.cat, look: m.look, pids: [m.pid], mine: true }; };
  // Two devices of one person, known by the name, count as one player, as on the household page.
  async function findPeople() {
    if (!Store.saves || Date.now() - looked < 60000) return;
    const list = await Store.players(), by = new Map(), m = own();
    for (const p of list) { const k = key(p.name), e = by.get(k); if (e) e.pids.push(p.pid); else by.set(k, { key: k, name: p.name, cat: p.cat, look: p.look, pids: [p.pid], mine: k === m.key }); }
    if (!by.has(m.key) && (!TV || records().some(r => r.w))) by.set(m.key, m);
    people = [...by.values()]; looked = Date.now();
  }
  const someone = k => people.find(p => p.key === k) || (k === own().key ? own() : null);
  async function fetchFor(p) {
    const at = kept.get(p.key); if (at && Date.now() - at.t < 60000) return;
    const all = new Map(); if (p.pids.includes(me().pid)) for (const r of records()) if (r.w || r.kind === 'match') all.set(r.id, r);
    for (const id of p.pids) for (const r of (await Store.other(id)).records) if (r.kind !== 'table' && r.kind !== 'coop') all.set(r.id, fix(r));
    kept.set(p.key, { t: Date.now(), list: [...all.values()].sort((a, b) => a.t - b.t) });
  }
  // Someone else's result of today's puzzle stays hidden until this device's player has played it, words included.
  function roundsOf(p) {
    const mine = records(), list = p.mine && !TV ? mine : kept.get(p.key)?.list || (p.mine ? mine : []);
    return list.filter(r => r.w && Array.isArray(r.w) && !(r.kind === 'daily' && r.day === today() && !(p.mine && !TV) && !mine.some(x => x.kind === 'daily' && x.day === r.day && langOf(x) === langOf(r))));
  }

  /* ---------- What the rounds say ---------- */
  // For comparing rounds a word is worth its plain points, without the doubles that depend on the others.
  const plain = r => r.w.reduce((s, [w]) => s + Core.points(w), 0), secs = r => Math.max(20, r.used || r.secs || 60);
  const pace = list => list.reduce((s, r) => s + plain(r), 0) / (list.reduce((s, r) => s + secs(r), 0) / 60 || 1);
  const has = r => Array.isArray(r.letters) && r.letters.length === r.size ** 2;
  const worth = (r, w, mark) => { Core.use(langOf(r)); return mark === 1 ? 0 : Core.points(w) * ((mark === 2 ? 2 : 1) + (r.special && has(r) && Core.boosted(r, w) ? 1 : 0)); };
  const ready = l => Core.ready(l) || (need(l).then(() => here() && !open && paint(), () => {}), false);

  function headline(rounds, p) {
    const n = rounds.length, last = rounds.slice(-10), before = rounds.slice(-40, -10), now = pace(last), you = !TV;
    if (before.length < 5) { const left = 15 - n, best = rounds.reduce((b, r) => r.score > b.score ? r : b); return ['happy', best.score, T('points in the best round so far.'), left > 1 ? T('{0} more to see the progress.', plural(left, 'round')) : T('One more round to see the progress.')]; }
    const up = Math.round((now / (pace(before) || 1) - 1) * 100);
    if (up >= 4) return ['love', '+' + percent(up), T(you ? 'Your last 10 rounds bring in more points than the ones before.' : 'The last 10 rounds bring in more points than the ones before.'), T('{0} points a minute now.', decimal(now))];
    if (up <= -4) return ['idle', '−' + percent(-up), T('A slower patch: the last 10 rounds bring in a little less than before.'), T('{0} points a minute now.', decimal(now))];
    return ['happy', decimal(now), T('points a minute, steady over the last 10 rounds.'), ''];
  }

  // A yarn that follows the average of five rounds, a small dot for each round and a star for each new best.
  function curve(rounds) {
    const narrow = !TV && innerWidth <= 760, W = narrow ? 330 : TV ? 1120 : 900, H = narrow ? 190 : TV ? 184 : 230, L = 30, R = 26, top = 16, low = H - 24;
    const list = rounds.slice(narrow ? -25 : -40), from = rounds.length - list.length, v = rounds.map(r => pace([r])); let best = -1; const stars = new Set();
    v.forEach((x, i) => { if (x > best) { if (i >= 5) stars.add(i); best = x; } });
    const shown = v.slice(from), mean = list.map((_, i) => pace(rounds.slice(Math.max(0, from + i - 4), from + i + 1)));
    const most = Math.max(...shown, 1), step = [1, 2, 5, 10, 20, 50, 100].find(s => most / s <= 4) || 200, max = Math.ceil(most / step) * step;
    const x = i => list.length < 2 ? (L + W - R) / 2 : L + 8 + i / (list.length - 1) * (W - R - L - 8), y = n => low - n / max * (low - top), P = mean.map((m, i) => [x(i), y(m)]), f = n => n.toFixed(1);
    let d = `M${f(P[0][0])} ${f(P[0][1])}`; for (let i = 1; i < P.length; i++) { const m = (P[i - 1][0] + P[i][0]) / 2; d += `C${f(m)} ${f(P[i - 1][1])} ${f(m)} ${f(P[i][1])} ${f(P[i][0])} ${f(P[i][1])}`; }
    const end = P.at(-1), marks = [...stars].filter(i => i >= from).slice(-3).map(i => i - from);
    const text = (r, i) => T('{0}, {1}: {2}, {3} a minute', dateOf(r.t), T(kinds[r.kind] || 'Solo'), plural(r.score, 'point'), decimal(shown[i]));
    return `<svg class="curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Points per minute')}: ${T('from {0} to {1}', decimal(mean[0]), decimal(mean.at(-1)))}">
      ${Array.from({ length: Math.round(max / step) + 1 }, (_, i) => `<path class="gridline" d="M${L} ${f(y(i * step))}H${W - 4}"/><text x="${L - 7}" y="${f(y(i * step) + 4.5)}" text-anchor="end">${i * step}</text>`).join('')}
      <text x="${L}" y="${H - 4}">${dateOf(list[0].t)}</text>${list.length > 1 ? `<text x="${W - 4}" y="${H - 4}" text-anchor="end">${dateOf(list.at(-1).t)}</text>` : ''}
      ${shown.map((n, i) => `<circle class="dot" cx="${f(x(i))}" cy="${f(y(n))}" r="3.500"/>`).join('')}
      ${P.length > 1 ? `<path class="y0" d="${d}"/><path class="y1" d="${d}"/><path class="y2" d="${d}"/>` : ''}
      <svg x="${f(end[0] - 15)}" y="${f(end[1] - 15)}" width="30" height="30" viewBox="-9 -8.500 117 117">${Art.ball()}</svg>
      ${marks.map(i => `<path class="best" transform="translate(${f(x(i))} ${f(y(shown[i]) - 1)})" d="M0-11 3.300-4.300 10.700-3.300 5.300 1.900 6.600 9.200 0 5.700-6.600 9.200-5.300 1.900-10.700-3.300-3.300-4.300Z"/>`).join('')}
      ${TV ? '' : shown.map((n, i) => `<circle class="hit" data-tip="${safe(text(list[i], i))}" cx="${f(x(i))}" cy="${f(y(n))}" r="11"/>`).join('')}</svg>
      <p class="soft key"><span><i class="k1"></i>${T('average of 5 rounds')}</span><span><i class="k2"></i>${T('one round')}</span>${marks.length ? `<span><b>★</b>${T('a new best')}</span>` : ''}</p>`;
  }

  // The TV shows the last rounds as knitted bars; an older record keeps its place in front of them.
  function knitBars(rounds) {
    const v = new Map(rounds.map(r => [r, pace([r])])), top = rounds.reduce((b, r) => v.get(r) >= v.get(b) ? r : b), kept = rounds.indexOf(top) >= rounds.length - 8, list = kept ? rounds.slice(-8) : [top, ...rounds.slice(-7)], most = v.get(top) || 1;
    const num = n => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
    return `<div class="tbars n${list.length}">${list.map((r, i) => { const best = r === top && list.length > 1; return `<div class="${best ? 'best' : ''}">${best ? '<svg viewBox="-12 -12 24 23"><path d="M0-11 3.300-4.300 10.700-3.300 5.300 1.900 6.600 9.200 0 5.700-6.600 9.200-5.300 1.900-10.700-3.300-3.300-4.300Z"/></svg>' : ''}<b>${num(v.get(r))}</b><i style="--p:${(v.get(r) / most).toFixed(3)}"></i><span>${best ? T('Record') : i === (kept ? 0 : 1) ? dateOf(r.t) : ''}</span></div>`; }).join('')}</div>`;
  }

  /* ---------- Trophies ---------- */
  const STREAK = 2; // days in a row that make a streak
  function longestRun(days) { let best = 0; const set = [...new Set(days)].sort(); let n = 0, was = null; for (const d of set) { n = was && Math.round((Date.parse(d) - Date.parse(was)) / 864e5) === 1 ? n + 1 : 1; was = d; best = Math.max(best, n); } return best; }
  function crownRun(name) { let n = 0, best = 0; for (const t of tables()) { const p = t.players.find(p => key(p.name) === key(name)); if (!p) continue; n = p.place === 1 && p.total ? n + 1 : 0; best = Math.max(best, n); } return best; }
  function trophies(rounds, p) {
    const top = f => rounds.reduce((b, r) => { const n = f(r); return n > 0 && (!b || n > b.n) ? { n, r } : b; }, null);
    let long = null, rich = null;
    for (const r of rounds) for (const [w, , mark] of r.w) { if (!long || w.length > long.w.length) long = { w, r }; const n = Core.ready(langOf(r)) ? worth(r, w, mark) : 0; if (n > (rich?.n || 0)) rich = { n, w, r }; }
    const score = top(r => r.score), most = top(r => r.w.length), fast = top(r => pace([r])), run = longestRun(rounds.filter(r => r.kind === 'daily').map(r => r.day)), crowns = crownRun(p.name), different = new Set(rounds.flatMap(r => r.w.map(w => langOf(r) + w[0]))).size;
    const nice = x => word(x.w, langOf(x.r));
    return [
      [0, 'Best round', score && plural(score.n, 'point'), score && dateOf(score.r.t), score?.r],
      [1, 'Longest word', long && nice(long), long && T('{0} letters', long.w.length), long?.r, long?.w],
      [2, 'Richest word', rich && nice(rich), rich && plural(rich.n, 'point'), rich?.r, rich?.w],
      [3, 'Most words', most && plural(most.n, 'word'), most && dateOf(most.r.t), most?.r],
      [4, 'Fastest round', fast && decimal(fast.n), fast && T('points a minute'), fast?.r],
      [5, 'Daily streak', run >= STREAK && plural(run, 'day'), T('in a row')],
      [6, 'Crown streak', crowns > 0 && (crowns > 1 ? T('{0} wins running', crowns) : T('1 win')), T('in a row')],
      [7, 'Word collection', different && plural(different, 'word'), T('all different')],
    ];
  }
  const wall = list => `<section class="panel wide cups"><h3>${T('Trophies')}</h3><p class="soft">${T('Touch a medal to see the board it was won on.')}</p><div class="medals">${list.map(([i, title, big, small, r, w]) => {
    const html = `<i class="medal" style="--i:${i}"></i><small>${T(title)}</small><b>${big || T('To win')}</b>${big ? `<span>${small}</span>` : ''}`, act = i === 7 ? 'tab:words' : i === 6 ? 'tab:games' : r && has(r) ? `see:${r.id}${w ? ':' + w : ''}` : '';
    return big && act ? btn(act, html) : `<div class="${big ? '' : 'none'}">${html}</div>`; }).join('')}</div></section>`;

  // The TV's wall: a felt patch for each trophy, and what to do for those still locked.
  const GOALS = [['Find your first word'], ['Find your first word'], ['Find your first word'], ['Find your first word'], ['Find your first word'], ['Play the daily puzzle {0} days in a row', STREAK], ['Win a party'], ['Find your first word']];
  const wallTV = list => `<section class="panel twall">${list.map(([i, title, big, small, r, w]) => {
    const text = String(big || '').replace(/<[^>]*>/g, ''), size = / /.test(text) && text.length > 11 ? 18 : Math.max(11, Math.min(23, 215 / text.length)), act = i === 7 ? 'tab:words' : i === 6 ? 'tab:games' : r && has(r) ? `see:${r.id}${w ? ':' + w : ''}` : '';
    const html = `<i class="medal" style="--i:${i}"></i><span><small>${T(title)}</small>${big ? `<b style="font-size:calc(${size.toFixed(1)}*var(--u))">${big}</b><em>${small}</em>` : `<em>${T(...GOALS[i])}</em>`}</span>${big ? '' : Art.lock(0)}`;
    return big && act ? btn(act, html, undefined, 'k' + i) : `<div class="${big ? 'k' + i : 'none'}">${html}</div>`; }).join('')}</section>`;

  /* ---------- Advice ---------- */
  const ENDS = { fr: ['s', 'er', 'ee', 'es', 'ent', 'ons', 'ait', 'ais', 'ez', 're', 'te', 'ir'], en: ['s', 'ed', 'er', 'ing', 'es', 'ly', 'est', 'en', 'al'] };
  function advice(rounds) {
    const out = [], size = rounds.filter(r => r.size === 5).length > rounds.length / 2 ? 5 : 4, h = Core.heat(rounds, size), sum = h.reduce((a, b) => a + b, 0), late = rounds.slice(-20);
    if (sum >= 60) {
      const zones = [[0, 0, 'top left'], [1, 0, 'top right'], [0, 1, 'bottom left'], [1, 1, 'bottom right']].map(([cx, cy, name]) => { const cells = h.map((n, i) => [n, i]).filter(([, i]) => (cx ? i % size >= size - 2 : i % size < 2) && (cy ? Math.floor(i / size) >= size - 2 : i / size < 2)); return { name, share: cells.reduce((s, c) => s + c[0], 0) / sum / (cells.length / h.length) }; }).sort((a, b) => a.share - b.share);
      const heat = `<span class="tinyheat" style="grid-template-columns:repeat(${size},1fr)">${h.map(n => `<i style="opacity:${(.12 + .88 * n / Math.max(1, ...h)).toFixed(2)}"></i>`).join('')}</span>`;
      out.push([heat, zones[0].share < .85 ? T(`Look more often at the ${zones[0].name} corner.`) : T('You use the whole board. Well done!'), zones[0].share < .85 ? T('It gives you {0} fewer letters than the rest of the board.', percent(Math.round((1 - zones[0].share) * 100))) : T('No corner is left behind.')]);
    }
    // The ending that is missed most often in the latest rounds, among the everyday words of those boards.
    const by = {}, l = late.length ? langOf(late.at(-1)) : 'en';
    if (Core.ready(l)) {
      Core.use(l);
      const hidden = new Set(); // an adventure board never tells which words it still holds
      for (const r of late.filter(r => langOf(r) === l && has(r)).slice(-10)) { const got = new Set(r.w.map(w => w[0])); for (const w of Core.suggest(r.letters, r.size)) for (const e of ENDS[l]) if (w.length >= e.length + 2 && w.endsWith(e)) { const x = by[e] ||= { e, all: 0, miss: [] }; x.all++; if (!got.has(w)) { x.miss.push(w); if (r.quest) hidden.add(w); } } }
      const e = Object.values(by).filter(x => x.miss.length >= 8 && x.e.length > 1 || x.miss.length >= 14).map(x => ({ ...x, score: x.miss.length * (x.miss.length / x.all) ** 3 * (x.e.length > 1 ? 1.6 : .3) })).sort((a, b) => b.score - a.score)[0];
      if (e) { const ex = [...new Set(e.miss)].filter(w => !hidden.has(w)).sort(byValue).slice(0, 3).map(w => word(w, l)); out.push([`<span class="ending">-${e.e === 'ee' && l === 'fr' ? 'ée' : e.e}</span>`, T('Think of words ending in “-{0}”.', e.e === 'ee' && l === 'fr' ? 'ée' : e.e), ex.length ? T('{0} were left on your last boards, such as {1}.', e.miss.length, ex.join(', ')) : '']); }
    }
    const t = [0, 0, 0]; late.forEach(r => r.w.forEach(([, s]) => { t[Math.min(2, Math.max(0, Math.floor(s / r.secs * 3)))]++; }));
    if (t[0] + t[2] >= 20) { const bars = `<span class="tinybars">${t.map(n => `<i style="height:${Math.max(8, n / Math.max(...t) * 100)}%"></i>`).join('')}</span>`, less = Math.round((1 - t[2] / t[0]) * 100);
      out.push([bars, less > 20 ? T('Keep some breath for the end.') : less < -20 ? T('You finish stronger than you start.') : T('You keep a steady pace to the end.'), less > 20 ? T('You find {0} fewer words in the last third. Turning the board helps to see new ones.', percent(less)) : less < -20 ? T('Look for the easy short words as soon as the round starts.') : T('Same number of words from start to finish.')]); }
    return out.slice(0, 3);
  }
  const tips = list => list.length ? `<section class="panel wide tips"><h3>${T('To score more')}</h3><ul>${list.map(([pic, a, b]) => `<li>${pic}<span><b>${a}</b><small>${b}</small></span></li>`).join('')}</ul></section>` : '';

  /* ---------- The pages ---------- */
  function progress(all, p) {
    const inKind = st.kind === 'all' ? all : all.filter(r => r.kind === st.kind), [mood, big, a, b] = headline(all, p), days = all.filter(r => r.kind === 'daily').map(r => r.day);
    const has2 = ['party', 'daily', 'solo'].filter(k => all.some(r => r.kind === k)), fig = (v, l) => `<div><b>${v}</b>${l}</div>`;
    if (TV) {
      const streak = Core.streak(days, today()), first = all.length < 15, tile = (v, l) => `<div><b>${v}</b>${l}</div>`;
      return `<section class="panel tme"><div class="who">${Art.cat(Math.max(0, p.cat | 0), mood, 0, p.look || [])}<div><p class="n${String(big).length}">${big}</p><span>${first ? T(big > 1 ? 'points in the best round' : 'point in the best round') : a}</span></div></div>
        <div class="tiles">${tile(all.length, T(all.length > 1 ? 'rounds played' : 'round played'))}${tile(all.reduce((s, r) => s + r.w.length, 0).toLocaleString(locale()), T('words found'))}${tile(Math.round(all.reduce((s, r) => s + r.score, 0) / all.length), T('points a round'))}${streak ? tile(streak, T('day daily streak')) : ''}</div></section>
        <section class="panel tpace"><h3>${T('Points per minute')}</h3><p class="soft">${T('One bar for each round, the latest on the right.')}</p>${has2.length > 1 ? `<div class="seg small">${[['all', 'Everything'], ['party', 'Party'], ['daily', 'Daily'], ['solo', 'Solo']].filter(([k]) => k === 'all' || has2.includes(k)).map(([k, n]) => btn('kind:' + k, T(n), st.kind === k)).join('')}</div>` : ''}${inKind.length ? knitBars(inKind) : `<p>${T('No rounds of this kind yet')}</p>`}</section>`;
    }
    return `<section class="panel wide head"><div class="bigcat">${Art.cat(Math.max(0, p.cat | 0), mood, 0, p.look || [])}</div><div><p class="huge">${big}</p><p>${a}</p>${b ? `<p class="soft">${b}</p>` : ''}</div>
      <div class="figs">${fig(all.length, T(all.length > 1 ? 'rounds played' : 'round played'))}${fig(all.reduce((s, r) => s + r.w.length, 0).toLocaleString(locale()), T('words found'))}${fig(Math.round(all.reduce((s, r) => s + r.score, 0) / all.length), T('points a round'))}${Core.streak(days, today()) ? fig(Core.streak(days, today()), T('day daily streak')) : ''}</div></section>
      <section class="panel wide"><div class="bar topline"><h3>${T('Points per minute')}</h3>${has2.length > 1 ? `<div class="seg small">${[['all', 'Everything'], ['party', 'Party'], ['daily', 'Daily'], ['solo', 'Solo']].filter(([k]) => k === 'all' || has2.includes(k)).map(([k, n]) => btn('kind:' + k, T(n), st.kind === k)).join('')}</div>` : ''}</div>${inKind.length ? curve(inKind) : `<p>${T('No rounds of this kind yet')}</p>`}</section>`;
  }
  function wordsPage(all) {
    const langs = [...new Set(all.map(langOf))], l = langs.includes(st.lang) ? st.lang : langs.includes(lang) ? lang : langs[0]; if (!ready(l)) return `<p class="loading">${T('Untangling the letters…')}</p>`;
    Core.use(l); const count = new Map(); for (const r of all) if (langOf(r) === l) for (const [w] of r.w) count.set(w, (count.get(w) || 0) + 1);
    const list = [...count.keys()], chip = (w, n = '') => `<button class="n${Math.min(7, w.length)}" data-mean="${safe(w)}">${word(w, l)}${n ? `<i>${n}</i>` : ''}</button>`, rare = list.filter(w => !Core.everyday(w)).sort((a, b) => count.get(a) - count.get(b) || byValue(a, b));
    const often = list.filter(w => count.get(w) > 1).sort((a, b) => count.get(b) - count.get(a) || byValue(a, b)).slice(0, TV ? 6 : 12), letters = [...new Set(list.map(w => w[0]))].sort(), at = letters.includes(st.letter) ? st.letter : '';
    const len = [3, 4, 5, 6, 7, 8].map(k => [k === 8 ? T('8 or more') : T('{0} letters', k), list.filter(w => Math.min(8, w.length) === k).length]), most = Math.max(1, ...len.map(x => x[1]));
    return `<section class="panel sum"><div class="bar"><div><p class="huge">${list.length.toLocaleString(locale())}</p><p>${T(list.length > 1 ? 'different words in the collection' : 'word in the collection')}</p></div>${langs.length > 1 ? `<div class="seg small">${[['en', 'English'], ['fr', 'Français']].map(([k, n]) => btn('lang:' + k, n, k === l)).join('')}</div>` : ''}</div>
        <div class="bars">${len.map(([a, n]) => `<span>${a}</span><span><i style="width:${n / most * 100}%"></i></span><b>${n}</b>`).join('')}</div></section>
      <section class="panel"><h3>${T('The rarest finds')}</h3><p class="soft">${T('Words outside the everyday list. Touch one to see what it means.')}</p><div class="words">${rare.length ? rare.slice(0, TV ? 9 : 16).map(w => chip(w)).join('') : `<p>${T('None yet. They will come!')}</p>`}</div>
        ${often.length ? `<h3 class="next">${T('The favourites')}</h3><div class="words">${often.map(w => chip(w, count.get(w) + ' ×')).join('')}</div>` : ''}</section>
      ${TV ? '' : `<section class="panel wide"><h3>${T('The whole collection')}</h3><div class="abc">${letters.map(c => btn('letter:' + c, c.toUpperCase(), c === at)).join('')}</div>${at ? `<div class="words">${list.filter(w => w[0] === at).sort().map(w => chip(w)).join('')}</div>` : `<p class="soft">${T('Choose a letter.')}</p>`}</section>`}`;
  }

  // The boards both played: the same round of a party, or the same daily puzzle.
  const boardKey = r => r.kind === 'daily' ? 'd' + r.day + langOf(r) : r.kind === 'party' && /^p-/.test(r.id) ? r.id.slice(0, r.id.lastIndexOf('-')) : '';
  function versus(p, q, mine, theirs) {
    const w = [0, 0]; let met = 0;
    for (const t of tables()) { const a = t.players.find(x => key(x.name) === key(p.name)), b = t.players.find(x => key(x.name) === key(q.name)); if (!a || !b) continue; met++; if (a.total !== b.total) w[a.total > b.total ? 0 : 1]++; }
    const mean = l => l.length ? Math.round(l.reduce((s, r) => s + r.score, 0) / l.length) : 0, long = l => { let b = null; for (const r of l) for (const [x] of r.w) if (!b || x.length > b[0].length) b = [x, langOf(r)]; return b; }, uniq = l => new Set(l.flatMap(r => r.w.map(x => langOf(r) + x[0]))).size;
    const [la, lb] = [long(mine), long(theirs)], rows = [[T('Finished ahead'), w[0], w[1]], [T('Points a round'), mean(mine), mean(theirs)], [T('Points a minute'), decimal(pace(mine)), decimal(pace(theirs)), pace(mine), pace(theirs)], [T('Different words'), uniq(mine), uniq(theirs)], [T('Longest word'), la ? word(...la) : '0', lb ? word(...lb) : '0', la?.[0].length || 0, lb?.[0].length || 0]];
    const by = new Map(theirs.map(r => [boardKey(r), r])); let same = 0; const only = [[], []];
    for (const r of mine) { const k = boardKey(r), o = k && by.get(k); if (!o) continue; same++; const a = new Set(r.w.map(x => x[0])), b = new Set(o.w.map(x => x[0])); a.forEach(x => { if (!b.has(x)) only[0].push([x, langOf(r)]); }); b.forEach(x => { if (!a.has(x)) only[1].push([x, langOf(r)]); }); }
    const finds = (who, l) => `<div>${face(who)}<span><b>${T('{0} saw {1}', safe(who.name), plural(l.length, 'word'))}</b><small>${[...new Set([...l].sort((a, b) => byValue(a[0], b[0])).map(x => word(...x)))].slice(0, 5).join(', ')}</small></span></div>`;
    return `<div class="versus"><div class="bar">${face(p, w[0] >= w[1] ? 'love' : 'idle')}<b>${safe(p.name)}</b><em>${T('against')}</em><b>${safe(q.name)}</b>${face(q, w[1] >= w[0] ? 'love' : 'idle')}</div>
      <table>${rows.map(([n, a, b, x = a, y = b]) => `<tr><td class="${x > y ? 'win' : ''}">${a}</td><th>${n}</th><td class="${y > x ? 'win' : ''}">${b}</td></tr>`).join('')}</table>
      ${same ? `<p class="soft">${T('On the {0} you both played, words the other one missed:', plural(same, 'board'))}</p><div class="finds">${finds(p, only[0])}${finds(q, only[1])}</div>` : met ? '' : `<p class="soft">${T('No game together yet.')}</p>`}</div>`;
  }
  function gamesPage(all, p) {
    const parties = tables(), others = people.filter(x => x.key !== p.key).slice(0, TV ? 7 : 12), q = others.find(x => x.key === st.vs), got = q && kept.get(q.key);
    const list = Core.standings(parties).slice(0, 8), last = q && TV ? [] : all.slice(TV ? -3 : st.more ? -60 : -8).reverse();
    return `${others.length ? `<section class="panel ${TV ? '' : 'wide'} duel ${q ? 'with' : ''}"><h3>${T('Compare with')}</h3><div class="faces">${others.map(x => btn('vs:' + x.key, face(x, x.key === st.vs ? 'love' : 'idle') + `<span>${safe(x.name)}</span>`, x.key === st.vs)).join('')}</div>${q ? got ? versus(p, q, all, roundsOf(q)) : `<p>${T('Looking…')}</p>` : `<p class="soft">${T('Choose someone to see you side by side.')}</p>`}</section>` : ''}
      ${parties.length ? `<section class="panel ${TV ? '' : 'wide'} table"><h3>${T('Party table')}</h3><p class="soft">${Store.saves ? T('{0} at home.', plural(parties.length, 'party')) : T('{0} hosted or played by passing this device.', plural(parties.length, 'party'))}</p><table><tr><th>${T('Player')}</th><th>${T('Wins')}</th><th>${T('Played')}</th><th>${T('Average')}</th><th>${T('Best')}</th></tr>${list.map(x => `<tr class="${key(x.name) === key(p.name) ? 'you' : ''}"><td><b>${safe(x.name)}</b> ${Art.crownIcon(Core.winsInARow(parties, x.name))}</td><td>${x.wins}</td><td>${x.played}</td><td>${Math.round(x.points / x.played)}</td><td>${x.best}</td></tr>`).join('')}</table></section>` : ''}
      ${last.length ? `<section class="panel wide past"><h3>${T('Look at a round again')}</h3><div class="pastlist">${last.map(r => { const best = [...r.w].map(w => w[0]).sort(byValue)[0], html = `<span><b>${dateOf(r.t)}</b><small>${T(kinds[r.kind] || 'Solo')}</small></span><em>${best ? word(best, langOf(r)) : ''}</em><strong>${r.score}</strong>`; return has(r) ? btn('see:' + r.id, html) : `<div>${html}</div>`; }).join('')}</div>${!TV && !st.more && all.length > 8 ? `<div class="row">${btn('more:1', T('Show more'), undefined, 'btn line')}</div>` : ''}</section>` : ''}`;
  }

  /* ---------- One round again ---------- */
  function see(id, w) {
    const p = person(), r = roundsOf(p).find(x => x.id === id); if (!r || !has(r)) return;
    if (!ready(langOf(r))) return;
    Core.use(langOf(r)); if (!open) back = scrollY; open = id;
    app.innerHTML = `<div class="stack again"><div class="bar topline"><button class="btn line quiet" data-num="back">${T('Back')}</button><div class="grow"><h2>${plural(r.score, 'point')}</h2><p>${dateOf(r.t)}, ${T(kinds[r.kind] || 'Solo')}, ${plural(r.w.length, 'word')}</p></div></div><div class="two top">${boardAndWords(r.letters, r.size, r.w.map(x => x[0]), null, false, false, r)}</div></div>`;
    opened(); scrollTo(0, 0); if (w) [...app.querySelectorAll('[data-word]')].find(b => b.dataset.word === w)?.click();
  }

  const person = () => TV ? someone(st.who) || people.find(p => p.mine) || people[0] || own() : own();
  const tabs = () => TV ? [['me', 'Progress'], ['cups', 'Trophies'], ['words', 'Words'], ['games', 'Parties']] : [['me', 'Me'], ['words', 'My words'], ['games', 'My parties']];
  function paint() {
    open = null; const p = person(), all = roundsOf(p), parties = tables();
    for (const l of new Set(all.map(langOf))) ready(l); // for the accents
    const none = `<section class="panel wide stack ${TV ? 'tnone' : ''}">${TV ? Art.cat(Math.max(0, p.cat | 0), 'happy', 0, p.look || []) : ''}<h2>${T(TV ? 'No rounds yet' : 'Your numbers start with your first round')}</h2><p>${T('You’ll see your progress, your trophies, all the words you have found and who wins your parties.')}</p><div class="row"><button class="btn hot" data-act="solo-go">${T('Play a round')}</button>${Store.saves && !TV ? `<button class="btn line" data-act="find">${T('Find my results')}</button>` : ''}</div></section>`;
    const page = st.tab === 'games' && (all.length || parties.length) ? gamesPage(all, p) : !all.length ? none : st.tab === 'words' ? wordsPage(all) : st.tab === 'cups' ? TV ? wallTV(trophies(all, p)) : wall(trophies(all, p)) : progress(all, p) + (TV ? '' : wall(trophies(all, p)) + tips(advice(all)));
    app.innerHTML = `<div class="stack stats ${TV ? 'tvp tvs ' : ''}at-${st.tab}"><div class="bar topline"><h1 class="grow">${TV && people.length ? safe(p.name) : T('Statistics')}</h1>${TV ? `<div class="faces ${people.length > 4 ? 'many' : ''}">${people.slice(0, 8).map(x => btn('who:' + x.key, face(x, x.key === p.key ? 'love' : 'idle') + `<span>${safe(x.name)}</span>`, x.key === p.key)).join('')}</div>` : ''}</div>
      <div class="bar"><div class="seg pages">${tabs().map(([k, n]) => btn('tab:' + k, T(n), st.tab === k)).join('')}</div>${TV ? `<button class="btn line quiet" data-go="home">${T('Back')}</button>` : ''}</div><div class="charts">${page}</div>${TV ? '' : saved()}</div>`;
  }
  let turn = 0;
  // Draws what is known at once, then again once the home server has answered.
  async function show(fresh) {
    if (fresh) { st.tab = TV ? 'me' : st.tab; st.vs = st.letter = st.more = ''; looked = 0; kept.clear(); open = null; }
    if (open) return;
    const now = ++turn, first = TV && Store.saves && !people.length;
    if (first) app.innerHTML = `<div class="stack center stats"><p>${T('Gathering everyone’s results…')}</p></div>`; else paint();
    if (!Store.saves) return;
    try {
      const had = people.length, p0 = kept.size; await findPeople(); if (now !== turn || !here() || open) return;
      const p = person(), q = st.tab === 'games' && people.find(x => x.key === st.vs);
      if (TV && !kept.has(p.key)) await fetchFor(p); if (q) await fetchFor(q);
      if (now !== turn || !here() || open) return;
      if (first || had !== people.length || p0 !== kept.size) paint();
    } catch { if (now === turn && here() && !open && first) paint(); }
  }
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-num]'); if (!b) return; const [k, ...rest] = b.dataset.num.split(':'), v = rest.join(':');
    if (k === 'back') { const y = back; paint(); return scrollTo(0, y); }
    if (k === 'see') { const [, id, w] = b.dataset.num.match(/^see:([\w-]+)(?::(.+))?$/); return see(id, w); }
    if (k === 'tab') { st.tab = v; show(); return scrollTo(0, 0); }
    if (k === 'who') { st.who = v; st.vs = st.vs === v ? '' : st.vs; return show(); }
    st[k] = k === 'vs' && st.vs === v || k === 'letter' && st.letter === v ? '' : v; show();
  });
  return { show, back: () => { if (!open) return false; paint(); return true; } };
};
