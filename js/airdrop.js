/* ArenaX airdrop page: miner, cloud mining plans, airdrop games, check-in, lucky box,
   challenges, invites, leaderboard.
   The server works out every amount (backend/src/routes/airdrop-supabase.js);
   this file shows it and counts the miner up between two updates. */
(function () {
  'use strict';
  const HOUR = 36e5, DAY = 864e5, TICKS = 60;
  let S = null, skew = 0, busy = false, failed = false, timer = 0, loading = null;

  const root = () => document.getElementById('adRoot');
  const $ = (s, r) => (r || root()).querySelector(s);
  const I = n => `<svg class="ic" aria-hidden="true"><use href="#ic-${n}"/></svg>`;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = n => Math.floor(Number(n) || 0).toLocaleString('en-US');
  const short = n => n >= 1e9 ? +(n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? +(n / 1e3).toFixed(1) + 'K' : N(n);
  const now = () => Date.now() + skew;
  const visible = () => !!(root() && root().closest('.section-view.active'));
  const span = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60); return h >= 48 ? Math.floor(h / 24) + ' days' : h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; };
  const say = (t, type) => window.axToast && window.axToast(t, type);

  function accept(r) {
    if (!r || !r.success || !r.mining) return false;
    skew = r.now - Date.now(); S = r; failed = false;
    if (Number.isFinite(r.newBalance)) axWallet.set(r.newBalance);
    paint();
    return true;
  }
  function sync() {
    if (!localStorage.getItem('arenax_token')) return Promise.resolve();
    return loading || (loading = axApi('GET', '/airdrop/status').then(r => {
      if (busy) return; // an action is on its way and brings newer numbers
      if (!accept(r) && !S) { failed = true; paint(); }
      return useLink();
    }).finally(() => { loading = null; }));
  }
  async function act(path, body, btn) {
    if (busy) return null;
    busy = true; if (btn) { btn.disabled = true; btn.classList.add('wait'); }
    const r = await axApi('POST', '/airdrop/' + path, body);
    busy = false;
    if (accept(r)) return r;
    say((r && (r.message || r.error)) || 'Something went wrong. Try again.', 'error');
    if (btn) { btn.disabled = false; btn.classList.remove('wait'); }
    if (r && r.status === 409) sync();
    return null;
  }

  // A friend's link (?ref=CODE) is kept until this account can use it.
  try { const c = new URLSearchParams(location.search).get('ref'); if (c && /^AX[0-9A-F]{6}$/i.test(c)) localStorage.setItem('arenax_ref', c.toUpperCase()); } catch (_) {}
  async function useLink() {
    const code = localStorage.getItem('arenax_ref');
    if (!code || !S || busy) return;
    localStorage.removeItem('arenax_ref');
    if (!S.invite.canUse || code === S.invite.code) return;
    const r = await act('invite', { code });
    if (r && r.got) say('Invite bonus: +' + N(r.got) + ' AXLITE');
  }

  /* ---------- page ---------- */
  // Small airdrop games. Give one a `url` when it is ready and its card starts working.
  const GAMES = [
    { name: 'Tap Rush', text: 'Tap fast before time runs out', icon: 'lightning-fill', url: '' },
    { name: 'Coin Catch', text: 'Catch falling coins', icon: 'coins', url: '' },
    { name: 'Gem Hunt', text: 'Find the hidden gems', icon: 'diamond', url: '' },
    { name: 'Rocket Run', text: 'Fly as far as you can', icon: 'rocket-launch', url: '' }
  ];

  function paint() {
    const el = root(); if (!el) return;
    if (!S) {
      el.innerHTML = failed
        ? `<div class="ad-empty"><p>The airdrop could not load.</p><button class="ad-btn gold" data-do="retry">Try again</button></div>`
        : `<div class="ad-empty">${I('circle-notch')}<p>Starting your miner</p></div>`;
      return;
    }
    if (el.contains(document.activeElement) && document.activeElement.id === 'adCode' && document.activeElement.value) return tick(); // don't wipe a code being typed
    el.innerHTML = `<div class="ad-main">${miner()}${running()}${plans()}${games()}</div><div class="ad-side">${checkin()}${box()}${missions()}${invite()}${board()}${pool()}</div>`;
    tick();
  }

  const speed = c => c.total / ((c.end - c.start) / HOUR);
  const R = n => n < 100 ? String(+n.toFixed(1)) : N(n);

  function miner() {
    const m = S.mining, n = m.running.length;
    const ticks = Array.from({ length: TICKS }, (_, i) => `<line x1="120" y1="8" x2="120" y2="${i % 15 ? 19 : 24}" transform="rotate(${i * 360 / TICKS} 120 120)"/>`).join('');
    return `<section class="ad-card ad-miner o1 ${n ? 'paid' : ''}" aria-label="Your miner">
      <div class="ad-top">
        <div><small>Your AXLITE</small><b>${N(S.pool.personalFarmed)}</b></div>
        <span class="ad-chip">${n ? `${I('lightning-fill')}<span>${n === 1 ? '1 plan running' : n + ' plans running'}</span>` : '<span>Free miner</span>'}</span>
      </div>
      <div class="ad-dial">
        <svg viewBox="0 0 240 240" aria-hidden="true"><g class="ad-ticks">${ticks}</g><circle class="ad-sweep" cx="120" cy="120" r="94"/></svg>
        <div class="ad-count"><small>In your miner</small><strong id="adAmount">0</strong><span id="adRate"></span></div>
      </div>
      <p class="ad-full" id="adFull"></p>
      <button class="ad-btn gold big" id="adCollect" data-do="collect">Collect</button>
    </section>`;
  }

  function running() {
    const list = S.mining.running; if (!list.length) return '';
    return `<section class="ad-card ad-run o2"><header><h3>Your plans</h3></header><ul>${list.map((c, i) => `<li>
      <div><b>${E(c.name)}</b><small>${span(c.end - now())} left</small></div>
      <i class="ad-bar"><i data-run="${i}"></i></i>
      <p><span data-runtext="${i}"></span></p></li>`).join('')}</ul></section>`;
  }

  function plans() {
    return `<section class="ad-sec o5" id="adPlans">
      <header><h3>Cloud mining</h3><p>1 AX mines ${N(S.perAx)} AXLITE. You can run several plans at once, and they keep mining even when your free miner is full.</p></header>
      <div class="ad-plans">${S.plans.map(p => `<article class="ad-card ad-plan">
          <div class="ad-ptop"><h4>${E(p.name)}</h4><small>${p.days} days</small></div>
          <strong>${short(p.total)}</strong><small>AXLITE</small>
          <button class="ad-btn gold" data-do="plan" data-id="${p.id}" aria-label="${E(p.name)}, ${N(p.price)} AX" ${S.plansFull ? 'disabled' : ''}>${N(p.price)} AX</button>
        </article>`).join('')}</div>
    </section>`;
  }

  function games() {
    return `<section class="ad-sec o7">
      <header><h3>Airdrop games</h3><p>Small games that pay AXLITE. New ones are on the way.</p></header>
      <div class="ad-games">${GAMES.map((g, i) => `<article class="ad-game ad-g${i % 4} ${g.url ? '' : 'ad-soon'}">
        <span class="ad-gico">${I(g.icon)}</span><h4>${E(g.name)}</h4><p>${E(g.text)}</p>
        ${g.url ? `<button class="ad-btn gold sm" data-do="open" data-id="${i}">Play</button>` : '<em>Coming soon</em>'}
      </article>`).join('')}</div>
    </section>`;
  }

  function checkin() {
    const c = S.checkin, done = Math.min(c.streak, 7);
    return `<section class="ad-card ad-check o3">
      <header><h3>Daily check-in</h3><span>${c.streak ? c.streak + (c.streak === 1 ? ' day in a row' : ' days in a row') : 'Start a streak'}</span></header>
      <ol>${c.days.map((r, i) => `<li class="${i < done ? 'done' : ''} ${!c.today && i === Math.min(done, 6) ? 'next' : ''}"><small>Day ${i + 1}</small>${i < done ? I('check-circle-fill') : I('gift')}<b>${short(r)}</b></li>`).join('')}</ol>
      <button class="ad-btn ${c.today ? '' : 'gold'} wide" data-do="checkin" ${c.today ? 'disabled' : ''}>${c.today ? 'Come back tomorrow' : 'Check in for ' + N(c.reward) + ' AXLITE'}</button>
    </section>`;
  }

  function box() {
    const b = S.box;
    return `<section class="ad-card ad-box o4 ${b.got ? 'open' : ''}">
      <span class="ad-ico">${I('gift')}</span>
      <div><h3>Lucky box</h3><p>${b.got ? `You won ${N(b.got)} AXLITE today` : `Win ${N(b.min)} to ${N(b.max)} AXLITE, free every day`}</p></div>
      ${b.got ? `<span class="ad-done">${I('check-circle-fill')}<span>Opened</span></span>` : '<button class="ad-btn gold" data-do="box">Open</button>'}
    </section>`;
  }

  function missions() {
    const group = (period, title, end) => `<div class="ad-group"><h4>${title}</h4><small>New in ${span(end - now())}</small></div><ul>${S.tasks.filter(t => t.period === period).map(t => {
      const full = t.current >= t.target;
      const right = t.claimed ? `<span class="ad-done">${I('check-circle-fill')}<span>Claimed</span></span>`
        : full ? `<button class="ad-btn gold sm" data-do="task" data-id="${t.id}">Claim</button>`
          : t.go ? `<button class="ad-btn sm" data-do="go" data-id="${t.go}">Play</button>` : `<span class="ad-prog">${t.current} / ${t.target}</span>`;
      return `<li class="${t.claimed ? 'claimed' : ''}"><span class="ad-ico">${I(t.icon)}</span><div><b>${E(t.name)}</b><p>+${N(t.reward)} AXLITE</p>${t.claimed || t.target < 2 ? '' : `<i class="ad-bar"><i style="width:${t.current / t.target * 100}%"></i></i>`}</div>${right}</li>`;
    }).join('')}</ul>`;
    return `<section class="ad-card ad-tasks o6"><header><h3>Mini challenges</h3></header>${group('day', 'Today', S.resets.day)}${group('week', 'This week', S.resets.week)}</section>`;
  }

  function invite() {
    const v = S.invite;
    return `<section class="ad-card ad-invite o8">
      <header><h3>Invite friends</h3></header>
      <p>You both get ${N(v.bonus)} AXLITE, and you earn ${v.percent}% of everything your friend mines. Your friend loses nothing.</p>
      <div class="ad-two"><div><b>${N(v.count)}</b><small>Friends joined</small></div><div><b>${N(v.earned)}</b><small>AXLITE earned</small></div></div>
      <div class="ad-code"><b data-raw>${E(v.code)}</b><button class="ad-btn" data-do="copy">Copy</button><button class="ad-btn gold" data-do="share">Share</button></div>
      ${v.canUse ? `<form class="ad-use"><label for="adCode">Did a friend invite you?</label><div><input id="adCode" maxlength="8" placeholder="AX123ABC" autocomplete="off" autocapitalize="characters" dir="ltr"><button class="ad-btn" type="submit">Use code</button></div></form>` : ''}
    </section>`;
  }

  function board() {
    const b = S.board; if (!b.top.length) return '';
    return `<section class="ad-card ad-board o9"><header><h3>Top miners</h3><span>${b.rank ? 'You are #' + N(b.rank) : ''}</span></header>
      <ol>${b.top.map((x, i) => `<li class="${x.me ? 'me' : ''}"><i>${i + 1}</i><b data-raw>${E(x.name)}</b><span>${short(x.amount)}</span></li>`).join('')}</ol></section>`;
  }

  function pool() {
    const p = S.pool, pct = p.farmed / p.totalSupply * 100;
    return `<section class="ad-card ad-pool o10">
      <header><h3>Community pool</h3><span>${pct.toFixed(2)}% mined</span></header>
      <i class="ad-bar"><i style="width:${Math.max(pct, .6)}%"></i></i>
      <div class="ad-two"><div><b>${short(p.farmed)}</b><small>Mined by everyone</small></div><div><b>${short(p.remaining)}</b><small>Left to mine</small></div></div>
      <p class="ad-note">There will only ever be 10B AXLITE. It has no cash value today: you can't sell it, send it or withdraw it.</p>
    </section>`;
  }

  /* ---------- miner clock ---------- */
  function held() {
    const m = S.mining, t = now(), ms = (a, b) => Math.max(0, b - a);
    return m.amount + ms(S.now, Math.min(t, m.fullAt)) / HOUR * m.freeRate
      + m.running.reduce((n, c) => n + ms(S.now, Math.min(t, c.end)) / HOUR * speed(c), 0);
  }
  let lit = -1;
  function tick() {
    const amount = S && $('#adAmount'); if (!amount) return;
    const m = S.mining, t = now(), freeFull = t >= m.fullAt, live = m.running.filter(c => c.end > t), h = held();
    const share = Math.min(1, (t - m.start) / (m.fullAt - m.start)), stopped = S.pool.closed || (freeFull && !live.length);
    amount.textContent = h < 1e5 ? h.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : N(h);
    $('#adRate').textContent = stopped ? '' : '+' + R((freeFull ? 0 : m.freeRate) + live.reduce((n, c) => n + speed(c), 0)) + ' per hour';
    const lines = root().querySelectorAll('.ad-ticks line'), n = Math.floor(share * TICKS);
    if (n !== lit || !lines[0].dataset.set) { lit = n; lines.forEach((l, i) => l.classList.toggle('on', i < n)); lines[0].dataset.set = 1; }
    $('.ad-miner').classList.toggle('full', stopped);
    $('#adFull').textContent = S.pool.closed ? 'All 10B AXLITE have been mined.'
      : !freeFull ? (live.length ? 'Free miner full in ' : 'Full in ') + span(m.fullAt - t)
        : live.length ? 'Your free miner is full. Your plans keep mining.' : 'Your miner is full and has stopped. Collect to start it again.';
    m.running.forEach((c, i) => {
      const k = Math.min(1, Math.max(0, (t - c.start) / (c.end - c.start))), bar = $(`[data-run="${i}"]`);
      bar.style.width = k * 100 + '%'; $(`[data-runtext="${i}"]`).textContent = N(c.total * k) + ' of ' + N(c.total) + ' AXLITE';
    });
    const b = $('#adCollect'), wait = m.collectAt - t;
    if (!b.classList.contains('wait')) { b.disabled = wait > 0 || S.pool.closed; b.textContent = wait > 0 ? 'Collect in ' + span(wait) : 'Collect'; }
  }

  /* ---------- buying a plan ---------- */
  function sheet(id) {
    const p = S.plans.find(x => x.id === id); if (!p || S.plansFull) return;
    // One key per opened sheet: sending it twice never charges twice.
    const key = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
    const bal = axWallet.get(), poor = bal < p.price, back = document.activeElement;
    const w = document.createElement('div');
    w.className = 'ad-sheet';
    w.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="adSheetT">
      <button class="ad-x" data-x aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      <h3 id="adSheetT">${E(p.name)} plan</h3>
      <div class="ad-times">${N(p.total)}</div><small>AXLITE</small>
      <dl>
        <div><dt>Time</dt><dd>${p.days} days</dd></div>
        <div><dt>Mining speed</dt><dd>${R(p.total / (p.days * 24))} per hour</dd></div>
        <div class="sum"><dt>You pay</dt><dd>${N(p.price)} AX</dd></div>
        <div><dt>Your balance</dt><dd class="${poor ? 'bad' : ''}">${N(bal)} AX</dd></div>
      </dl>
      ${poor ? `<button class="ad-btn gold big" data-buyax>Buy AX</button>` : `<button class="ad-btn gold big" data-pay>Pay ${N(p.price)} AX</button>`}
      <p class="ad-note">Paid once. It does not renew by itself, and it can't be refunded. AXLITE has no cash value today, so buy this for faster mining, not as an investment.</p>
    </div>`;
    const close = () => { document.removeEventListener('keydown', onKey); w.classList.remove('in'); setTimeout(() => w.remove(), 200); if (back && back.isConnected) back.focus(); };
    const onKey = e => {
      if (e.key === 'Escape' && !busy) close();
      if (e.key === 'Tab') { const f = [...w.querySelectorAll('button:not(:disabled)')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    };
    w.addEventListener('click', async e => {
      if (e.target === w || e.target.closest('[data-x]')) { if (!busy) close(); return; }
      if (e.target.closest('[data-buyax]')) { close(); return switchSection('marketplace'); }
      const pay = e.target.closest('[data-pay]'); if (!pay) return;
      const r = await act('subscribe', { plan: p.id, key, price: p.price }, pay);
      if (!r) return;
      close(); say(p.name + ' plan is running');
      $('.ad-miner').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(w); w.offsetWidth; w.classList.add('in');
    w.querySelector('[data-pay],[data-buyax]').focus({ preventScroll: true });
  }

  /* ---------- actions ---------- */
  const link = () => location.origin + '/?ref=' + S.invite.code;
  const copy = async (t, msg) => { try { await navigator.clipboard.writeText(t); say(msg); } catch (_) { say(t); } };
  const DO = {
    retry() { failed = false; paint(); sync(); },
    async collect(b) { const r = await act('collect', {}, b); if (r) { say('+' + N(r.got) + ' AXLITE collected'); $('.ad-miner').classList.add('pop'); } },
    plan(b) { sheet(b.dataset.id); },
    async checkin(b) { const r = await act('checkin', {}, b); if (r) say('+' + N(r.got) + ' AXLITE'); },
    async box(b) { const r = await act('box', {}, b); if (r) { say('You won ' + N(r.got) + ' AXLITE'); $('.ad-box').classList.add('pop'); } },
    open(b) { location.href = GAMES[b.dataset.id].url; },
    async task(b) { const r = await act('task', { id: b.dataset.id }, b); if (r) say('+' + N(r.got) + ' AXLITE'); },
    go(b) { switchSection(b.dataset.id); },
    copy() { copy(S.invite.code, 'Code copied'); },
    share() {
      if (navigator.share) navigator.share({ title: 'ArenaX', text: 'Play with me on ArenaX. My invite code is ' + S.invite.code, url: link() }).catch(() => {});
      else copy(link(), 'Invite link copied');
    }
  };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#adRoot [data-do]'); if (b && !b.disabled) DO[b.dataset.do](b); });
  document.addEventListener('submit', async e => {
    if (!e.target.matches('.ad-use')) return;
    e.preventDefault();
    const i = document.getElementById('adCode'), code = i.value.trim().toUpperCase();
    if (!/^AX[0-9A-F]{6}$/.test(code)) return say('A code looks like AX123ABC', 'error');
    i.blur();
    const r = await act('invite', { code }, e.target.querySelector('button'));
    if (r) say('Invite bonus: +' + N(r.got) + ' AXLITE');
  });

  function show() { // the page was opened
    paint(); sync(); clearInterval(timer);
    let n = 0;
    timer = setInterval(() => {
      if (!visible()) return clearInterval(timer);
      if (document.hidden) return;
      tick();
      if (++n % 30 === 0 && !busy && !document.querySelector('.ad-sheet')) sync();
    }, 1000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible()) sync(); });
  window.AxAirdrop = { show, sync };
})();
