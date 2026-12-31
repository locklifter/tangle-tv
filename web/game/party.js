// What the big screen and the phones of a party share: special rounds, teams, the connection.
/* ---------- Special rounds and teams ---------- */
const specials = {
  gold: { name: 'Golden letter', long: 'Every word that goes through the golden letter counts double!', short: 'Golden letter: words through it count double' },
  flash: { name: 'Lightning round', long: 'Half the time, and every word counts double!', short: 'Lightning round: every word counts double' },
  fight: { name: 'Wool fight', long: 'A word of 6 letters, or 6 good words in a row, gives you a power!', short: 'Wool fight' },
  big: { name: 'Giant board', long: 'Five by five letters, for longer words!', short: 'Giant board' },
};
// Two teams: every crown comes down on the winning side at once.
function duelCheer() {
  app.querySelectorAll('.won .hat').forEach(g => Fx.anim(g, [{ transform: 'translateY(-160px) scale(1.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1200, delay: 500, fill: 'backwards' }));
  const won = [...app.querySelectorAll('.won .cat')]; if (!won.length) return lights('');
  spotlights([won[0], won.at(-1)]); setTimeout(() => { if (won[0].isConnected) salute(rows().find(r => sideOf(party.h, r.pid) === sideOfWinner())?.cat ?? 0, onStage().filter(c => !won.includes(c))); }, 2400);
}
const sideOfWinner = () => { const t = party.h.totals; return (t.t1 || 0) > (t.t0 || 0) ? 1 : 0; };
const teams = [{ name: 'Sun team', color: '#ffb52e' }, { name: 'Moon team', color: '#7f8cff' }];
const roundLine = h => h.coop ? T('Level {0}', h.level) : T('Round {0} of {1}', h.round, h.rounds);
const duel = h => !!h.duel, sideOf = (h, p) => h.sides?.[p] ? 1 : 0, bothSides = h => h.teams && new Set(h.seats.map(p => sideOf(h, p))).size > 1;
const lineUp = h => h.teams ? [...h.seats].sort((a, b) => sideOf(h, a) - sideOf(h, b)) : h.seats;
const idOf = (h, p) => duel(h) ? 't' + sideOf(h, p) : p;
const totalOf = (h, p) => h.totals[duel(h) ? 't' + sideOf(h, p) : p] || 0, wordsOf = (h, p) => countWords(h.log, duel(h) ? 't' + sideOf(h, p) : p);
// The letter that most words go through would be too easy to find, so it is one of the five best.
function goldenCell(letters, size) {
  const n = letters.map(() => 0); Core.commonOn(letters, size).forEach(w => Core.pathFor(letters, size, w).forEach(i => n[i]++));
  return n.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0])[Math.floor(Math.random() * 5)][1];
}
function newRound(h) {
  if (h.base) Object.assign(h, h.base);
  const kind = h.coop ? Coop.kind(h.level, h.extra, h.size) : h.fight ? 'fight' : h.extra ? Core.special(h.round + 1, h.rounds, h.past ||= [], h.size, Math.random, h.seats.length > 1) : '', told = h.fight && !h.coop && h.round > 0; (h.past ||= []).push(kind);
  h.base = { secs: h.secs, size: h.size };
  if (kind === 'flash') h.secs = Math.max(Math.min(30, h.secs), Math.round(h.secs / 2)); if (kind === 'big') h.size = 5;
  const letters = Core.board(h.size);
  Object.assign(h, { phase: 'count', round: h.round + 1, deal: (h.deal || 0) + 1, letters, special: kind, gold: kind === 'gold' ? goldenCell(letters, h.size) : -1, intro: !!(kind || h.coop) && !told, until: Date.now() + ((kind || h.coop) && !told ? 9000 : 4000), /* the 3 comes when 3 seconds are left: the second before it gives every phone the time to hear of the round */ res: {}, dup: [], awards: [], hits: [], more: {} });
  h.maps = { ...(h.round > 1 ? h.maps : {}), [h.round]: { letters, size: h.size, gold: h.gold } }; // for the count of the words
  if (h.coop) Object.assign(h, { goal: Coop.goal(h, h.seats.length), have: 0, share: [], facts: [], passed: null, back: false, spare: 0 });
}

/* ---------- Party: shared ----------
   Every device in the room keeps one small state object that the others can read.
   The host screen's object has h (the game); a player's has p (their name and words).
   The host alone decides phases and scores. Players may only ask it to move on. */
const codeChars = 'bcdfghjklmnpqrstvwxz';
// About how many ems the code takes on the big screen, so that wide letters shrink instead of sliding under the settings.
const codeWide = c => [...c.toUpperCase()].reduce((n, x) => n + ('WM'.includes(x) ? 1.15 : .84), .1).toFixed(2);
const newCode = () => Array.from({ length: 4 }, () => codeChars[Math.floor(Math.random() * codeChars.length)]).join('');
async function connect(p) {
  party = p;
  const mine = p;
  let room = null;
  try { room = await Net.open(p.code, peers => { if (party === mine) { mine.peers = peers; onRoom(); } }, () => { if (party === mine) lost(); }); } catch {}
  if (party !== mine) { room?.leave(); return false; }
  if (!room) { noRoom(); return false; }
  p.room = room;
  return true;
}
// The battery of a phone. The screen is only kept on while a party needs it: always on the big screen, and on a phone during a
// round, or for five minutes after the last touch. The room stands still when nobody looks at it.
let touched = Date.now(), lock = null, asking = false;
addEventListener('pointerdown', () => { touched = Date.now(); rests(); }, true); addEventListener('keydown', () => { touched = Date.now(); rests(); }, true);
const since = () => Date.now() - touched;
async function stayAwake() {
  const g = party && !party.h ? hostState() : null, want = !document.hidden && !!party && (!!party.h || ['count', 'play', 'collect', 'tally', 'reveal'].includes(g?.phase) || since() < 300e3);
  if (!want) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock && !lock.released || asking) return;
  asking = true; try { lock = await navigator.wakeLock?.request('screen') || null; } catch {} asking = false;
}
function rests() { const small = !Net.tv && !party?.h; document.body.classList.toggle('still', small && (!!party || view === 'round' || since() > 8000)); document.body.classList.toggle('dozing', small && since() > 30000); }
setInterval(() => { stayAwake(); rests(); if (party?.room && !document.hidden && !['count', 'play'].includes((party.h || party.g)?.phase)) Net.tune(); }, 2000);
function leaveParty() { endShow(); Brag.reset(); $('#brag').hidden = $('#dare').hidden = true; if (party) { party.room?.leave(); party = null; round = null; forget(); Local.del('joined'); } }
// A round of a party is kept, for whoever leaves it and comes back before it ends.
const forget = () => { if (Local.get('live', null)?.kind !== 'party') Local.del('live'); };
function lost() { endShow(); party = null; round = null; view = 'lost'; scene('day', 'lobby'); app.innerHTML = `<div class="stack center"><h1>${T('Connection lost')}</h1><p>${T('Open the party again to carry on. Your score is kept on the party screen.')}</p><button class="btn hot" data-go="home">${T('Back to start')}</button></div>`; }
function noRoom() {
  party = null; view = 'lost'; scene('day', 'lobby');
  app.innerHTML = `<div class="stack center" style="max-width:600px;margin:auto"><h1>${T('This device can’t join')}</h1><p>${Net.needsAccount ? T('Party screens connect only for people signed in to Claude who have been invited to this page. Sign in and reload.') : T('The game server did not answer. Check that this device is on the same Wi-Fi.')}</p><div class="row"><button class="btn hot" data-act="solo">${T('Play solo')}</button><button class="btn line" data-go="home">${T('Back to start')}</button></div></div>`;
}
const wait = text => { app.innerHTML = `<div class="stack center"><div class="bigcat">${Art.cat(me.cat, 'sleep', 0, me.look)}</div><p style="font-size:22px">${text}</p><button class="btn line" data-act="leave">${T('Leave')}</button></div>`; };
// Looking for a party by its code. When nobody answers for a while the page says so, and goes on looking.
function seek(code) {
  if ($(`.seeking[data-code="${code}"]`)) return;
  app.innerHTML = `<div class="stack center seeking" data-code="${esc(code)}"><h1>${T('Looking for it…')}</h1><div class="roomcode" aria-label="${T('Party code')} ${esc(code)}">${[...code.toUpperCase()].map(c => `<span>${esc(c)}</span>`).join('')}</div><div class="bigcat">${Art.cat(me.cat, 'idle', 0, me.look)}</div><div class="rug"></div><p role="status">${T('Knocking at the door…')}</p><button class="btn hot huge" data-act="recode">${T('Change the code')}</button></div>`;
  const box = $('.seeking'); setTimeout(() => { if (!box.isConnected) return; $('h1', box).textContent = T('Party not found'); $('p', box).textContent = T('Check the code on the TV. We keep looking!'); mood($('.cat', box), 'shock', 2500); }, 5000);
}
function onRoom() { if (party.h) hostRoom(); if (party && (!party.h || party.playing)) phoneRoom(); }
