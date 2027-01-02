// The front page, and the pages before a round played alone.
/* ---------- Home ---------- */
const today = () => Core.dayOf();
// Rounds saved under the first scoring rules are shown with the points their words are worth now.
const fix = r => r.w && r.rules !== 2 ? { ...r, score: r.w.reduce((s, [w, , mark]) => s + (mark === 1 ? 0 : Core.points(w)), 0) } : r;
const records = () => Store.all().map(fix);
const dailyDone = () => records().find(r => r.kind === 'daily' && r.day === today() && langOf(r) === lang);
// The TV's front page: those who play at home, the best of the week in the middle with the crown they wear. Three cats wait there until somebody has played.
const denSeats = () => {
  const who = Local.get('den', null), list = Array.isArray(who) && who.length ? who.slice(0, 5) : [{ cat: 0 }, { cat: 17 }, { cat: 16 }], at = [2, 1, 3, 0, 4].filter(k => list.length > 4 || (list.length > 3 ? k < 4 : list.length > 2 ? k > 0 && k < 4 : list.length > 1 ? k === 1 || k === 2 : k === 2)), row = [];
  list.forEach((p, i) => { row[at[i]] = { pid: 'den' + i, name: p.name || '', cat: Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), look: lookOf(p.look), wins: p.name ? Core.winsInARow(tables(), p.name) : 0, mood: i % 2 ? 'idle' : 'happy', first: !i, side: 0, ink: '#24515c' }; });
  return row.filter(Boolean);
};
// The household and the statistics are two icons in the header of the TV's front page, beside the language and the settings.
function tops() {
  if (!$('#ways')) $('header nav').insertAdjacentHTML('afterbegin', `<span id="ways"><button class="icon" data-act="family">${Art.icon('house')}</button><button class="icon" data-go="stats">${Art.icon('bars')}</button></span>`);
  const [house, bars] = $('#ways').children; house.hidden = !Store.saves; house.ariaLabel = T('The household'); bars.ariaLabel = T('Statistics');
}
const denButtons = (hosting = Local.get('host', null)) => hosting && Date.now() - hosting.saved < 7200e3 ? [['resume', T('Resume {0}', hosting.code.toUpperCase())], ['host', T('New party')]] : [['host', T('Start a party')]], denSay = () => T('Phones out! Everyone plays on their own.');
const homeOf = () => ({ kind: 'home', seats: denSeats(), say: denSay(), buttons: denButtons().map(b => b[1]), version: window.Remote?.told() });
function drawHome() { const box = view === 'home' && $('.hall.den'); if (box) drawHall(homeOf()); }
async function denFresh() {
  if (!Store.saves) return;
  try {
    const d = await Store.family(Date.now() - 7 * 864e5, today(), lang), list = d.players.filter(p => p.name).sort((a, b) => (b.week || 0) - (a.week || 0) || (b.words || 0) - (a.words || 0)).slice(0, 5).map(p => ({ name: String(p.name).slice(0, 14), cat: p.cat | 0, look: p.look || [] }));
    if (JSON.stringify(list) === JSON.stringify(Local.get('den', null))) return; Local.set('den', list); drawHome();
  } catch {}
}
function home() {
  if (veiled('day', 'home', () => { home(); nav(); })) return;
  view = 'home'; tidyLook(); scene('day', 'lobby'); goTo(place); askHome();
  if (Net.tv) {
    hallPage(() => { app.innerHTML = `<div class="hall den home"><h1 class="logo">Tangle</h1><p>${denSay()}</p>${denButtons().map(([act, text], i) => `<button class="btn ${i ? 'line' : 'hot'} huge" data-act="${act}" data-at="b${i}">${text}</button>`).join('')}<div id="version">${window.Remote?.version() || ''}</div></div>`; tops(); }, homeOf);
    return denFresh();
  }
  hallPage(() => { const m = doorOf(), b = doorActs(); app.innerHTML = `<div class="hall porch home"><h1 class="logo">Tangle</h1><p>${m.lead}</p>${ghostMe('happy')}${b.banner ? `<button class="btn banner" data-act="${b.banner[0]}" data-at="banner">${esc(b.banner[1])}</button>` : ''}<div id="open"></div><button class="btn hot" data-act="join" data-at="join">${m.join}</button><button class="way" data-act="host" data-at="host">${m.host}</button><div class="modes">${b.alone.map(([act, , name, say], i) => `<button data-act="${act}" data-at="m${i}"><b>${name}</b> <small>${say}</small></button>`).join('')}</div><button class="btn line" id="install" data-act="install" data-at="install">${m.install}</button></div>`; openPaint(false); }, doorOf);
  openLook(); setTimeout(() => { if (view === 'home') { earned(); readyRound(); } }, 900);
}
// The front page of a phone or a computer: what it shows (porch.js draws it), and what its buttons do.
const wideDoor = () => innerWidth > 760 && innerWidth > innerHeight * 1.05, ghostMe = mood => `<div class="bigcat" data-at="cat"><i class="cat" data-mood="${mood}"></i></div>`;
function doorActs() {
  const hosting = Local.get('host', null), resume = hosting && Date.now() - hosting.saved < 7200e3, last = Local.get('left', null), back = last && !resume && Date.now() - last.at < 3600e3 && !openList.some(p => p.code === last.code);
  const done = dailyDone(), got = Quest.known(), step = Quest.worlds.flatMap((_, k) => Quest.ids(k)).find(id => !got[id]), streak = Core.streak(records().filter(r => r.kind === 'daily').map(r => r.day), today());
  return { banner: resume ? ['resume', T('Resume party {0}', hosting.code.toUpperCase())] : back ? ['rejoin', T('Go back to party {0}', last.code.toUpperCase())] : null, alone: [
    ['daily', Art.icon('day', ''), T('Today’s puzzle'), done ? T('Done, {0}', plural(done.score, 'point')) : streak > 1 ? T('{0} in a row', plural(streak, 'day')) : T('One board, one try')],
    ['journey', Art.icon('path'), T('The journey'), step ? `${T('Board {0}', +step[2] + 1 + 8 * +step[0])}, ${Quest.total(got)} ★` : `${Quest.total(got)} ★ / 96`], ['solo', '', T('Solo'), T('At your own pace')]] };
}
const HERO = [...'tonsiargmeldsupe'];
function doorOf() {
  const wide = wideDoor(), b = doorActs();
  return { kind: 'door', wide, cat: me.cat, look: me.look, lead: wide ? T('Swipe the yarn through touching letters to make words. Put the board on the TV and everyone plays from their phone.') : T('Join touching letters to make words.'), open: openList.map(openOf), banner: b.banner?.[1] || '', join: openList.length ? T('Enter a code') : T('Join the TV'), host: wide ? T('Start a party on this screen') : T('Use this screen'),
    modes: b.alone.map(([, icon, name, say], i) => ({ icon, name, say, day: i ? 0 : new Date().getDate() })), install: window.Install?.text() || '',
    letters: HERO, words: wide ? (lang === 'fr' ? ['tangle', 'relation', 'plume', 'ongle', 'super', 'amuser', 'merle'] : ['tangle', 'super', 'tonsil', 'meld', 'grade', 'range', 'smile']).map(w => Core.pathFor(HERO, 4, w)).filter(Boolean) : [] };
}

/* ---------- Settings pieces ---------- */
// The clock: a ring of wool that winds up as the time goes by, its ball at the end.
const clockText = left => left > 0 && left <= 10 ? String(left) : mmss(left);
// The solo options, before.js draws them: what there is to choose, and under the drawing the real buttons.
const soloOf = () => ({ kind: 'solopick', title: T('Solo'), cat: me.cat, look: me.look, whoLabel: T('Your companion'), picks: myChoice().map(i => ({ i, on: i === me.cat })), langLabel: T('Language'), langs: [['en', 'English', lang === 'en'], ['fr', 'Français', lang === 'fr']], sizeLabel: T('Board'), sizes: [4, 5].map(n => [n, `${n} × ${n}`, +opts.size === n]), timeLabel: T('Time'), times: [[60, '1 min'], [90, '1½ min'], [120, '2 min'], [180, '3 min']].map(([v, l]) => [v, l, +opts.secs === v]), go: T('Start') });
function solo() {
  view = 'solo'; scene('day', 'lobby');
  hallPage(() => {
    const m = soloOf(), group = (key, name, list, at) => `<h2>${name}</h2><div class="seg" data-seg="${key}" role="group" aria-label="${name}">${list.map(([v, l, on], i) => `<button data-v="${v}" data-at="${at}${i}" aria-pressed="${on}">${l}</button>`).join('')}</div>`;
    app.innerHTML = `<div class="hall porch eve solox drawnlong"><div class="scroller"><div><h1>${m.title}</h1><h2>${m.whoLabel}</h2><div class="seg" role="group" aria-label="${m.whoLabel}">${m.picks.map((p, i) => `<button type="button" data-cat="${p.i}" data-at="c${i}" aria-label="${T(Art.cats[p.i].name)}" aria-pressed="${p.on}">${T(Art.cats[p.i].name)}</button>`).join('')}</div>${group('lang', m.langLabel, m.langs, 'lang')}${group('size', m.sizeLabel, m.sizes, 'size')}${group('secs', m.timeLabel, m.times, 'secs')}<button class="btn hot" data-act="solo-go" data-at="go">${m.go}</button></div></div></div>`;
    paintTabs();
  }, soloOf);
}
// Today's puzzle before one plays it (before.js draws it). What the household brings comes a moment later (family.js, `waiting`).
const eve = { alone: false, who: null };
function dayinOf() {
  const s = Core.streak(records().filter(r => r.kind === 'daily').map(r => r.day), today()), now = new Date(), part = o => now.toLocaleDateString(locale(), o), week = part({ weekday: 'long' }), { alone } = eve;
  return { kind: 'dayin', title: T('Today’s puzzle'), cat: me.cat, look: me.look, week: week[0].toUpperCase() + week.slice(1), day: now.getDate(), month: part({ month: 'long' }), said: part({ weekday: 'long', day: 'numeric', month: 'long' }),
    run: s > 1 ? [String(s), T('days<br>in a row').split('<br>')] : null, prize: Store.saves ? { title: T('To win, given tomorrow'), places: (alone ? [Shop.daily.alone] : Shop.daily.places).map((n, i) => [alone ? '' : nth(i + 1), n]), rest: alone ? '' : T('And {0} for everyone else', plural(Shop.daily.rest, 'button')) } : null,
    who: eve.who, go: T('Play my board'), note: T('3 minutes, one try') };
}
// What a screen reader tells of it.
const daySaid = m => `<p>${esc(m.said)}</p>${m.run ? `<p>${m.run[0]} ${m.run[1].join(' ')}</p>` : ''}${m.prize ? `<ul><li>${m.prize.title}</li>${m.prize.places.map(([n, b]) => `<li>${n} ${plural(b, 'button')}</li>`).join('')}${m.prize.rest ? `<li>${m.prize.rest}</li>` : ''}</ul>` : ''}${m.who ? `<ul>${m.who.list.map(p => `<li>${esc(p.name)} ${p.say}</li>`).join('')}</ul>` : ''}`;
function daily() {
  const done = dailyDone();
  if (done) return results(done, true);
  view = 'daily'; scene('day', 'lobby'); Object.assign(eve, { alone: Local.get('alone', false), who: null });
  hallPage(() => { const m = dayinOf(); app.innerHTML = `<div class="hall porch eve dayin drawnlong"><div class="scroller"><div><h1>${m.title}</h1><div class="daysaid">${daySaid(m)}</div><div class="daygap"></div><div class="daygo"><button class="btn hot" data-act="daily-go">${m.go}</button></div><p>${m.note}</p></div></div></div>`; paintTabs(); }, dayinOf);
  if (Store.saves) house.waiting((alone, who) => { const box = $('.hall.dayin'); Local.set('alone', alone); if (!box || view !== 'daily') return; Object.assign(eve, { alone, who }); $('.daysaid', box).innerHTML = daySaid(dayinOf()); porchAgain(); });
}
