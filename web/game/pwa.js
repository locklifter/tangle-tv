// The website version can be installed as an app. Only server.js loads this file: claude.ai and the TV app do without it.
const Install = (() => {
  let ask = null;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const button = () => !installed() && (ask || (apple && isSecureContext)) ? `<div class="install" id="install"><button class="btn line" data-act="install">${T('Install Tangle')}</button><span role="status"></span></div>` : '';
  // The browser says when it is ready, often after the first screen is drawn.
  function paint() {
    const old = document.getElementById('install'); if (old) old.remove();
    document.querySelector('.home .modes')?.insertAdjacentHTML('beforebegin', button());
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; paint(); });
  addEventListener('appinstalled', () => { ask = null; paint(); });
  async function go() {
    if (!ask) { document.querySelector('#install span').textContent = T('Tap Share, then “Add to Home Screen”.'); return; }
    const a = ask; ask = null; a.prompt(); await a.userChoice.catch(() => {}); paint();
  }
  if ('serviceWorker' in navigator && isSecureContext) {
    const sw = navigator.serviceWorker; let before = !!sw.controller; // on a first visit, the first one to take over is not an update
    // A new version is used as soon as nothing can be lost: on the home screen, or in a party between two rounds, which the
    // phone then joins again by itself. When the party runs another version, the phone looks for a new one at once; otherwise every three minutes while it is in view.
    let fresh = false, looked = 0; const born = Date.now(); const swap = () => { if (!fresh) return; if (Playing().calm) { fresh = false; Fresh.renew(); } else Fresh.note(true); };
    sw.addEventListener('controllerchange', () => { fresh = before; before = true; swap(); });
    setInterval(() => { swap(); if (!document.hidden && !fresh && Date.now() - (Playing().behind ? looked : looked || born) > (Playing().behind ? 15000 : 180000)) { looked = Date.now(); sw.getRegistration().then(r => r?.update()).catch(() => {}); } }, 1000);
    sw.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); return sw.ready; }).then(r => r.active.postMessage('fill')).catch(() => {});
  }
  if (document.querySelector('.home')) paint();
  return { button, go };
})();
window.Install = Install;
