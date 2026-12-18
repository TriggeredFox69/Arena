/* ArenaX welcome tour: runs once after sign-up (index.html?welcome=1).
   Spotlights the real controls (bottom bar on phones, side menu on desktop),
   then sends the new player to the P2P Market to get their first AX. */
(function () {
  'use strict';
  const I = (n) => (window.ic ? window.ic(n) : '');
  const isPhone = () => matchMedia('(max-width: 1180px)').matches;
  const nav = (s) => isPhone() ? `.bottom-nav .bn-item[data-section="${s}"]` : `#sidebar .nav-btn[data-section="${s}"]`;

  const STEPS = [
    { icon: 'coins', title: 'Your AX balance', text: 'AX is the arena currency. 1 AX = ₨10. You use it to enter matches, and winnings land here.', target: () => '.topbar-right .pill.gold' },
    { icon: 'game-controller', title: 'Games', text: '8 Ball Pool, Ludo, Chess, Carrom, Checkers and Glow Hockey. Play the AI for free or wager AX against real players.', target: () => nav('games') },
    { icon: 'arrows-left-right', title: 'P2P Market', text: 'Buy AX from other players with JazzCash, Easypaisa or bank transfer. The seller\'s AX sits in escrow until you pay.', target: () => nav('marketplace') },
    { icon: 'wallet', title: 'Wallet', text: 'See your balance, send AX to a friend by UID and request withdrawals.', target: () => nav('wallet') },
    { icon: 'chats-circle', title: 'Chat', text: 'Talk to the whole arena, find opponents and add friends.', target: () => nav('chat') },
    { icon: 'bell-simple', title: 'Notifications', text: 'Trade updates, friend requests and rewards show up here.', target: () => '#notifBellBtn' }
  ];

  let i = -1, layer, hole, card, onResize;

  function visible(sel) {
    const el = sel && document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width && r.height ? el : null;
  }

  function build() {
    layer = document.createElement('div');
    layer.className = 'axt';
    layer.innerHTML = '<div class="axt-hole"></div><div class="axt-card" role="dialog" aria-modal="true" aria-live="polite"></div>';
    document.body.appendChild(layer);
    hole = layer.querySelector('.axt-hole');
    card = layer.querySelector('.axt-card');
    onResize = () => place();
    addEventListener('resize', onResize);
    document.body.classList.add('axt-on');
  }

  function close() {
    if (!layer) return;
    removeEventListener('resize', onResize);
    layer.classList.add('out');
    const l = layer; layer = null;
    setTimeout(() => l.remove(), 200);
    document.body.classList.remove('axt-on');
  }

  function finish(goMarket) {
    try { localStorage.setItem('arenax_tour_done', '1'); } catch (_) {}
    close();
    if (goMarket && typeof window.switchSection === 'function') window.switchSection('marketplace');
  }

  function dots() {
    return '<div class="axt-dots">' + STEPS.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}"></i>`).join('') + '</div>';
  }

  function intro(name) {
    layer.classList.add('center');
    hole.style.cssText = '';
    card.style.cssText = '';
    card.className = 'axt-card intro';
    card.innerHTML = `
      <div class="axt-badge">${I('sparkle')}</div>
      <h3>Welcome to ArenaX${name ? ', ' + name : ''}</h3>
      <p>Your account is ready. Take a 30-second tour, then get your first AX and jump into a match.</p>
      <div class="axt-path">
        <span>${I('flag')}Tour</span><b></b><span>${I('arrows-left-right')}Buy AX</span><b></b><span>${I('game-controller')}Play</span>
      </div>
      <div class="axt-actions"><button class="axt-ghost" data-skip>Skip</button><button class="axt-primary" data-next>Start tour ${I('arrow-right')}</button></div>`;
    bind();
  }

  function outro() {
    i = STEPS.length;
    layer.classList.add('center');
    hole.style.cssText = '';
    card.style.cssText = '';
    card.className = 'axt-card intro';
    card.innerHTML = `
      <div class="axt-badge">${I('arrows-left-right')}</div>
      <h3>First step: get some AX</h3>
      <p>Matches cost AX to enter. Buy your first AX from a trader in the P2P Market, then head to Games.</p>
      <div class="axt-actions"><button class="axt-ghost" data-later>Later</button><button class="axt-primary" data-market>Go to P2P Market ${I('arrow-right')}</button></div>`;
    bind();
  }

  function show(k) {
    i = k;
    if (i >= STEPS.length) return outro();
    const step = STEPS[i];
    const el = visible(step.target());
    if (!el) return show(i + 1); // control not on screen at this size: skip it
    layer.classList.remove('center');
    card.className = 'axt-card';
    card.innerHTML = `
      <div class="axt-head"><span class="axt-ico">${I(step.icon)}</span><small>${i + 1} of ${STEPS.length}</small><button class="axt-x" data-skip aria-label="Skip tour">${I('x')}</button></div>
      <h3>${step.title}</h3>
      <p>${step.text}</p>
      <div class="axt-foot">${dots()}<div class="axt-actions">${i ? '<button class="axt-ghost" data-back>Back</button>' : ''}<button class="axt-primary" data-next>${i === STEPS.length - 1 ? 'Finish' : 'Next'}</button></div></div>`;
    bind();
    place();
  }

  function place() {
    if (!layer || layer.classList.contains('center') || i < 0 || i >= STEPS.length) return;
    const el = visible(STEPS[i].target());
    if (!el) return;
    const r = el.getBoundingClientRect(), pad = 6;
    hole.style.cssText = `top:${r.top - pad}px;left:${r.left - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    const vw = innerWidth, vh = innerHeight, cw = Math.min(340, vw - 24);
    card.style.width = cw + 'px';
    const ch = card.offsetHeight;
    let top = r.bottom + 14;
    if (top + ch > vh - 12) top = Math.max(12, r.top - ch - 14);
    let left = r.left + r.width / 2 - cw / 2;
    left = Math.max(12, Math.min(left, vw - cw - 12));
    card.style.top = top + 'px';
    card.style.left = left + 'px';
  }

  function bind() {
    const on = (sel, fn) => { const b = card.querySelector(sel); if (b) b.onclick = fn; };
    on('[data-next]', () => show(i + 1));
    on('[data-back]', () => show(i - 1));
    on('[data-skip]', () => finish(true));
    on('[data-later]', () => finish(false));
    on('[data-market]', () => finish(true));
    const p = card.querySelector('[data-next],[data-market]');
    if (p) setTimeout(() => p.focus({ preventScroll: true }), 30);
  }

  function start() {
    if (layer) return;
    if (typeof window.switchSection === 'function') window.switchSection('dashboard');
    let name = '';
    try { name = (JSON.parse(localStorage.getItem('arenax_user') || '{}').username) || ''; } catch (_) {}
    build();
    i = -1;
    intro(name);
  }

  addEventListener('keydown', (e) => {
    if (!layer) return;
    if (e.key === 'Escape') finish(true);
    if (e.key === 'ArrowRight') show(i + 1);
    if (e.key === 'ArrowLeft' && i > 0) show(i - 1);
  });

  window.AxTour = { start };
})();
