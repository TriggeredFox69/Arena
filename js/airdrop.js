/* ArenaX airdrop page: miner, cloud mining plans, check-in, missions, invites.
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
  function paint() {
    const el = root(); if (!el) return;
    if (!S) {
      el.innerHTML = failed
        ? `<div class="ad-empty"><p>The airdrop could not load.</p><button class="ad-btn gold" data-do="retry">Try again</button></div>`
        : `<div class="ad-empty">${I('circle-notch')}<p>Starting your miner</p></div>`;
      return;
    }
    if (el.contains(document.activeElement) && document.activeElement.id === 'adCode' && document.activeElement.value) return tick(); // don't wipe a code being typed
    el.innerHTML = `<div class="ad-main">${miner()}${plans()}</div><div class="ad-side">${checkin()}${missions()}${invite()}${pool()}</div>`;
    tick();
  }

  function miner() {
    const m = S.mining;
    const ticks = Array.from({ length: TICKS }, (_, i) => `<line x1="120" y1="8" x2="120" y2="${i % 15 ? 19 : 24}" transform="rotate(${i * 360 / TICKS} 120 120)"/>`).join('');
    return `<section class="ad-card ad-miner ${m.plan ? 'paid' : ''}" aria-label="Your miner">
      <div class="ad-top">
        <div><small>Your AXLITE</small><b>${N(S.pool.personalFarmed)}</b></div>
        <span class="ad-chip">${m.plan ? `${I('lightning-fill')}<span>${E(m.plan.name)}</span><i>${span(m.plan.end - now())} left</i>` : '<span>Free miner</span>'}</span>
      </div>
      <div class="ad-dial">
        <svg viewBox="0 0 240 240" aria-hidden="true"><g class="ad-ticks">${ticks}</g><circle class="ad-sweep" cx="120" cy="120" r="94"/></svg>
        <div class="ad-count"><small>In your miner</small><strong id="adAmount">0</strong><span>+${N(m.rate)} per hour</span></div>
      </div>
      <p class="ad-full" id="adFull"></p>
      <button class="ad-btn gold big" id="adCollect" data-do="collect">Collect</button>
    </section>`;
  }

  function plans() {
    return `<section class="ad-sec" id="adPlans">
      <header><h3>Cloud mining</h3><p>Rent a faster miner for 30 days. It holds 24 hours of mining, so you only need to collect once a day.</p></header>
      <div class="ad-plans">${S.plans.map(p => {
        const on = S.mining.plan && S.mining.plan.id === p.id;
        const label = p.kind === 'extend' ? 'Add 30 days' : p.kind === 'upgrade' ? 'Upgrade' : 'Start';
        return `<article class="ad-card ad-plan ${on ? 'on' : ''}">
          <div class="ad-times">${p.times}x</div>
          <div class="ad-pinfo"><h4><span>${E(p.name)}</span>${on ? '<em>Active</em>' : ''}</h4>
            <p>${N(p.rate)} AXLITE per hour</p><p>${short(p.total)} AXLITE in 30 days</p></div>
          <div class="ad-buy"><b>${N(p.price)} AX</b>${p.blocked
            ? `<small>${on ? 'Paid ahead' : 'After your plan ends'}</small>`
            : `<button class="ad-btn ${on ? '' : 'gold'}" data-do="plan" data-id="${p.id}">${label}</button>`}</div>
        </article>`;
      }).join('')}</div>
    </section>`;
  }

  function checkin() {
    const c = S.checkin, done = Math.min(c.streak, 7);
    return `<section class="ad-card ad-check">
      <header><h3>Daily check-in</h3><span>${c.streak ? c.streak + (c.streak === 1 ? ' day in a row' : ' days in a row') : 'Start a streak'}</span></header>
      <ol>${c.days.map((r, i) => `<li class="${i < done ? 'done' : ''} ${!c.today && i === Math.min(done, 6) ? 'next' : ''}"><small>Day ${i + 1}</small>${i < done ? I('check-circle-fill') : I('gift')}<b>${short(r)}</b></li>`).join('')}</ol>
      <button class="ad-btn ${c.today ? '' : 'gold'} wide" data-do="checkin" ${c.today ? 'disabled' : ''}>${c.today ? 'Come back tomorrow' : 'Check in for ' + N(c.reward) + ' AXLITE'}</button>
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
    return `<section class="ad-card ad-tasks"><header><h3>Missions</h3></header>${group('day', 'Today', S.resets.day)}${group('week', 'This week', S.resets.week)}</section>`;
  }

  function invite() {
    const v = S.invite;
    return `<section class="ad-card ad-invite">
      <header><h3>Invite friends</h3><span>${v.count === 1 ? '1 joined' : v.count + ' joined'}</span></header>
      <p>You both get ${N(v.bonus)} AXLITE when a new player uses your code.</p>
      <div class="ad-code"><b data-raw>${E(v.code)}</b><button class="ad-btn" data-do="copy">Copy</button><button class="ad-btn gold" data-do="share">Share</button></div>
      ${v.canUse ? `<form class="ad-use"><label for="adCode">Did a friend invite you?</label><div><input id="adCode" maxlength="8" placeholder="AX123ABC" autocomplete="off" autocapitalize="characters" dir="ltr"><button class="ad-btn" type="submit">Use code</button></div></form>` : ''}
    </section>`;
  }

  function pool() {
    const p = S.pool, pct = p.farmed / p.totalSupply * 100;
    return `<section class="ad-card ad-pool">
      <header><h3>Community pool</h3><span>${pct.toFixed(2)}% mined</span></header>
      <i class="ad-bar"><i style="width:${Math.max(pct, .6)}%"></i></i>
      <div class="ad-two"><div><b>${short(p.farmed)}</b><small>Mined by everyone</small></div><div><b>${short(p.remaining)}</b><small>Left to mine</small></div></div>
      <p class="ad-note">There will only ever be 10B AXLITE. It has no cash value today: you can't sell it, send it or withdraw it.</p>
    </section>`;
  }

  /* ---------- miner clock ---------- */
  function held() {
    const m = S.mining, t = Math.min(now(), m.fullAt);
    return m.amount + Math.max(0, t - S.now) / HOUR * m.rate;
  }
  let lit = -1;
  function tick() {
    const amount = S && $('#adAmount'); if (!amount) return;
    const m = S.mining, t = now(), full = t >= m.fullAt || S.pool.closed, share = Math.min(1, (t - m.start) / (m.fullAt - m.start));
    amount.textContent = N(held());
    const lines = root().querySelectorAll('.ad-ticks line'), n = Math.floor(share * TICKS);
    if (n !== lit || !lines[0].dataset.set) { lit = n; lines.forEach((l, i) => l.classList.toggle('on', i < n)); lines[0].dataset.set = 1; }
    $('.ad-miner').classList.toggle('full', full);
    $('#adFull').textContent = S.pool.closed ? 'All 10B AXLITE have been mined.' : full ? 'Your miner is full and has stopped. Collect to start it again.' : 'Full in ' + span(m.fullAt - t);
    const b = $('#adCollect'), wait = m.collectAt - t;
    if (!b.classList.contains('wait')) { b.disabled = wait > 0 || S.pool.closed; b.textContent = wait > 0 ? 'Collect in ' + span(wait) : 'Collect'; }
  }

  /* ---------- buying a plan ---------- */
  function sheet(id) {
    const p = S.plans.find(x => x.id === id); if (!p || p.blocked) return;
    // One key per opened sheet: sending it twice never charges twice.
    const key = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
    const bal = axWallet.get(), poor = bal < p.pay, back = document.activeElement;
    const w = document.createElement('div');
    w.className = 'ad-sheet';
    w.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="adSheetT">
      <button class="ad-x" data-x aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      <div class="ad-times">${p.times}x</div>
      <h3 id="adSheetT">${p.kind === 'extend' ? 'Add 30 days' : E(p.name) + ' miner'}</h3>
      <dl>
        <div><dt>Mining speed</dt><dd>${N(p.rate)} per hour</dd></div>
        <div><dt>Runs until</dt><dd>${new Date(p.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
        <div><dt>Price</dt><dd>${N(p.price)} AX</dd></div>
        ${p.credit ? `<div><dt>Unused days on your old plan</dt><dd class="good">-${N(p.credit)} AX</dd></div>` : ''}
        <div class="sum"><dt>You pay</dt><dd>${N(p.pay)} AX</dd></div>
        <div><dt>Your balance</dt><dd class="${poor ? 'bad' : ''}">${N(bal)} AX</dd></div>
      </dl>
      ${poor ? `<button class="ad-btn gold big" data-buyax>Buy AX</button>` : `<button class="ad-btn gold big" data-pay>Pay ${N(p.pay)} AX</button>`}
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
      const r = await act('subscribe', { plan: p.id, key, price: p.pay }, pay);
      if (!r) return;
      close(); say(p.name + ' miner is running');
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
