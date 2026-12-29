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
    const sw = navigator.serviceWorker, before = !!sw.controller;
    // A new version is used at once from the home screen. Anywhere else it waits for the next start, so no round is lost.
    sw.addEventListener('controllerchange', () => { if (before && Playing().view === 'home' && !Playing().party) location.reload(); });
    sw.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); return sw.ready; }).then(r => r.active.postMessage('fill')).catch(() => {});
  }
  if (document.querySelector('.home')) paint();
  return { button, go };
})();
window.Install = Install;
