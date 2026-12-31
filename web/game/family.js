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

  const tick = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2fa577" stroke="#fff6e6" stroke-width="2"/><path d="M7 12.500l3.500 3.500 6.500-7.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let page = 0;
  // The TV: a podium of thread spools, the others in small, and tug-of-war bars for who beats whom.
  const place = n => lang === 'fr' ? n + (n === 1 ? 'er' : 'e') : n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
  const fit = (text, size, room) => `font-size:calc(${Math.max(11, Math.min(size, room / String(text).length)).toFixed(1)}*var(--u))`;
  const cat = (p, m) => Art.cat(Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), m, 0, (p.look || []).map(x => x | 0));
  function podium(week) {
    const rank = p => 1 + week.filter(q => q.week > p.week).length, label = p => week.filter(q => q.week === p.week).length > 1 ? T('{0}, tied', place(rank(p))) : place(rank(p)), rest = week.slice(3, 8);
    return `<div class="tpod rows${Math.ceil(rest.length / 3)}">${week.slice(0, 3).map(p => { const r = Math.min(3, rank(p)); return `<div class="p${r}"><span class="rk">${label(p)}</span>${cat(p, r === 1 ? 'love' : 'idle')}<div class="sp"><div class="linen"><b style="--n:${wide(p.week)}" aria-label="${plural(p.week, 'point')}">${amount(p.week)}</b><em style="${fit(p.name, 20, 226)}">${safe(p.name)}</em></div></div></div>`; }).join('')}</div>
      ${rest.length ? `<ul class="trest">${rest.map(p => `<li><em>${place(rank(p))}</em>${face(p, 'idle')}<span><b style="${fit(p.name, 15, 134)}">${safe(p.name)}</b><small>${plural(p.week, 'point')}</small></span></li>`).join('')}</ul>` : ''}`;
  }
  function tugs(list, all) {
    return list.map(x => { const [a, b] = [person(all, x.a), person(all, x.b)], [m, n] = x.wins, at = Math.max(12, Math.min(88, m / (m + n) * 100)).toFixed(1), mood = (me, you) => me > you ? 'happy' : me < you ? 'sad' : 'idle';
      return `<div class="tduel">${face(a, mood(m, n))}<div><p><b style="${fit(x.a, 16, 135)}">${safe(x.a)}</b><b style="${fit(x.b, 16, 135)}">${safe(x.b)}</b></p><div class="tug" style="--at:${at}%;--a:${Art.at(a.cat).scarf};--b:${Art.at(b.cat).scarf}"><i></i><i></i><span>${Art.ball()}</span></div><p class="sc">${T('{0} to {1}', `<b class="${m > n ? 'win' : ''}">${amount(m)}</b>`, `<b class="${n > m ? 'win' : ''}">${n}</b>`)}</p></div>${face(b, mood(n, m))}</div>`; }).join('');
  }
  function draw(d) {
    const all = tables(), week = [...d.players].filter(p => p.week).sort((a, b) => b.week - a.week), top = Math.max(1, ...week.map(p => p.week)), won = Core.standings(all);
    const best = (f, ok = v => v > 0) => { const p = [...d.players].sort((a, b) => f(b) - f(a))[0]; return p && ok(f(p)) ? p : null; };
    const team = (p, m) => (p.team || [p]).map(x => face(x, m)).join(''), record = (title, p, big, small = '') => !p ? '' : !Net.tv ? `<li>${T(title)}<b>${big}</b><span class="by n${p.team?.length || 1}">${team(p, 'happy')}${safe(p.name)}</span>${small ? `<small>${small}</small>` : ''}</li>` : `<li>${p.team?.length > 1 ? `<div class="pals n${p.team.length}">${team(p, 'love')}</div>` : team(p, 'love')}<span><small>${T(title)}</small><b>${big}</b><i>${safe(p.name)}${small ? ', ' + small : ''}</i></span></li>`;
    const long = best(p => p.longest.length), score = best(p => p.best), most = best(p => p.most), words = best(p => p.words), champ = won.find(p => p.wins);
    const runs = d.players.map(p => [crowns(p.name), p]).sort((a, b) => b[0] - a[0])[0];
    const waiting = d.players.filter(p => !d.daily.some(x => key(x.name) === key(p.name))), duels = rivals(all).slice(0, 4);
    const records = () => `${record('Longest word', long, long && word(long.longest, long.lang), long && T('{0} letters', long.longest.length))}${record('Best round', score, score && plural(score.best, 'point'))}${record('Most words in a round', most, most && plural(most.most, 'word'))}${record('Words in all', words, words && amount(words.words))}${champ ? record('Parties won', person(d.players, champ.name), amount(champ.wins), T('out of {0}', champ.played)) : ''}${Coop.best() ? record('Furthest together', { ...person(d.players, Coop.best().players?.[0]), team: Coop.best().players?.length ? Coop.best().players.slice(0, 4).map(n => person(d.players, n)) : null, name: (Coop.best().players || []).slice(0, 4).join(', ') }, plural(Coop.best().level, 'level')) : ''}${runs?.[0] > 1 ? record('Crown right now', runs[1], T('{0} wins in a row', runs[0])) : ''}`;
    const beats = () => `<section class="panel"><h3>${T('Who beats whom')}</h3>${duels.length ? `<ul class="duels">${duels.map(x => { const [a, b] = [person(d.players, x.a), person(d.players, x.b)], n = x.wins[0] + x.wins[1]; return `<li>${face(a, x.wins[0] >= x.wins[1] ? 'happy' : 'sad')}<span><b>${safe(x.a)}</b><b>${amount(x.wins[0])} – ${amount(x.wins[1])}</b><b>${safe(x.b)}</b><i style="--p:${n ? (x.wins[0] / n).toFixed(3) : .5};--a:${Art.at(a.cat).scarf};--b:${Art.at(b.cat).scarf}"></i></span>${face(b, x.wins[1] >= x.wins[0] ? 'happy' : 'sad')}</li>`; }).join('')}</ul>` : `<p class="soft">${T('Play a party together to fill this in.')}</p>`}</section>`;
    const daily = () => `<section class="panel"><h3>${T('Today’s puzzle')}</h3>${d.open ? `<ol class="mini">${d.daily.slice(0, 5).map((p, i) => `<li><em>${i + 1}</em>${face(p, i ? 'idle' : 'love')}<b>${safe(p.name)}</b><strong>${p.score}</strong></li>`).join('')}</ol>` : `<p>${d.daily.length ? T('Already played: {0}.', d.daily.map(p => safe(p.name)).join(', ')) : T('Nobody has played it yet.')}</p>${d.daily.length ? `<p class="soft">${T('The scores show once you have played it on your own device.')}</p>` : ''}`}${d.open && waiting.length ? `<p class="soft">${T('Still to play: {0}.', waiting.slice(0, 6).map(p => safe(p.name)).join(', '))}</p>` : ''}</section>`;
    // The TV: today and yesterday in the same rows. Until everyone has played, a tick or a dash holds the place of today's score.
    const tvDaily = () => {
      const rows = (list, open) => list.slice(0, 5).map(p => { const at = open ? 1 + list.filter(q => q.score > p.score).length : 0; return `<li class="${open || p.on ? '' : 'wait'}"><em>${at || ''}</em>${face(p, at === 1 ? 'love' : p.on ? 'happy' : 'idle')}<b style="${fit(p.name, 17, open || p.on ? 195 : 145)}">${safe(p.name)}</b>${open ? `<strong>${amount(p.score)}</strong>` : p.on ? tick : `<small>${T('not yet')}</small>`}</li>`; }).join('');
      const now = d.open ? d.daily : [...d.daily.map(p => ({ ...p, on: true })), ...waiting.filter(p => p.lately).sort((a, b) => a.name.localeCompare(b.name))], old = d.before || [];
      return `<section class="panel tdays" style="--n:${Math.max(3, Math.min(5, now.length)) + Math.max(3, Math.min(5, old.length))}"><h3>${T('Today’s puzzle')}</h3>${now.length ? `<ol>${rows(now, d.open)}</ol>` : `<p>${T('Nobody has played it yet.')}</p>`}<h3>${T('Yesterday')}</h3>${old.length ? `<ol>${rows(old, true)}</ol>` : `<p>${T('Nobody played it.')}</p>`}</section>`;
    };
    if (!Net.tv && d.players.length) return `<div class="house home2"><div class="bar"><h1>${T('The household')}</h1><button class="btn hot" data-go="home">${T('Back')}</button></div>
      <p class="wk">${week.length ? T('This week, {0} rounds together', week.reduce((n, p) => n + p.weekRounds, 0)) : T('Nobody has played yet this week.')}</p>
      ${week.length ? `<div class="steps">${[1, 0, 2].filter(i => week[i]).map(i => { const p = week[i]; return `<div class="p${i + 1}">${Art.cat(Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), i ? 'happy' : 'love', i ? 0 : 4, (p.look || []).map(x => x | 0))}<div class="pd"><div class="linen"><b style="--n:${wide(p.week)}" aria-label="${plural(p.week, 'point')}">${amount(p.week)}</b><small style="--n:${p.name.length}">${safe(p.name)}</small>${i ? '' : `<i>${plural(p.weekWords, 'word')}</i>`}</div></div></div>`; }).join('')}</div>` : ''}
      ${week.length > 3 ? `<section class="panel league restweek"><ol>${week.slice(3, 10).map((p, i) => `<li><em>${i + 4}</em>${face(p, 'idle')}<span><b>${safe(p.name)}</b><i style="--p:${(p.week / top).toFixed(3)};--c:${Art.at(p.cat).scarf}"></i></span><strong>${amount(p.week)}</strong></li>`).join('')}</ol></section>` : ''}
      <ul class="frames">${records()}</ul><div class="stack">${daily()}${beats()}</div></div>`;
    if (!d.players.length) return Net.tv ? `<div class="house tvp tvh"><div class="bar"><h1 class="grow">${T('The household')}</h1></div><section class="panel tnone">${cat({ cat: 0 }, 'happy')}<p>${T('No results yet. Play a round and it will show here.')}</p></section></div>`
      : `<div class="house page0"><div class="bar"><h1 class="grow">${T('The household')}</h1><button class="btn hot" data-go="home">${T('Back')}</button></div>
      <div class="panel"><p>${T('No results yet. Play a round and it will show here.')}</p></div></div>`;
    const met = rivals(all).filter(x => x.wins[0] + x.wins[1]).slice(0, 3);
    return `<div class="house tvp tvh page${page}"><div class="bar"><h1 class="grow">${T('The household')}</h1><div class="seg pages"><button data-page="0" aria-pressed="${!page}">${T('This week')}</button><button data-page="1" aria-pressed="${!!page}">${T('House records')}</button></div></div>
      <div class="tside in0"><section class="panel"><h3>${T('This week')}</h3><p class="soft">${T('Points from every round since Monday.')}</p>${week.length ? podium(week) : `<div class="tnone">${cat(d.players[0], 'idle')}<p>${T('Nobody has played yet this week.')}</p></div>`}</section>
        <section class="panel"><h3>${T('Who beats whom')}</h3>${met.length ? tugs(met, d.players) : `<div class="tnone"><svg viewBox="-9 -8.500 117 117">${Art.ball()}</svg><p>${T('Play a party together to fill this in.')}</p></div>`}</section></div>
      <div class="tside in1"><section class="panel"><h3>${T('House records')}</h3><ul class="records">${records()}</ul></section>${tvDaily()}</div></div>`;
  }
  app.addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (!b) return; page = +b.dataset.page; const h = b.closest('.house'); h.classList.toggle('page0', !page); h.classList.toggle('page1', !!page); h.querySelectorAll('[data-page]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  let timer = null;
  async function show(here) {
    clearTimeout(timer); let html = '';
    try { await Store.sync(); html = draw(await load()); } catch { html = `<div class="stack center"><h1>${T('The household')}</h1><p>${T('The results at home can’t be reached. Check that you are on the home Wi-Fi.')}</p><div class="row"><button class="btn hot" data-act="family">${T('Try again')}</button></div></div>`; }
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
    const list = [...seen.keys()].sort(byValue).slice(0, 24), only = [...mine].filter(w => !others.some(p => p.words.includes(w)));
    const played = new Set(d.daily.map(p => key(p.name))), wait = household(d).filter(p => !played.has(key(p.name)) && key(p.name) !== me).slice(0, 8), box = app.querySelector('#daystand');
    if (box && (others.length || wait.length)) box.innerHTML = `<div class="panel today daystand"><h3>${T('Today’s standing')}<small>${T('Buttons given tomorrow')}</small></h3><ol>${d.daily.map(p => { const place = d.daily.findIndex(x => x.score === p.score) + 1; return `<li class="${key(p.name) === me ? 'me' : ''}"><em>${place}</em>${face(p, place > 1 ? 'happy' : 'love')}<b>${safe(p.name)}</b><strong>${p.score} <small>${T('pts')}</small></strong><u class="win">${Art.button()}+${Shop.forPlace(place, d.daily.length)}</u></li>`; }).join('')}${wait.map(p => `<li class="no"><em></em>${face(p, 'idle')}<b>${safe(p.name)}</b><small>${T('hasn’t played yet')}</small></li>`).join('')}</ol></div>`;
    if (others.length) at().innerHTML = `<div class="panel stack"><h3>${T('The household on the same board')}</h3><p>${T('{0} that only you found.', plural(only.length, 'word'))}</p>${list.length ? `<h3>${T('Words the others saw')}</h3><div class="words">${words(list, null, false, false)}</div>` : ''}</div>`;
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
  return { show, waiting, today: todayBox };
};
