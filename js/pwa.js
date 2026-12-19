/* Install ArenaX as an app: service worker + one install button for every browser.
   Loaded early, because Android's install event can fire before the page is ready.
   AxInstall.state()  'installed' | 'ready' (one tap) | 'ios' | 'menu' (browser menu) | 'desktop'
   AxInstall.run()    opens the install dialog, or shows the steps for this phone */
(function () {
  'use strict';
  let offer = null;
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const changed = () => document.dispatchEvent(new Event('ax-install'));

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; changed(); });
  window.addEventListener('appinstalled', () => { offer = null; changed(); });

  const asApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches ||
    (matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement && !document.webkitFullscreenElement);
  const state = () => asApp() ? 'installed' : offer ? 'ready' : iOS ? 'ios' : /Android/.test(ua) ? 'menu' : 'desktop';

  function steps(title, list) {
    const box = document.createElement('div');
    box.className = 'in-steps'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div><h2>' + title + '</h2><ol>' + list.map(s => '<li><span>' + s + '</span></li>').join('') + '</ol><button class="st-btn" type="button">Got it</button></div>';
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('button')) box.remove(); });
    document.body.appendChild(box);
    box.querySelector('button').focus({ preventScroll: true });
  }

  async function run() {
    if (offer) {
      const e = offer; offer = null;
      try { await e.prompt(); await e.userChoice; } catch (_) {}
      return changed();
    }
    if (iOS) return steps('Add ArenaX to your iPhone', ['Tap the Share button in Safari.', 'Choose Add to Home Screen.', 'Tap Add. ArenaX opens full screen from your home screen.']);
    if (/Android/.test(ua)) return steps('Install ArenaX on Android', ['Open the browser menu, the three dots at the top.', 'Tap Install app or Add to Home screen.', 'Confirm with Install.']);
    steps('Install ArenaX on this computer', ['Open this site in Chrome or Edge.', 'Click the install icon at the right end of the address bar.', 'Confirm with Install.']);
  }

  window.AxInstall = { state, run };
})();
