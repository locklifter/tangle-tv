// What every screen shares: small helpers, the word lists, the language, and who plays.
const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 14);
const num = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
const dateOf = t => new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
const kinds = { solo: 'Solo', daily: 'Daily', party: 'Party', pass: 'Pass the phone' };

// The words a game uses can differ from the language of the buttons: a phone set to English can join a French party.
const loading = {};
function need(l) {
  return loading[l] ||= Promise.all((l === 'fr' ? ['words.fr.txt', 'common.fr.txt'] : ['words.txt', 'common.txt']).map(async f => { const r = await fetch(f); if (!r.ok) throw r.status; return r.text(); }))
    .then(([a, b]) => { Core.load(l, a, b); setTimeout(() => Core.show('mot', l), 3000); }).catch(e => { delete loading[l]; throw e; });
}
const noWords = () => { app.innerHTML = `<p class="loading">${T('The word list didn’t load. Check your connection and reload the page.')}</p>`; };
const tone = n => 'n' + Math.min(7, n.length ?? n); // the colour of a word is the colour its thread has on the board
const word = (w, l) => esc(Core.show(w, l)); // a French word with its accents
const Brag = Feats({ word, num, tell: x => { if (party?.h) { party.h.boast = x; sendHost(); } } });
const langOf = r => r.lang === 'fr' ? 'fr' : 'en'; // rounds saved before French was added have no language
const dailyExtra = r => r.day ? { day: r.day, id: 'daily-' + r.day + (langOf(r) === 'fr' ? '-fr' : '') } : {};
let switching = 0;
async function setLang(l) {
  const turn = ++switching;
  try { await need(l); } catch { return noWords(); }
  if (turn !== switching) return;
  Local.set('lang', l); speak(l);
}
// Draw the current screen again in another language. A round that has started keeps its words.
function speak(l) {
  lang = l; paintLang();
  if (party?.h) { if (party.h.phase === 'lobby') { party.h.lang = l; sendHost(); } party.painted = ''; }
  if (party) party.seen = '';
  if (view === 'round') return drawRound();
  if (view === 'results' || view === 'finale') return endShow(), results(shown.kind === 'daily' && langOf(shown) !== l ? dailyDone() || shown : shown, true);
  if (view === 'join') return joinForm($('#joincode').value, $('#joinname').value);
  if (party) return party.h && !party.playing ? hostPaint() : party.room && phoneRoom();
  ({ home, stats, shop, solo, daily }[view] || home)(); nav();
}

let view = '', round = null, party = null;
let opts = { size: 4, secs: 180, ...Local.get('opts', {}) };
let me = Local.get('me', null) || { pid: Math.random().toString(36).slice(2, 10), name: '' };
me.cat = me.cat === undefined ? Art.order[Math.floor(Math.random() * Art.order.length)] : Art.awake(me.cat);
Local.set('me', me);
