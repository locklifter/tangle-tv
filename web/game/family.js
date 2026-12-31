// The household, from the results kept on the home server: this week's ranking, the records, who beats whom, and today's
// puzzle compared between those who have played it.
const Family = ({ app, words, word, byValue, tables, today, crowns }) => {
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

  let page = 0;
  function draw(d) {
    const all = tables(), week = [...d.players].filter(p => p.week).sort((a, b) => b.week - a.week), top = Math.max(1, ...week.map(p => p.week)), won = Core.standings(all);
    const best = (f, ok = v => v > 0) => { const p = [...d.players].sort((a, b) => f(b) - f(a))[0]; return p && ok(f(p)) ? p : null; };
    const record = (title, p, big, small = '') => !p ? '' : !Net.tv ? `<li>${T(title)}<b>${big}</b><span class="by">${face(p, 'happy')}${safe(p.name)}</span>${small ? `<small>${small}</small>` : ''}</li>` : `<li>${face(p, 'love')}<span><small>${T(title)}</small><b>${big}</b><i>${safe(p.name)}${small ? ', ' + small : ''}</i></span></li>`;
    const long = best(p => p.longest.length), score = best(p => p.best), most = best(p => p.most), words = best(p => p.words), champ = won.find(p => p.wins);
    const runs = d.players.map(p => [crowns(p.name), p]).sort((a, b) => b[0] - a[0])[0];
    const waiting = d.players.filter(p => !d.daily.some(x => key(x.name) === key(p.name))), duels = rivals(all).slice(0, 4);
    const records = () => `${record('Longest word', long, long && word(long.longest, long.lang), long && T('{0} letters', long.longest.length))}${record('Best round', score, score && plural(score.best, 'point'))}${record('Most words in a round', most, most && plural(most.most, 'word'))}${record('Words in all', words, words && words.words.toLocaleString(locale()))}${champ ? record('Parties won', person(d.players, champ.name), champ.wins, T('out of {0}', champ.played)) : ''}${Coop.best() ? record('Furthest together', { ...person(d.players, Coop.best().players?.[0]), name: (Coop.best().players || []).slice(0, 4).join(', ') }, plural(Coop.best().level, 'level')) : ''}${runs?.[0] > 1 ? record('Crown right now', runs[1], T('{0} wins in a row', runs[0])) : ''}`;
    const beats = () => `<section class="panel"><h3>${T('Who beats whom')}</h3>${duels.length ? `<ul class="duels">${duels.map(x => { const [a, b] = [person(d.players, x.a), person(d.players, x.b)], n = x.wins[0] + x.wins[1]; return `<li>${face(a, x.wins[0] >= x.wins[1] ? 'happy' : 'sad')}<span><b>${safe(x.a)}</b><b>${x.wins[0]} – ${x.wins[1]}</b><b>${safe(x.b)}</b><i style="--p:${n ? (x.wins[0] / n).toFixed(3) : .5};--a:${Art.at(a.cat).scarf};--b:${Art.at(b.cat).scarf}"></i></span>${face(b, x.wins[1] >= x.wins[0] ? 'happy' : 'sad')}</li>`; }).join('')}</ul>` : `<p class="soft">${T('Play a party together to fill this in.')}</p>`}</section>`;
    const daily = () => `<section class="panel"><h3>${T('Today’s puzzle')}</h3>${d.open ? `<ol class="mini">${d.daily.slice(0, 5).map((p, i) => `<li><em>${i + 1}</em>${face(p, i ? 'idle' : 'love')}<b>${safe(p.name)}</b><strong>${p.score}</strong></li>`).join('')}</ol>` : `<p>${d.daily.length ? T('Already played: {0}.', d.daily.map(p => safe(p.name)).join(', ')) : T('Nobody has played it yet.')}</p>${d.daily.length ? `<p class="soft">${T('The scores show once you have played it on your own device.')}</p>` : ''}`}${d.open && waiting.length ? `<p class="soft">${T('Still to play: {0}.', waiting.slice(0, 6).map(p => safe(p.name)).join(', '))}</p>` : ''}</section>`;
    if (!Net.tv && d.players.length) return `<div class="house home2"><div class="bar"><h1>${T('The household')}</h1><button class="btn hot" data-go="home">${T('Back')}</button></div>
      <p class="wk">${week.length ? T('This week, {0} rounds together', week.reduce((n, p) => n + p.weekRounds, 0)) : T('Nobody has played yet this week.')}</p>
      ${week.length ? `<div class="steps">${[1, 0, 2].filter(i => week[i]).map(i => { const p = week[i]; return `<div class="p${i + 1}">${Art.cat(Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), i ? 'happy' : 'love', i ? 0 : 4, (p.look || []).map(x => x | 0))}<div class="pd"><b>${p.week}</b><small>${safe(p.name)}</small>${i ? '' : `<i>${plural(p.weekWords, 'word')}</i>`}</div></div>`; }).join('')}</div>` : ''}
      ${week.length > 3 ? `<section class="panel league restweek"><ol>${week.slice(3, 10).map((p, i) => `<li><em>${i + 4}</em>${face(p, 'idle')}<span><b>${safe(p.name)}</b><i style="--p:${(p.week / top).toFixed(3)};--c:${Art.at(p.cat).scarf}"></i></span><strong>${p.week}</strong></li>`).join('')}</ol></section>` : ''}
      <ul class="frames">${records()}</ul><div class="stack">${daily()}${beats()}</div></div>`;
    return `<div class="house page${page}"><div class="bar"><h1 class="grow">${T('The household')}</h1>${Net.tv && d.players.length ? `<div class="seg pages"><button data-page="0" aria-pressed="${!page}">${T('This week')}</button><button data-page="1" aria-pressed="${!!page}">${T('House records')}</button></div>` : ''}<button class="btn hot" data-go="home">${T('Back')}</button></div>
      ${d.players.length ? `<div class="houserow"><section class="panel league"><h3>${T('This week')}</h3><p class="soft">${T('Points from every round since Monday.')}</p>${week.length ? `<ol>${week.slice(0, 8).map((p, i) => `<li class="${i ? '' : 'first'}"><em>${i + 1}</em>${face(p, i ? 'idle' : 'love')}<span><b>${safe(p.name)}</b><small>${plural(p.weekRounds, 'round')}, ${plural(p.weekWords, 'word')}</small><i style="--p:${(p.week / top).toFixed(3)};--c:${Art.at(p.cat).scarf}"></i></span><strong>${p.week}</strong></li>`).join('')}</ol>` : `<p>${T('Nobody has played yet this week.')}</p>`}</section>
      <section class="panel"><h3>${T('House records')}</h3><ul class="records">${records()}</ul></section>
      <div class="stack">${beats()}
      ${daily()}</div></div>`
      : `<div class="panel"><p>${T('No results yet. Play a round and it will show here.')}</p></div>`}</div>`;
  }
  app.addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (!b) return; page = +b.dataset.page; const h = b.closest('.house'); h.className = 'house page' + page; h.querySelectorAll('[data-page]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  let timer = null;
  async function show(here) {
    clearTimeout(timer); let html = '';
    try { await Store.sync(); html = draw(await load()); } catch { html = `<div class="stack center"><h1>${T('The household')}</h1><p>${T('The results at home can’t be reached. Check that you are on the home Wi-Fi.')}</p><div class="row"><button class="btn hot" data-act="family">${T('Try again')}</button><button class="btn line" data-go="home">${T('Back')}</button></div></div>`; }
    if (!here()) return;
    if (app.dataset.house !== html || !app.querySelector('.house')) { app.dataset.house = html; app.innerHTML = html; }
    timer = setTimeout(() => { if (here()) show(here); }, 45000);
  }

  // Under the results of today's puzzle: the others' scores, and the words they saw that this player missed.
  async function todayBox(r) {
    const at = () => app.querySelector('#famday'); if (!at()) return;
    let d = null;
    for (let i = 0; i < 3 && !d?.open; i++) { try { await Store.sync(); d = await Store.family(monday(), r.day, r.lang === 'fr' ? 'fr' : 'en'); } catch {} if (!d?.open) await new Promise(f => setTimeout(f, 900)); if (!at()) return; }
    if (!d?.open || !at()) return;
    const mine = new Set(r.w.map(w => w[0])), me = key(Local.get('me', {}).name), others = d.daily.filter(p => key(p.name) !== me), seen = new Map();
    others.forEach(p => p.words.forEach(w => { if (!mine.has(w) && Core.has(w) && Core.pathFor(r.letters, r.size, w)) seen.set(w, [...(seen.get(w) || []), p.name]); }));
    const list = [...seen.keys()].sort(byValue).slice(0, 24), only = [...mine].filter(w => !others.some(p => p.words.includes(w))), top = Math.max(1, ...d.daily.map(p => p.score));
    at().innerHTML = `<div class="panel stack today"><h3>${T('The household on the same board')}</h3><ol>${d.daily.map((p, i) => `<li class="${key(p.name) === me ? 'me' : ''}"><em>${d.daily.findIndex(x => x.score === p.score) + 1}</em>${face(p, i ? 'idle' : 'love')}<span><b>${safe(p.name)}</b><small>${plural(p.words.length, 'word')}</small><i style="--p:${(p.score / top).toFixed(3)};--c:${Art.at(p.cat).scarf}"></i></span><strong>${p.score}</strong><u class="win">${Art.button()}+${Shop.forPlace(d.daily.findIndex(x => x.score === p.score) + 1, d.daily.length)}</u></li>`).join('')}</ol><p class="soft">${T('The buttons are given tomorrow, by place at the end of the day.')}</p>
      ${!others.length ? `<p class="soft">${T('You are the first today. The others will show here once they have played.')}</p>` : `<p>${T('{0} that only you found.', plural(only.length, 'word'))}</p>${list.length ? `<h3>${T('Words the others saw')}</h3><div class="words">${words(list, null, false, false)}</div>` : ''}`}</div>`;
  }
  return { show, today: todayBox };
};
