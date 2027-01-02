// The household, from the results kept on the home server: this week's ranking, the records, who beats whom, and today's
// puzzle compared between those who have played it.
const Family = ({ app, words, byValue, tables, today, crowns }) => {
  const key = s => String(s || '').trim().toLowerCase(), safe = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const face = (p, m = 'happy') => Art.head(Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), m, (p.look || []).map(x => x | 0));
  // The week starts on Monday, by this device's clock.
  const monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d; };
  const load = () => Store.family(monday(), today(), lang);

  // Who finished ahead of whom, in the parties both played.
  function rivals(all) {
    const pair = new Map();
    for (const t of all) for (let i = 0; i < t.players.length; i++) for (let j = i + 1; j < t.players.length; j++) {
      const [a, b] = [t.players[i], t.players[j]].sort((x, y) => key(x.name) < key(y.name) ? -1 : 1), k = key(a.name) + '|' + key(b.name); if (key(a.name) === key(b.name)) continue;
      const p = pair.get(k) || { a: a.name, b: b.name, wins: [0, 0], played: 0 }; p.played++; p.a = a.name; p.b = b.name;
      if (a.total !== b.total) p.wins[a.total > b.total ? 0 : 1]++;
      pair.set(k, p);
    }
    return [...pair.values()].sort((x, y) => y.played - x.played || Math.abs(x.wins[0] - x.wins[1]) - Math.abs(y.wins[0] - y.wins[1]));
  }
  const person = (list, name) => list.find(p => key(p.name) === key(name)) || { name, cat: 0, look: [] };

  const tick = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2fa577" stroke="#fff6e6" stroke-width="2"/><path d="M7 12.500l3.500 3.500 6.500-7.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* ---------- The page: what there is to show (hearth.js draws it) ---------- */
  const place = n => lang === 'fr' ? n + (n === 1 ? 'er' : 'e') : n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
  // Somebody as the drawing takes them.
  const who = p => ({ name: String(p.name ?? ''), cat: Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), look: (p.look || []).map(x => x | 0) });
  let page = 0;
  // d: what the server has, or nothing when it can't be reached.
  function houseOf(d) {
    const title = T('The household'), tv = !!Net.tv, me = who(Local.get('me', {})), m = { kind: 'house', tv, tab: page, title, back: !tv && $('#tabs').hidden ? T('Back') : '', away: null, none: null, pet: me };
    if (!d) return { ...m, back: '', away: { say: T('The results at home can’t be reached. Check that you are on the home Wi-Fi.'), go: T('Try again') } };
    if (!d.players.length) return { ...m, none: T('No results yet. Play a round and it will show here.'), pet: { cat: 0, look: [] } };
    const all = tables(), week = [...d.players].filter(p => p.week).sort((a, b) => b.week - a.week), top = Math.max(1, ...week.map(p => p.week)), won = Core.standings(all);
    const rank = p => 1 + week.filter(q => q.week > p.week).length, label = p => week.filter(q => q.week === p.week).length > 1 ? T('{0}, tied', place(rank(p))) : place(rank(p));
    const players = week.slice(0, 10).map(p => ({ ...who(p), rank: rank(p), place: place(rank(p)), label: label(p), points: amount(p.week), aria: plural(p.week, 'point'), words: plural(p.weekWords, 'word'), share: +(p.week / top).toFixed(3), colour: Art.at(p.cat).scarf }));
    // Who beats whom: the TV keeps to those where somebody has won.
    const side = p => ({ ...who(p), colour: Art.at(p.cat).scarf }), met = rivals(all), duels = (tv ? met.filter(x => x.wins[0] + x.wins[1]).slice(0, 3) : met.slice(0, 4)).map(x => { const [a, b] = x.wins; return { a: side({ ...person(d.players, x.a), name: x.a }), b: side({ ...person(d.players, x.b), name: x.b }), wins: [amount(a), amount(b)], share: a + b ? +(a / (a + b)).toFixed(3) : .5 }; });
    const best = (f, ok = v => v > 0) => { const p = [...d.players].sort((a, b) => f(b) - f(a))[0]; return p && ok(f(p)) ? p : null; }, records = [];
    const record = (name, p, big, small = '', team) => { if (p) records.push({ title: T(name), big, name: team ? team.map(x => x.name).join(', ') : String(p.name), small: small || '', faces: (team || [p]).map(who) }); };
    const longest = best(p => p.longest.length), score = best(p => p.best), most = best(p => p.most), words = best(p => p.words), champ = won.find(p => p.wins), co = Coop.best(), runs = d.players.map(p => [crowns(p.name), p]).sort((a, b) => b[0] - a[0])[0];
    record('Longest word', longest, longest && Core.show(longest.longest, longest.lang), longest && T('{0} letters', longest.longest.length));
    record('Best round', score, score && plural(score.best, 'point')); record('Most words in a round', most, most && plural(most.most, 'word')); record('Words in all', words, words && amount(words.words));
    if (champ) record('Parties won', person(d.players, champ.name), amount(champ.wins), T('out of {0}', champ.played));
    if (co) { const team = co.players?.length ? co.players.slice(0, 4).map(n => person(d.players, n)) : null; record('Furthest together', person(d.players, co.players?.[0]), plural(co.level, 'level'), '', team); }
    if (runs?.[0] > 1) record('Crown right now', runs[1], T('{0} wins in a row', runs[0]));
    // Today's puzzle. The TV has today and yesterday in the same rows: until everyone has played, a tick or "not yet" holds the place of today's score.
    const waiting = d.players.filter(p => !d.daily.some(x => key(x.name) === key(p.name)));
    const rows = (list, open) => list.slice(0, 5).map(p => { const at = open ? 1 + list.filter(q => q.score > p.score).length : 0; return { ...who(p), place: at || 0, score: open ? amount(p.score) : null, on: open || !!p.on, wait: open || p.on ? '' : T('not yet'), mood: at === 1 ? 'love' : p.on ? 'happy' : 'idle' }; });
    let today = { title: T('Today’s puzzle'), rows: [], none: '', lines: [] }, yesterday = null;
    if (tv) {
      const now = d.open ? d.daily : [...d.daily.map(p => ({ ...p, on: true })), ...waiting.filter(p => p.lately).sort((a, b) => String(a.name).localeCompare(String(b.name)))], old = d.before || [];
      today.rows = rows(now, d.open); today.none = T('Nobody has played it yet.'); yesterday = { title: T('Yesterday'), rows: rows(old, true), none: T('Nobody played it.') };
    } else if (d.open) {
      today.rows = d.daily.slice(0, 5).map((p, i) => ({ ...who(p), score: amount(p.score), mood: i ? 'idle' : 'love' })); if (waiting.length) today.lines = [[T('Still to play: {0}.', waiting.slice(0, 6).map(p => p.name).join(', ')), true]];
    } else today.lines = d.daily.length ? [[T('Already played: {0}.', d.daily.map(p => p.name).join(', ')), false], [T('The scores show once you have played it on your own device.'), true]] : [[T('Nobody has played it yet.'), false]];
    return { ...m, tabs: [T('This week'), T('House records')], week: { title: T('This week'), say: T('Points from every round since Monday.'), line: week.length ? T('This week, {0} rounds together', week.reduce((n, p) => n + p.weekRounds, 0)) : T('Nobody has played yet this week.'), none: T('Nobody has played yet this week.'), pet: who(d.players[0]), players },
      beats: { title: T('Who beats whom'), none: T('Play a party together to fill this in.'), to: T('{0} to {1}', '', '').trim(), duels }, records: { title: T('House records'), list: records }, today, yesterday };
  }
  // The invisible page under the drawing: the real buttons, and what a screen reader tells.
  function housePage(m, size, high) {
    const btn = (attr, at, text, on) => `<button ${attr} data-at="${at}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${safe(text)}</button>`;
    const part = (title, lines) => `<h2>${safe(title)}</h2><ul>${lines.map(l => `<li>${safe(l)}</li>`).join('')}</ul>`, someone = p => [p.place || '', p.name, p.score ?? (p.wait || '✓')].filter(Boolean).join(' ');
    let told = '', tabs = '';
    if (m.away) told = `<p>${safe(m.away.say)}</p>${btn('data-act="family"', 'again', m.away.go)}`;
    else if (m.none) told = `<p>${safe(m.none)}</p>`;
    else {
      const w = m.week, t = m.today, y = m.yesterday;
      tabs = m.tv ? `<div class="pages" role="group" aria-label="${safe(m.title)}">${m.tabs.map((x, i) => btn(`data-page="${i}"`, 'tab' + i, x, m.tab === i)).join('')}</div>` : '';
      const ranked = part(w.title, [m.tv ? w.say : w.line, ...(w.players.length ? w.players.slice(0, m.tv ? 8 : 10).map(p => `${p.label} ${p.name}, ${p.aria}`) : [w.none])]), beats = part(m.beats.title, m.beats.duels.length ? m.beats.duels.map(d => `${d.a.name} ${d.wins[0]} – ${d.wins[1]} ${d.b.name}`) : [m.beats.none]);
      const records = part(m.records.title, m.records.list.map(r => `${r.title}: ${r.big}, ${r.name}${r.small ? ', ' + r.small : ''}`)), daily = part(t.title, [...(t.rows.length ? t.rows.map(someone) : m.tv ? [t.none] : []), ...t.lines.map(l => l[0])]) + (y ? part(y.title, y.rows.length ? y.rows.map(someone) : [y.none]) : '');
      told = m.tv ? `<div class="in0"${m.tab ? ' hidden' : ''}>${ranked + beats}</div><div class="in1"${m.tab ? '' : ' hidden'}>${records + daily}</div>` : ranked + records + daily + beats;
    }
    const inside = (m.back ? btn('data-go="home"', 'back', m.back) : '') + told;
    return `<div class="hall porch house drawnlong${m.tv ? ` tvh page${m.tab}` : ''}"><h1>${safe(m.title)}</h1>${tabs}${m.tv ? inside : `<div class="scroller" style="${size}"><div style="height:${high}">${inside}</div></div>`}</div>`;
  }
  // Another tab: the buttons stay, so the remote does not lose its place.
  app.addEventListener('click', e => { const b = e.target.closest('.house [data-page]'); if (!b) return; page = +b.dataset.page; const h = b.closest('.house'); h.classList.toggle('page0', !page); h.classList.toggle('page1', !!page); h.querySelectorAll('[data-page]').forEach(x => x.setAttribute('aria-pressed', x === b)); h.querySelectorAll('.in0, .in1').forEach(x => { x.hidden = !x.matches('.in' + page); }); porchAgain(); });
  let timer = null, last = null, shown = '';
  // The page is put there again only when there is something new, and stays where it was scrolled to.
  function paint() {
    const model = () => houseOf(last), m = model(), as = JSON.stringify([{ ...m, tab: 0 }, lang]), had = $('.hall.house', app); if (had && shown === as) return; shown = as;
    const at = $('.scroller', had || app), top = had && at ? at.scrollTop : 0, high = had && at ? at.firstElementChild.style.height : '', size = had && at ? at.style.cssText : '', e = had?.contains(document.activeElement) && document.activeElement.dataset.at;
    hallPage(() => { app.innerHTML = housePage(m, size, high); const to = $('.house .scroller', app); if (to) to.scrollTop = top; if (e) $(`.house [data-at="${e}"]`, app)?.focus({ preventScroll: true }); }, model);
  }
  async function show(here) {
    clearTimeout(timer); let d = null;
    try { await Store.sync(); d = await load(); } catch {}
    if (!here()) return;
    last = d; paint();
    timer = setTimeout(() => { if (here()) show(here); }, 45000);
  }

  // Under the results of today's puzzle: the others' scores, and the words they saw that this player missed.
  // Gives back { rows, others }: the standing, and what the others found on the same board (a piece of page), or null. still: whether anyone waits for it.
  async function todayOf(r, still) {
    let d = null;
    for (let i = 0; i < 3 && !d?.open; i++) { try { await Store.sync(); d = await Store.family(monday(), r.day, r.lang === 'fr' ? 'fr' : 'en'); } catch {} if (!d?.open) await new Promise(f => setTimeout(f, 900)); if (!still()) return null; }
    if (!d?.open) return null;
    const mine = new Set(r.w.map(w => w[0])), me = key(Local.get('me', {}).name), others = d.daily.filter(p => key(p.name) !== me), seen = new Map();
    others.forEach(p => p.words.forEach(w => { if (!mine.has(w) && Core.has(w) && Core.pathFor(r.letters, r.size, w)) seen.set(w, [...(seen.get(w) || []), p.name]); }));
    const list = [...seen.keys()].sort(byValue).slice(0, 24), only = [...mine].filter(w => !others.some(p => p.words.includes(w)));
    const played = new Set(d.daily.map(p => key(p.name))), wait = household(d).filter(p => !played.has(key(p.name)) && key(p.name) !== me).slice(0, 8);
    const row = p => ({ name: String(p.name), cat: Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), look: (p.look || []).map(x => x | 0) });
    return { rows: others.length || wait.length ? [...d.daily.map(p => { const place = d.daily.findIndex(x => x.score === p.score) + 1; return { ...row(p), place, score: p.score, win: Shop.forPlace(place, d.daily.length), me: key(p.name) === me }; }), ...wait.map(row)] : [],
      others: others.length ? `<div class="panel stack"><h3>${T('The household on the same board')}</h3><p>${T('{0} that only you found.', plural(only.length, 'word'))}</p>${list.length ? `<h3>${T('Words the others saw')}</h3><div class="words">${words(list, null, false, false)}</div>` : ''}</div>` : '' };
  }
  // Those seen most lately first.
  const household = d => d.players.filter(p => key(p.name)).sort((a, b) => (b.at || 0) - (a.at || 0));
  // Before today's puzzle: who has played it. The scores stay secret until this player has played too.
  async function waiting(say) {
    let d = null; const at = () => app.querySelector('.daywho');
    try { d = await load(); } catch {} if (!d || !at()) return;
    const mine = Local.get('me', {}), me = key(mine.name), played = new Set(d.daily.map(p => key(p.name))), named = household(d).filter(p => key(p.name) !== me);
    const others = [...named.filter(p => played.has(key(p.name))), ...named.filter(p => !played.has(key(p.name)))].slice(0, 7), n = others.length + 1; say(n < 2); if (n < 2) return;
    at().innerHTML = `<ul style="--n:${n > 4 ? Math.ceil(n / 2) : n}">${others.map(p => { const on = played.has(key(p.name)); return `<li class="${on ? 'ok' : 'wait'} ${n > 6 && String(p.name).length > 9 ? 'long' : ''}"><span>${face(p, on ? 'happy' : 'idle')}${on ? tick : ''}</span><b>${safe(p.name)}</b><small>${on ? T('has played') : T('not yet')}</small></li>`; }).join('')}<li><span>${face(mine)}</span><b>${T('You')}</b><small>${T('your turn')}</small></li></ul>`; at().hidden = false;
  }
  return { show, waiting, today: todayOf };
};
