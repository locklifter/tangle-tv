// The shop: what every word earns, what is for sale, and what a player still has to spend. The home server and the pages
// both use this file. The pages show the purse; where there is a home server, the server's purse is the one that counts.
const Shop = (() => {
  // Words found before the shop opened earn nothing, so that everyone starts at zero.
  const opens = Number(typeof window === 'undefined' ? process.env.TANGLE_SHOP_OPENS : window.TANGLE_SERVER?.opens) || Date.UTC(2026, 11, 30, 21, 45);
  // Buttons for a word, by its number of letters.
  const table = [[3, 1], [4, 2], [5, 3], [6, 5], [7, 8], [8, 12], [9, 20]], worth = n => table.findLast(x => n >= x[0])?.[1] || 0;
  // cat: the number of a companion (see art.js). slot: the place in a player's look, as in wear.js, with 3 for the spool, 4 for the thread and 5 for the board. n: which one there.
  const items = [
    { id: 'c18', cat: 18, name: 'Fox', price: 6000 }, { id: 'c19', cat: 19, name: 'Rabbit', price: 6000 }, { id: 'c20', cat: 20, name: 'Panda', price: 9000 }, { id: 'c21', cat: 21, name: 'Dragon', price: 15000 },
    { id: 'h13', slot: 0, n: 13, name: 'Frog hat', price: 800 }, { id: 'h14', slot: 0, n: 14, name: 'Crown of leaves', price: 1200 }, { id: 'g9', slot: 1, n: 9, name: 'Aviator glasses', price: 1500 },
    { id: 'n11', slot: 2, n: 11, name: 'Giant bow', price: 700 }, { id: 'n12', slot: 2, n: 12, name: 'Backpack', price: 2000 }, { id: 'h15', slot: 0, n: 15, name: 'Halo', price: 4000 },
    { id: 's1', slot: 3, n: 1, name: 'Striped', price: 1000 }, { id: 's2', slot: 3, n: 2, name: 'Polka dots', price: 1500 }, { id: 's3', slot: 3, n: 3, name: 'Rainbow', price: 4000 }, { id: 's4', slot: 3, n: 4, name: 'Golden', price: 8000 },
    // rx: a reaction (see emote.js)
    { id: 'r1', rx: 'clap', name: 'Bravo', price: 600 }, { id: 'r2', rx: 'nap', name: 'Nap', price: 600 }, { id: 'r3', rx: 'hmm', name: 'Hmm…', price: 900 }, { id: 'r4', rx: 'oops', name: 'Oops', price: 900 }, { id: 'r5', rx: 'flood', name: 'Flood', price: 1500 },
    { id: 'r6', rx: 'kiss', name: 'Big kiss', price: 1800 }, { id: 'r7', rx: 'party', name: 'Party time', price: 2200 }, { id: 'r8', rx: 'fire', name: 'On fire', price: 3000 }, { id: 'r9', rx: 'rocket', name: 'Rocket', price: 4500 }, { id: 'r10', rx: 'king', name: 'Majesty', price: 6000 },
    { id: 't1', slot: 4, n: 1, name: 'Fairy lights', price: 2500 }, { id: 't2', slot: 4, n: 2, name: 'Starry', price: 3500 },
    // The skins of the board, in the order of Art.SKINS.
    { id: 'b1', slot: 5, n: 1, name: 'Patchwork quilt', price: 2000 }, { id: 'b2', slot: 5, n: 2, name: 'Winter sweater', price: 2500 }, { id: 'b3', slot: 5, n: 3, name: 'Strawberries', price: 2500 },
    { id: 'b4', slot: 5, n: 4, name: 'Cookies', price: 3000 }, { id: 'b5', slot: 5, n: 5, name: 'Starry night', price: 5000 }, { id: 'b6', slot: 5, n: 6, name: 'Kittens', price: 8000 },
  ];
  const item = id => items.find(x => x.id === id);
  // What one saved round earned for the player pid: only their own rounds count (by), and each word once.
  const of = (r, pid) => !r || !['solo', 'daily', 'party'].includes(r.kind) || !Array.isArray(r.w) || !(r.t >= opens) || (r.by && r.by !== pid) ? 0
    : [...new Set(r.w.map(x => String(x?.[0] ?? '')))].reduce((s, w) => s + (/^[a-z]+$/.test(w) ? worth(w.length) : 0), 0);
  // The daily puzzle, paid the day after by place in the household. Alone there is nobody to beat, so it pays less.
  const daily = { from: '2026-12-30', places: [300, 200, 100], rest: 50, alone: 100 };
  const forPlace = (place, of) => of < 2 ? daily.alone : daily.places[place - 1] ?? daily.rest;
  const fresh = () => ({ earned: 0, bought: {} }), left = p => p.earned - Object.values(p.bought).reduce((s, x) => s + x.price, 0);
  // Buys in the purse p. Buying the same thing twice changes nothing. Returns why not, or ''.
  function buy(p, id, price) {
    const x = item(id); if (!x) return 'unknown';
    if (Object.hasOwn(p.bought, id)) return '';
    if (price !== x.price) return 'price';
    if (left(p) < x.price) return 'poor';
    p.bought[id] = { t: Date.now(), price: x.price }; return '';
  }
  return { opens, table, worth, items, item, of, daily, forPlace, fresh, left, buy };
})();
if (typeof module !== 'undefined') module.exports = Shop;
