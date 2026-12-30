// The reactions players send to the big screen: the companion itself takes off and flies up, each reaction in its own way.
// Five come with the game, the others are sold in the shop. Each player chooses the five on their phone.
const Emote = (() => {
  // mood and paws: how the companion looks (see art.js). prop: a square of rx.webp. bits: what it leaves behind on its way up.
  const all = {
    love: { name: 'Love', mood: 'love', bits: [['#ff3d63', '#ff8fa8'], ['heart']] },
    laugh: { name: 'Laughter', mood: 'laugh', bits: [['#6fc3f0', '#ffe066'], ['pom']] },
    shock: { name: 'Surprise', mood: 'shock', bits: [['#ffdf5e', '#fffaf0'], ['star']] },
    angry: { name: 'Anger', mood: 'angry', prop: 'cloud', many: 2, bits: [['#fffaf0', '#e8e0d4'], ['pom']] },
    sad: { name: 'Sadness', mood: 'sad', prop: 'drop', many: 2, bits: [['#7cc7f2', '#bfe4fa'], ['pom']] },
    clap: { name: 'Bravo', mood: 'happy', paws: 'clap', sound: 'applause', bits: [['#ffdf5e', '#ff8fc0', '#7ff0e2'], ['scrap', 'star']] },
    nap: { name: 'Nap', mood: 'sleep', prop: 'z', many: 3, sound: 'sad' },
    hmm: { name: 'Hmm…', mood: 'idle', paws: 'think', prop: 'ask', many: 1, sound: 'says' },
    oops: { name: 'Oops', mood: 'nervous', paws: 'hide', sound: 'bonk', bits: [['#fffaf0'], ['pom']] },
    flood: { name: 'Flood', mood: 'sad', prop: 'drop', many: 6, sound: 'sad', bits: [['#4aa8e0', '#9fd8f7'], ['pom']] },
    kiss: { name: 'Big kiss', mood: 'love', prop: 'kiss', many: 1, sound: 'love', bits: [['#ff3d63', '#ff8fa8', '#ffc2d0'], ['heart']] },
    party: { name: 'Party time', mood: 'laugh', hat: 2, sound: 'join', bits: [['#ff6f8e', '#ffd45c', '#4fc78f', '#43b4ea', '#a17cf2'], ['scrap', 'scrap', 'pom']], heavy: true },
    fire: { name: 'On fire', mood: 'angry', prop: 'flame', many: 3, sound: 'angry', bits: [['#ff7a3d', '#ffc23d', '#ffe78a'], ['pom']], heavy: true },
    rocket: { name: 'Rocket', mood: 'happy', prop: 'rocket', many: 1, sound: 'swish', bits: [['#ffab3d', '#fffaf0', '#cfc6dc'], ['pom']], heavy: true },
    king: { name: 'Majesty', mood: 'love', crown: 10, sound: 'crown', bits: [['#ffdf5e', '#fff6c4'], ['star']] },
  };
  const cells = ['z', 'ask', 'drop', 'flame', 'rocket', 'kiss', 'cloud', 'star'], free = ['love', 'laugh', 'shock', 'angry', 'sad'];
  const prop = (name, i = 0) => `<i class="rxp p-${name}" style="--at:${cells.indexOf(name)};--i:${i}"></i>`;
  const known = id => Object.hasOwn(all, id);
  // The companion in the pose of a reaction. still: the small picture for a button.
  function pose(id, cat, look, still) {
    const r = all[id], l = [...(look || [])]; if (r.hat) l[0] = r.hat;
    const body = Art.cat(cat, r.mood, r.crown || 0, l).replace('<svg ', `<svg ${r.paws ? `data-paws="${r.paws}" ` : ''}`), props = r.prop ? Array.from({ length: still ? 1 : r.many }, (_, i) => prop(r.prop, i)).join('') : '';
    return `<span class="rxd e-${id}">${id === 'king' ? '<b class="rxrays"></b>' : ''}${body}${props}</span>`;
  }
  // Small picture: a face for the five that come with the game, the whole pose for the others.
  const icon = (id, cat, look) => free.includes(id) ? Art.head(cat, id) : `<span class="rxicon">${pose(id, cat, look, true)}</span>`;
  // Takes off from x, y. small: on a phone, where it has less room.
  function fly(id, x, y, cat, look, small) {
    const r = all[id]; if (!r) return;
    const old = document.querySelectorAll('.emote'); if (old.length > 5) old[0].remove();
    const d = document.createElement('div'), size = small ? 104 : Math.min(230, Math.max(120, innerWidth * .135)); d.className = 'emote'; d.setAttribute('aria-hidden', 'true');
    x = Math.min(innerWidth - size * .6, Math.max(size * .6, x)); // never half off the screen
    d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;--up:${-Math.max(size * .9, Math.min(y - size * .62, innerHeight * (small ? .5 : .62)))}px`;
    d.innerHTML = `<div class="fly f-${id}">${pose(id, cat, look)}</div>`; document.body.append(d); setTimeout(() => d.remove(), Fx.still.matches ? 1600 : 2900);
    if (!r.bits || Fx.still.matches) return;
    const drop = () => { const b = d.isConnected && d.firstChild.getBoundingClientRect(); if (b) Fx.burst(b.left + b.width / 2, b.top + b.height * .75, r.heavy ? 6 : 4, r.bits[0], r.bits[1], .42); };
    [120, 420, 720, 1020, 1320, 1620, ...(r.heavy ? [270, 570, 870, 1170, 1470, 1920] : [])].forEach(t => setTimeout(drop, t));
  }
  // The five a player uses: what is not known or not theirs any more gives way to one that comes with the game.
  function five(list, mine) {
    const ok = [...new Set(Array.isArray(list) ? list : [])].filter(id => known(id) && (free.includes(id) || mine(id))).slice(0, 5);
    return [...ok, ...free.filter(id => !ok.includes(id))].slice(0, 5);
  }
  return { all, free, known, icon, pose, fly, five };
})();
