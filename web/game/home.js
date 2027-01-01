// The front page, and the pages before a round played alone.
/* ---------- Home ---------- */
const today = () => Core.dayOf();
// Rounds saved under the first scoring rules are shown with the points their words are worth now.
const fix = r => r.w && r.rules !== 2 ? { ...r, score: r.w.reduce((s, [w, , mark]) => s + (mark === 1 ? 0 : Core.points(w)), 0) } : r;
const records = () => Store.all().map(fix);
const dailyDone = () => records().find(r => r.kind === 'daily' && r.day === today() && langOf(r) === lang);
let demo = 0;
// The TV's front page: those who play at home, the best of the week in the middle with the crown they wear. Three cats wait there until somebody has played.
const den = () => {
  const who = Local.get('den', null), list = Array.isArray(who) && who.length ? who.slice(0, 5) : [{ cat: 0 }, { cat: 17 }, { cat: 16 }], at = [2, 1, 3, 0, 4].filter(k => list.length > 4 || (list.length > 3 ? k < 4 : list.length > 2 ? k > 0 && k < 4 : list.length > 1 ? k === 1 || k === 2 : k === 2)), row = [];
  list.forEach((p, i) => { row[at[i]] = `<div class="${i ? '' : 'first'}">${Art.cat(Math.min(Art.cats.length - 1, Math.max(0, p.cat | 0)), i % 2 ? 'idle' : 'happy', p.name ? Core.winsInARow(tables(), p.name) : 0, lookOf(p.look))}${p.name ? `<b>${esc(p.name)}</b>` : ''}</div>`; });
  return row.join('');
};
// The household and the statistics are two icons in the header of the TV's front page, beside the language and the settings.
function tops() {
  if (!$('#ways')) $('header nav').insertAdjacentHTML('afterbegin', `<span id="ways"><button class="icon" data-act="family">${Art.icon('house')}</button><button class="icon" data-go="stats">${Art.icon('bars')}</button></span>`);
  const [house, bars] = $('#ways').children; house.hidden = !Store.saves; house.ariaLabel = T('The household'); bars.ariaLabel = T('Statistics');
}
async function denFresh() {
  if (!Store.saves) return;
  try {
    const d = await Store.family(Date.now() - 7 * 864e5, today(), lang), list = d.players.filter(p => p.name).sort((a, b) => (b.week || 0) - (a.week || 0) || (b.words || 0) - (a.words || 0)).slice(0, 5).map(p => ({ name: String(p.name).slice(0, 14), cat: p.cat | 0, look: p.look || [] }));
    if (JSON.stringify(list) === JSON.stringify(Local.get('den', null))) return; Local.set('den', list); const box = view === 'home' && $('.den .fam'); if (box) box.innerHTML = den();
  } catch {}
}
function home() {
  if (veiled('day', 'home', () => { home(); nav(); })) return;
  view = 'home'; tidyLook(); scene('day', 'lobby'); goTo(place); askHome();
  const hero = 'TONSIARGMELDSUPE'.toLowerCase().split('');
  const hosting = Local.get('host', null), resume = hosting && Date.now() - hosting.saved < 7200e3;
  const done = dailyDone();
  const small = matchMedia('(max-width:760px)').matches, fresh = !records().length, last = Local.get('left', null), back = last && !resume && Date.now() - last.at < 3600e3;
  const hostB = cls => `<button class="btn ${cls}" data-act="host">${small ? T('Use this screen as the board') : Net.tv ? T('Start a party') : T('Start a party on this screen')}</button>`, joinB = cls => `<button class="btn ${cls}" data-act="join">${small ? Art.icon('tv') : ''}<span class="first">${T('Join the TV')}</span><span class="other">${T('Enter a code')}</span></button>`;
  const got = Quest.known(), step = Quest.worlds.flatMap((_, k) => Quest.ids(k)).find(id => !got[id]), streak = Core.streak(records().filter(r => r.kind === 'daily').map(r => r.day), today());
  const alone = (act, icon, name, say) => `<button data-act="${act}">${icon}<b>${name}</b><small>${say}</small></button>`;
  const perch = `<div class="perch"><div class="onboard">${Art.cat(0, 'idle')}${Art.cat(17, 'sleep')}</div>${board(hero, 4, [0, 5, 2, 7, 10, 15])}<svg class="heroball" viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg></div>`;
  if (Net.tv) {
    app.innerHTML = `<div class="home den"><h1 class="logo" aria-label="Tangle">${Art.logo()}</h1><p class="say">${T('Phones out! Everyone plays on their own.')}</p><div class="fam">${den()}</div>
      <div class="go">${resume ? `<button class="btn hot huge" data-act="resume">${T('Resume {0}', hosting.code.toUpperCase())}</button><button class="btn line huge" data-act="host">${T('New party')}</button>` : hostB('hot huge')}</div><div class="version" id="version">${window.Remote?.version() || ''}</div></div>`;
    tops(); clearInterval(demo); return denFresh();
  }
  app.innerHTML = `<div class="home ${fresh ? 'fresh' : ''}"><div class="stack intro"><div class="hero"><h1 class="logo" aria-label="Tangle">${Art.logo()}</h1>${small ? '' : `<div class="bigcat">${Art.cat(me.cat, 'happy', 0, me.look)}</div>`}</div>
    <p class="lead">${small ? T('Join touching letters to make words.') : T('Swipe the yarn through touching letters to make words. Put the board on the TV and everyone plays from their phone.')}</p>
    ${resume ? `<button class="btn banner" data-act="resume">${T('Resume party {0}', hosting.code.toUpperCase())}</button>` : back ? `<button class="btn banner" data-act="rejoin">${T('Go back to party {0}', esc(last.code.toUpperCase()))}</button>` : ''}
    ${small ? `<div class="bigcat welcome">${Art.cat(me.cat, 'happy', 0, me.look)}</div>` : '<section class="panel" id="open" hidden></section>'}<section class="panel together">${small ? '<div id="open" hidden></div>' : ''}<h2>${T('Play together')}</h2>${small ? joinB('hot huge') : `<div class="row">${hostB('hot huge')}${joinB('huge')}</div>`}${small ? `<div class="row more"><button class="way" data-act="host">${Art.icon('board')}<span>${T('Use this screen')}</span></button></div>` : ''}</section>
    <section class="alone"><h2>${T('Play alone')}</h2><div class="modes">
      ${alone('daily', Art.icon('day', new Date().getDate()), T('Today’s puzzle'), done ? T('Done, {0}', plural(done.score, 'point')) : streak > 1 ? T('{0} in a row', plural(streak, 'day')) : T('One board, one try'))}
      ${alone('journey', Art.icon('path'), T('The journey'), step ? `${T('Board {0}', +step[2] + 1 + 8 * +step[0])}, ${Quest.total(got)} ★` : `${Quest.total(got)} ★ / 96`)}
      ${alone('solo', `<svg class="modeicon" viewBox="-9 -8.5 117 117" aria-hidden="true">${Art.ball()}</svg>`, T('Solo'), T('At your own pace'))}</div></section>${window.Install?.button() || ''}</div>
    ${small ? '' : perch}</div>`;
  openPaint(); openLook();
  setTimeout(() => { if (view === 'home') { earned(); readyRound(); } }, 900);
  // The board on the front page spells words by itself.
  clearInterval(demo);
  const words = (lang === 'fr' ? ['tangle', 'relation', 'plume', 'ongle', 'super', 'amuser', 'merle'] : ['tangle', 'super', 'tonsil', 'meld', 'grade', 'range', 'smile']).map(w => Core.pathFor(hero, 4, w)).filter(Boolean);
  let w = 0, n = 6, hold = 6;
  demo = setInterval(() => {
    const svg = view === 'home' && $('.home .board'); if (!svg) return clearInterval(demo);
    if (Fx.still.matches) return;
    if (n < words[w].length) { n++; trace(svg, words[w].slice(0, n), 4); return; }
    if (hold-- > 0) return;
    release(svg, words[w], true); mood($('.onboard .cat'), 'happy', 900);
    w = (w + 1) % words.length; n = 0; hold = 5; trace(svg, [], 4);
  }, 230);
}

/* ---------- Settings pieces ---------- */
// The clock: a ring of wool that winds up as the time goes by, its ball at the end.
const woolRing = () => `<svg class="ring" viewBox="0 0 200 200" aria-hidden="true">${['wool', 'ply', 'hi', 'gone'].map(c => `<circle class="${c}" cx="100" cy="100" r="84" ${c === 'gone' ? 'pathLength="100"' : ''} transform="rotate(-90 100 100)"/>`).join('')}<g class="end"><image class="pink" href="ball-pink.webp" x="76" y="-8" width="48" height="48"/><image class="gold" href="ball-gold.webp" x="76" y="-8" width="48" height="48"/></g></svg>`;
const clockText = left => left > 0 && left <= 10 ? String(left) : mmss(left);
const seg = (key, value, list) => `<div class="seg" data-seg="${key}">${list.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(v) === String(value)}">${l}</button>`).join('')}</div>`;
// The size and the time are chosen by their picture: a small board, a ball of wool that grows with the minutes.
const miniBoard = (n, on) => `<span class="mini" style="--s:${n}">${Array.from({ length: n * n }, (_, i) => `<u${on.includes(i) ? ' class="on"' : ''}></u>`).join('')}</span>`;
const pics = (n, html) => html.replace('class="seg"', `class="seg pics" style="--n:${n}"`);
const sizeField = o => `<div class="field">${T('Board')}${pics(2, seg('size', o.size, [[4, miniBoard(4, [0, 1, 6, 7, 11]) + '4 × 4'], [5, miniBoard(5, [1, 2, 8, 12, 13, 19]) + '5 × 5']]))}</div>`;
const timeField = o => `<div class="field">${T('Time')}${pics(4, seg('secs', o.secs, [[60, '1 min'], [90, '1½ min'], [120, '2 min'], [180, '3 min']].map(([v, l]) => [v, `<span class="yb" style="--d:${Math.round(48 * Math.sqrt(v / 180))}px"><svg viewBox="-9 -8.5 117 117">${Art.ball()}</svg></span>${l}`])))}</div>`;

const langField = () => `<div class="field langs">${T('Language')}${seg('lang', lang, [['en', 'English'], ['fr', 'Français']])}</div>`;

function solo() {
  view = 'solo'; scene('day', 'lobby');
  app.innerHTML = `<div class="stack solox" style="max-width:560px;margin:auto"><h1>${T('Solo')}</h1><div class="scat" aria-hidden="true">${Art.cat(me.cat, 'happy', 0, me.look)}</div><div class="panel stack">${pickCat()}${langField()}${sizeField(opts)}${timeField(opts)}</div><button class="btn hot" data-act="solo-go">${T('Start')}</button></div>`;
}
function daily() {
  const done = dailyDone();
  if (done) return results(done, true);
  view = 'daily'; scene('day', 'lobby');
  const s = Core.streak(records().filter(r => r.kind === 'daily').map(r => r.day), today()), now = new Date(), part = o => esc(now.toLocaleDateString(locale(), o)), week = part({ weekday: 'long' });
  app.innerHTML = `<div class="stack dayin"><h1>${T('Today’s puzzle')}</h1>
    <div class="dayhero"><div class="daycal" role="img" aria-label="${part({ weekday: 'long', day: 'numeric', month: 'long' })}"><i></i><i></i><div class="sheet"><b>${week[0].toUpperCase() + week.slice(1)}</b><strong>${now.getDate()}</strong><em>${part({ month: 'long' })}</em></div></div>
      <div class="daypal"><div class="bigcat">${Art.cat(me.cat, 'happy', 0, me.look)}</div>${s > 1 ? `<p class="dayrun"><b>${s}</b> <span>${T('days<br>in a row')}</span></p>` : ''}</div></div>
    ${dayPrize(Local.get('alone', false))}${Store.saves ? '<div class="panel daywho" hidden></div>' : ''}
    <div class="daygo"><button class="btn hot" data-act="daily-go">${T('Play my board')}</button><p>${T('3 minutes, one try')}</p></div></div>`;
  if (Store.saves) house.waiting(alone => { const box = $('.dayin .dayprize'); Local.set('alone', alone); if (box) box.outerHTML = dayPrize(alone); });
}
