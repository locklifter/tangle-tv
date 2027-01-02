// The TV app. Its remote has only arrows, OK and Back: the app passes those keys to Remote.key.
// The arrows move to the nearest button in that direction, and there is always one button chosen.
const Remote = (() => {
  if (!window.TANGLE_SERVER?.tv) return null;
  document.body.classList.add('tvbox');
  const app = document.getElementById('app'), sure = document.createElement('div');
  sure.className = 'sure'; sure.setAttribute('role', 'status'); sure.hidden = true; document.body.append(sure);
  let spot = '', last = '', moved = false, asked = 0, scene = '';
  // During a party the header's page links are left out, because they would end it.
  const mixer = document.getElementById('mixer');
  const drawn = () => document.querySelector('.drawnpage'); // a screen drawn by knit.js, over the page
  const window1 = () => document.querySelector('#ask:not([hidden]),#prize:not([hidden])'); // what is asked or shown over everything
  const all = () => [...(window1() ? window1().querySelectorAll('button') : drawn() ? drawn().querySelectorAll('button') : !mixer.hidden ? mixer.querySelectorAll('button') : document.querySelectorAll(Playing().party ? 'header nav button, #app button, #app input' : 'header button, #app button, #app input'))].filter(b => !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
  // Screens are drawn again while people join, so a button is remembered by what it does.
  const name = b => { const seg = b.closest('[data-seg]')?.dataset.seg || ''; if (b.dataset.turn) return seg + b.dataset.turn; return seg + '|' + ['act', 'go', 'v', 'word', 'mean', 'cat', 'kind', 'light', 'place', 'page', 'num'].map(k => b.dataset[k] ?? '').join('|') + '|' + b.id; };
  const chosen = () => { const b = document.activeElement; return b && b !== document.body && b.offsetParent && !b.disabled ? b : null; };
  function choose(b) { if (!b) return; b.focus({ preventScroll: true }); last = name(b); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  let rules = false;
  function settle() {
    if (window1()) { if (!window1().contains(chosen())) choose(all()[0]); return; }
    if (drawn()) { if (!drawn().contains(chosen())) choose(all()[0]); return; }
    if (!mixer.hidden) { if (!mixer.contains(chosen())) choose(all()[1]); return; }
    // The statistics are one screen, whichever tab is open; a round looked at from there comes back to the button that opened it.
    const now = String(app.firstElementChild?.className).replace(' full', '').replace(/(tvs) at-\w+/, '$1') + document.body.dataset.stage;
    if (now !== scene) { const stats = x => /\btvs/.test(x), again = /\bagain/.test(scene) && stats(now); if (stats(scene) && !stats(now)) spot = last; moved = again || moved && stats(scene) && stats(now); scene = now; if (again) last = spot; }
    // The options open on their first choice, and closing them comes back to the button that opened them.
    const box = app.querySelector('.gamecards'), was = rules; rules = !!box;
    if (box && !was) { moved = true; return choose(box.querySelector('[aria-pressed=true]')); }
    if (!box && was && app.querySelector('[data-act=tune]')) { moved = true; return choose(app.querySelector('[data-act=tune]')); }
    if (moved && chosen()) return;
    const list = all().filter(b => app.contains(b));
    choose((moved && list.find(b => name(b) === last)) || list.find(b => b.matches('.tvs .pages [aria-pressed=true], .house .pages [aria-pressed=true]')) || list.find(b => b.matches('.btn.hot')) || list.find(b => b.matches('.btn:not([data-act=leave], [data-act=direct])')) || list[0] || all()[0]); // a page without buttons: the arrow at the top
  }
  // The statistics are three floors: who, the tabs, the page. Up and down change floor and land on what is open there; left and right never leave the row.
  function floors(from, dir) {
    const top = [...document.querySelectorAll('header button, .tvs>.topline button')], tabs = [...app.querySelectorAll('.tvs>.bar:not(.topline) button')], open = l => l.find(b => b.ariaPressed === 'true') || l[0];
    const can = all(), up = dir === 'up', a = from.getBoundingClientRect(), mid = r => (r.left + r.right) / 2, page = can.filter(b => b.closest('.tvs>.charts')), floor = top.includes(from) ? top : tabs.includes(from) ? tabs : page;
    const near = (list, cost) => list.map(b => [cost(b.getBoundingClientRect()), b]).filter(x => x[0] < Infinity).sort((x, y) => x[0] - y[0])[0]?.[1];
    if (dir === 'left' || dir === 'right') { const sign = dir === 'right' ? 1 : -1; return near(can.filter(b => b !== from && floor.includes(b)), r => sign * (mid(r) - mid(a)) > 6 && Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top) > Math.min(r.height, a.height) / 2 ? sign * (mid(r) - mid(a)) : Infinity); }
    const next = l => near(l, r => { const gap = up ? a.top - r.bottom : r.top - a.bottom; return gap > -6 ? gap * 3 + Math.max(0, r.left - a.right, a.left - r.right) * 1.5 + Math.abs(mid(r) - mid(a)) * .2 : Infinity; });
    if (floor === top) return up ? null : open(tabs);
    if (floor === tabs) return up ? top.find(b => b.closest('.faces') && b.ariaPressed === 'true') || top.find(b => can.includes(b)) : next(page);
    return next(page) || (up ? open(tabs) : null);
  }
  // On these pages a tab or a face opens as soon as it is chosen, without OK.
  let opening = 0;
  function openSoon(b) { clearTimeout(opening); if (b.matches('.tvp .pages button, .house .pages button, .tvs>.topline .faces button') && b.ariaPressed !== 'true') opening = setTimeout(() => { if (b.isConnected && chosen() === b) b.click(); }, 160); }
  function move(dir) {
    const from = chosen(); if (!from) return settle();
    if (!drawn() && mixer.hidden && app.querySelector('.tvs')) { const b = floors(from, dir); if (b) { moved = true; choose(b); openSoon(b); Sound.play('letter', 0); } return; }
    const a = from.getBoundingClientRect(), across = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1;
    let best = null, least = Infinity;
    for (const b of all()) {
      if (b === from) continue;
      const r = b.getBoundingClientRect();
      const ahead = across ? sign * ((r.left + r.right) - (a.left + a.right)) / 2 : sign * ((r.top + r.bottom) - (a.top + a.bottom)) / 2;
      const gap = across ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right);
      if (ahead < 6 || (across && gap > 0 && ahead < gap)) continue;
      const off = across ? Math.abs((r.top + r.bottom) - (a.top + a.bottom)) / 2 : Math.abs((r.left + r.right) - (a.left + a.right)) / 2;
      const far = ahead + gap * 1.5 + off * .2 + (across && gap > 0 ? 3000 : 0); // left and right stay in the row while it goes on
      if (far < least) { least = far; best = b; }
    }
    // A long page, such as the statistics, scrolls when the next button is far away or there is none.
    const page = document.scrollingElement, next = best?.getBoundingClientRect();
    const more = sign > 0 ? page.scrollHeight - innerHeight - page.scrollTop > 4 : page.scrollTop > 4;
    if (!across && more && !drawn() && (!best || next.top > innerHeight * 1.3 || next.bottom < -innerHeight * .3)) return page.scrollBy({ top: sign * innerHeight * .6, behavior: 'smooth' });
    if (best) { moved = true; choose(best); openSoon(best); Sound.play('letter', 0); }
  }
  // Leaving a party takes two presses, so that a stray one does not end the game for everyone.
  let how = '';
  function twice(by, text) {
    if (!Playing().party || (how === by && Date.now() - asked < 4000)) { asked = 0; sure.hidden = true; return false; }
    how = by; asked = Date.now(); sure.textContent = text; sure.hidden = false; clearTimeout(sure.timer); sure.timer = setTimeout(() => { sure.hidden = true; }, 3500); return true;
  }
  function back() {
    if (window1()) { if (window1().id === 'ask') closeAsk(); else nextPrize(); return 'closed'; }
    if (drawn()) { drawn().querySelector('[data-out]').click(); return 'closed'; }
    if (!mixer.hidden) { mixer.querySelector('[data-act=mixed]').click(); return 'closed'; }
    if (!document.getElementById('meaning').hidden) { document.querySelector('#meaning [data-act=meaningdone]').click(); return 'closed'; }
    if (Playing().view === 'stats' && app.querySelector('[data-num=back]')) { app.querySelector('[data-num=back]').click(); return 'closed'; }
    if (Playing().view === 'home') return 'exit';
    if (app.querySelector('.gamecards')) { app.querySelector('[data-act=tune]').click(); return 'closed'; }
    if (twice('back', T('Press Back again to leave the party'))) return 'asked';
    document.querySelector('header [data-go=home]').click(); return 'home';
  }
  function key(k) {
    Sound.unlock();
    if (k === 'back') return back();
    if (k === 'ok') { const b = chosen(); if (b?.dataset.act === 'skip' && twice('skip', T('Press OK again to skip to the winner'))) return 'asked'; if (b?.dataset.act === 'leave' && twice('ok', T('Press OK again to end the party'))) return 'asked'; if (b) { moved = true; b.click(); } settle(); return 'ok'; }
    move(k); return 'moved';
  }
  new MutationObserver(settle).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  /* ---------- New versions of the app ---------- */
  const App = window.TangleApp, can = !!App?.canUpdate();
  let news = { state: '' };
  // The home page says which version this is, nothing more. A button comes only when there is a newer one: the app looks by itself.
  function told() {
    if (!App) return null;
    const say = T('Version {0}', App.version()), { state, percent } = news;
    if (!can) return { say };
    if (state === 'found') return { say, press: T('Update') };
    if (state === 'loading') return { say: T('Downloading: {0}%', percent) };
    if (state === 'installing') return { say: T('Tangle closes while it updates. Open it again after.') };
    if (state === 'failed') return { say: news.name === 'no' ? T('The update was not installed.') : T('The update did not work.'), press: T('Try again') };
    return { say };
  }
  const version = () => { const t = told(); return t ? `<span>${t.say}</span>${t.press ? `<button class="btn line" data-act="app-update" data-at="version">${t.press}</button>` : ''}` : ''; }; // the words and the real button; the picture is hall.js
  function show(n) { if (n.state === 'unknown' && news.state === 'found') return; const was = document.activeElement?.closest?.('#version'), box = document.getElementById('version'); news = n; if (box) { box.innerHTML = version(); if (was) choose(box.querySelector('button')); settle(); drawHome(); } }
  function update() { show({ ...news, state: 'loading', percent: 0 }); App.update(); }
  if (can) setTimeout(() => App.look(), 3000);
  // Before a party the app checks that the website answers. It then answers here, or opens the game from the right place.
  let ready = null;
  const place = then => App?.place ? new Promise(r => { ready = r; setTimeout(r, 8000); App.place(then); }) : null;
  // Some phones cannot find the website, for example with a VPN. The TV's own address works for them.
  const direct = App?.direct && (() => { if (Playing().seats && twice('direct', T('Press OK again. Everyone will scan a new code.'))) return; App.direct(); });
  return { place, placed: () => ready?.(), direct, key, told, version, update, news: n => show(n), sleep: quiet => Sound.sleep(quiet) };
})();
if (Remote) { window.Remote = Remote; Remote.news({ state: '' }); } // the front page may already be drawn
