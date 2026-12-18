/**
 * ArenaX P2P Market: AX <-> PKR between players, with escrow and trade chat.
 *
 * Data: Supabase. Reads go through RLS; everything that moves AX goes through
 * the SECURITY DEFINER functions in supabase/migrations/20260811_p2p_marketplace.sql.
 * The browser gets a real Supabase session for the logged-in player from
 * POST /api/auth/supabase-session (see backend/src/controllers/supabaseSession.js).
 *
 * While the live book is thin, "Practice" listings from sample traders are
 * shown after the real ones. Taking one runs a scripted trade locally:
 * no AX and no money move, and the page says so.
 *
 * Exposes window.P2P.
 */
(function () {
  'use strict';

  const PAYMENT_METHODS = [
    'JazzCash', 'Easypaisa', 'NayaPay', 'SadaPay', 'Raast',
    'Bank Transfer / IBFT', 'PayPal', 'Stripe', 'TRON / TRC20', 'USDT'
  ];
  const METHOD_COLOR = {
    'JazzCash': '#f0443c', 'Easypaisa': '#2ebd85', 'NayaPay': '#ff8a3d', 'SadaPay': '#19c3b0',
    'Raast': '#8b7cf6', 'Bank Transfer / IBFT': '#3b82f6', 'PayPal': '#2f8cff', 'Stripe': '#7c6cff',
    'TRON / TRC20': '#ef4444', 'USDT': '#26a17b'
  };
  // Mini brand badges: brand colour tile + monogram (bank gets an icon).
  const METHOD_GLYPH = {
    'JazzCash': 'J', 'Easypaisa': 'e', 'NayaPay': 'N', 'SadaPay': 'S', 'Raast': 'R',
    'PayPal': 'P', 'Stripe': 'S', 'TRON / TRC20': 'T', 'USDT': '₮'
  };
  const STATUS = {
    pending_payment: { label: 'Awaiting payment', tone: 'warn' },
    paid: { label: 'Payment sent', tone: 'info' },
    completed: { label: 'Completed', tone: 'good' },
    cancelled: { label: 'Cancelled', tone: 'mute' },
    disputed: { label: 'In appeal', tone: 'bad' }
  };
  const REPORT_REASONS = [
    'I paid but the seller has not released AX',
    'The seller asked me to pay outside the agreed method',
    'The buyer sent a fake or edited receipt',
    'The buyer never sent the payment',
    'The other trader is abusive or threatening',
    'Something else'
  ];
  const QUICK_REPLIES = {
    buyer: ['Please share your account details', 'Payment sent, please check', 'Sent. Receipt attached', 'Please release the AX'],
    seller: ['Account details: ', 'Payment received, releasing now', 'Not received yet, please check', 'Please send from your own account']
  };
  const MIN_REAL_ADS = 4;     // below this many real ads, practice listings fill the book
  const WINDOW_MIN = 30;      // payment window set by the database (expires_at)

  const state = {
    client: null, ready: false, error: '', session: null, profile: null,
    view: 'market',           // market | orders | ads
    side: 'buy',              // what the player wants to do: buy | sell
    orderTab: 'active',       // active | completed | cancelled
    orders: [], myOrders: [], myTrades: [],
    filterMethod: '', filterAmount: '',
    trade: null, messages: [], chatOpen: false, unread: 0,
    stats: new Map(), channels: [], practice: false
  };

  // -- helpers ---------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const I = (name, cls) => (window.ic ? window.ic(name, cls) : '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtAx = (n) => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
  const fmtPkr = (n, dp = 2) => '₨' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const fmtPkr0 = (n) => '₨' + Math.round(Number(n || 0)).toLocaleString();
  const uid = () => state.session && state.session.user && state.session.user.id;
  const isPractice = (x) => !!(x && String(x.id || '').startsWith('px-'));

  function notify(msg, type) {
    if (window.api && typeof window.api.showNotification === 'function') return window.api.showNotification(msg, type || 'info');
    if (typeof window.toast === 'function') return window.toast(msg);
  }
  function errText(err) {
    if (!err) return 'Something went wrong';
    return String(err.message || err.error_description || err).replace(/^.*?:\s*/, '') || 'Something went wrong';
  }
  function timeAgo(iso) {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 45) return 'just now';
    if (s < 3600) return Math.max(1, Math.floor(s / 60)) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  }
  const clock = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const stamp = (iso) => { const d = new Date(iso); return d.toLocaleDateString([], { day: '2-digit', month: 'short' }) + ', ' + clock(iso); };
  function countdown(iso) {
    const ms = new Date(iso).getTime() - Date.now();
    if (ms <= 0) return '00:00';
    const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function avatar(name, size) {
    const n = String(name || '?');
    let h = 0; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360;
    return `<span class="pm-av ${size || ''}" style="--h:${h}">${esc(n[0].toUpperCase())}</span>`;
  }
  const methodLogo = (m) => `<i class="pm-mlogo" style="--c:${METHOD_COLOR[m] || '#9a9488'}" aria-hidden="true">${METHOD_GLYPH[m] ? esc(METHOD_GLYPH[m]) : I('credit-card')}</i>`;
  const methodTag = (m) => `<span class="pm-method" style="--c:${METHOD_COLOR[m] || '#9a9488'}">${methodLogo(m)}${esc(m)}</span>`;
  function copyText(text, label) {
    const done = () => notify((label || 'Copied') + ' copied', 'success');
    if (navigator.clipboard) navigator.clipboard.writeText(String(text)).then(done, done); else done();
  }
  window.__pmCopy = copyText;

  // -- session ---------------------------------------------------------------
  // Exchange the ArenaX login for a Supabase session for the same user id.
  async function ensureSession() {
    const sb = state.client;
    let me = null;
    try { me = JSON.parse(localStorage.getItem('arenax_user') || 'null'); } catch (_) {}
    const token = localStorage.getItem('arenax_token');
    if (!sb || !me || !token) return null;

    const { data } = await sb.auth.getSession();
    const current = data && data.session;
    if (current && (!me.id || current.user.id === me.id)) return current;
    if (current) { try { await sb.auth.signOut({ scope: 'local' }); } catch (_) {} }

    try {
      const res = await fetch('/api/auth/supabase-session', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.success) return null;
      const { data: set, error } = await sb.auth.setSession({ access_token: j.access_token, refresh_token: j.refresh_token });
      if (error) return null;
      return set.session;
    } catch (_) { return null; }
  }

  async function init() {
    state.client = typeof window.getSupabase === 'function' ? window.getSupabase() : null;
    state.session = state.client ? await ensureSession() : null;
    state.practice = !state.session;
    state.ready = true;
    if (state.client && state.session) {
      state.client.auth.onAuthStateChange((_e, session) => { if (session) state.session = session; });
      subscribeBook();
    }
    await refreshAll();
    setInterval(tick, 1000);
  }

  // -- data ------------------------------------------------------------------
  async function loadProfile() {
    let local = {};
    try { local = JSON.parse(localStorage.getItem('arenax_user') || '{}'); } catch (_) {}
    if (state.session) {
      const { data, error } = await state.client.from('users').select('id, username, balance, escrow_ax').eq('id', uid()).single();
      if (!error && data) { state.profile = data; return; }
    }
    state.profile = { id: local.id, username: local.username || 'You', balance: Number(local.coins ?? local.balance ?? 0), escrow_ax: Number(local.escrow || 0) };
  }

  async function loadBook() {
    const bookSide = state.side === 'buy' ? 'sell' : 'buy';   // to buy AX you take sell ads
    let real = [];
    if (state.session) {
      let q = state.client.from('p2p_orders').select('*').eq('status', 'active').eq('side', bookSide).gt('remaining_ax', 0);
      q = bookSide === 'sell' ? q.order('price_pkr', { ascending: true }) : q.order('price_pkr', { ascending: false });
      const { data, error } = await q.limit(100);
      if (!error && data) real = data.filter((o) => o.maker_id !== uid());
      loadStats(real.map((o) => o.maker_id));
    }
    const filled = real.length < MIN_REAL_ADS ? real.concat(practiceBook(bookSide)) : real;
    state.orders = filled.filter((o) => {
      if (state.filterMethod && !(o.payment_methods || []).includes(state.filterMethod)) return false;
      const pkr = Number(state.filterAmount);
      if (pkr > 0) {
        const lo = o.min_ax * o.price_pkr, hi = Math.min(o.max_ax, o.remaining_ax) * o.price_pkr;
        if (pkr < lo || pkr > hi) return false;
      }
      return true;
    });
  }

  async function loadStats(ids) {
    const todo = [...new Set(ids)].filter((id) => !state.stats.has(id));
    await Promise.all(todo.map(async (id) => {
      state.stats.set(id, null);
      const { data } = await state.client.rpc('p2p_trader_stats', { p_uid: id });
      const s = Array.isArray(data) ? data[0] : data;
      state.stats.set(id, s || { completed: 0, disputes: 0 });
    }));
    if (todo.length && state.view === 'market' && !state.trade) renderBody();
  }

  async function loadMine() {
    const practiceTrades = state.myTrades.filter(isPractice);
    if (!state.session) { state.myOrders = []; state.myTrades = practiceTrades; return; }
    const [orders, trades] = await Promise.all([
      state.client.from('p2p_orders').select('*').eq('maker_id', uid()).neq('status', 'closed').order('created_at', { ascending: false }),
      state.client.from('p2p_trades').select('*').or(`maker_id.eq.${uid()},taker_id.eq.${uid()}`).order('created_at', { ascending: false }).limit(60)
    ]);
    if (!orders.error) state.myOrders = orders.data || [];
    if (!trades.error) state.myTrades = practiceTrades.concat(trades.data || []);
  }

  async function refreshAll() {
    await loadProfile();
    await Promise.all([loadBook(), loadMine()]);
    render();
  }

  // -- realtime --------------------------------------------------------------
  const isOpen = () => !!$('section-marketplace')?.classList.contains('active');
  function subscribeBook() {
    const ch = state.client.channel('p2p-book')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'p2p_orders' }, () => {
        if (isOpen() && !state.trade) loadBook().then(renderBody);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'p2p_trades' }, () => {
        loadMine().then(() => { if (isOpen() && !state.trade) render(); updateNavBadge(); });
      })
      .subscribe();
    state.channels.push(ch);
  }
  let chatChannel = null;
  function subscribeChat(tradeId) {
    unsubscribeChat();
    chatChannel = state.client.channel('p2p-chat-' + tradeId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'p2p_messages', filter: `trade_id=eq.${tradeId}` }, (p) => pushMessage(p.new))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'p2p_trades', filter: `id=eq.${tradeId}` }, (p) => { state.trade = p.new; renderTrade(); })
      .subscribe();
  }
  function unsubscribeChat() { if (chatChannel) { state.client.removeChannel(chatChannel); chatChannel = null; } }
  function pushMessage(m) {
    if (state.messages.some((x) => x.id === m.id)) return;
    state.messages.push(m);
    if (m.sender_id !== uid() && !state.chatOpen && isMobile()) state.unread++;
    renderChat();
    updateChatBadge();
  }
  const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

  // -- actions ---------------------------------------------------------------
  async function rpc(fn, args) {
    const { data, error } = await state.client.rpc(fn, args);
    if (error) throw new Error(errText(error));
    return data;
  }

  async function openTrade(order, amountAx, method) {
    if (isPractice(order)) return openPracticeTrade(order, amountAx, method);
    const t = await rpc('p2p_open_trade', { p_order_id: order.id, p_amount_ax: Math.trunc(amountAx), p_payment_method: method });
    closeSheet();
    await enterTrade(t.id);
    loadMine().then(updateNavBadge);
  }

  async function enterTrade(tradeId) {
    const local = state.myTrades.find((t) => t.id === tradeId && isPractice(t));
    if (local) {
      state.trade = local; state.messages = local._messages; state.chatOpen = false; state.unread = 0;
      render(); return;
    }
    const { data, error } = await state.client.from('p2p_trades').select('*').eq('id', tradeId).single();
    if (error) return notify(errText(error), 'error');
    state.trade = data; state.chatOpen = false; state.unread = 0;
    const msgs = await state.client.from('p2p_messages').select('*').eq('trade_id', tradeId).order('created_at', { ascending: true });
    state.messages = msgs.data || [];
    subscribeChat(tradeId);
    render();
    window.scrollTo(0, 0);
  }

  function exitTrade() {
    const layer = $('pmChatLayer'); if (layer) layer.remove();
    unsubscribeChat();
    state.trade = null; state.messages = []; state.chatOpen = false;
    document.body.classList.remove('pm-chat-open');
    refreshAll();
  }

  async function sendMessage(text, attachmentPath) {
    const t = state.trade;
    const body = (text || '').trim();
    if (!t || (!body && !attachmentPath)) return;
    if (isPractice(t)) {
      practiceSay(t, { mine: true, body, attachment_url: attachmentPath });
      practiceAutoReply(t, body);
      return;
    }
    const { error } = await state.client.from('p2p_messages').insert({
      trade_id: t.id, sender_id: uid(), sender_username: state.profile?.username || 'You',
      kind: 'user', body: body || null, attachment_url: attachmentPath || null
    });
    if (error) notify(errText(error), 'error');
  }

  async function uploadProof(file) {
    if (!file || !state.trade) return null;
    if (!/^image\//.test(file.type)) { notify('Attach an image', 'error'); return null; }
    if (file.size > 5 * 1024 * 1024) { notify('Image must be under 5 MB', 'error'); return null; }
    if (isPractice(state.trade)) return URL.createObjectURL(file);
    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const path = `${state.trade.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await state.client.storage.from('p2p-proofs').upload(path, file, { contentType: file.type, upsert: false });
    if (error) { notify(errText(error), 'error'); return null; }
    return path;
  }
  const signed = new Map();
  async function signedUrl(path) {
    if (!path) return null;
    if (/^(blob:|https?:)/.test(path)) return path;
    if (signed.has(path)) return signed.get(path);
    const { data, error } = await state.client.storage.from('p2p-proofs').createSignedUrl(path, 3600);
    if (error) return null;
    signed.set(path, data.signedUrl);
    return data.signedUrl;
  }

  async function markPaid() {
    const file = await pickReceipt();
    if (file === undefined) return;
    const path = file ? await uploadProof(file) : null;
    const t = state.trade;
    if (isPractice(t)) return practiceMarkPaid(t, path);
    try { state.trade = await rpc('p2p_mark_paid', { p_trade_id: t.id, p_proof_url: path }); notify('Marked as paid. The seller has been notified.', 'success'); renderTrade(); }
    catch (e) { notify(errText(e), 'error'); }
  }
  async function release() {
    const t = state.trade;
    const ok = await confirmSheet(`Release ${fmtAx(t.amount_ax)} AX?`,
      `Only release after <b>${fmtPkr(t.total_pkr)}</b> is in your ${esc(t.payment_method)} account. A screenshot is not proof of payment. This cannot be undone.`,
      'Confirm release', 'good');
    if (!ok) return;
    if (isPractice(t)) return practiceComplete(t, 'You released the AX.');
    try { state.trade = await rpc('p2p_release', { p_trade_id: t.id }); notify('AX released. Order complete.', 'success'); afterBalanceChange(); renderTrade(); }
    catch (e) { notify(errText(e), 'error'); }
  }
  async function cancelTrade() {
    const t = state.trade;
    const ok = await confirmSheet('Cancel this order?', 'Only cancel if you have <b>not</b> paid. The AX goes back to the seller and the ad returns to the market.', 'Cancel order', 'bad');
    if (!ok) return;
    if (isPractice(t)) { t.status = 'cancelled'; practiceSystem(t, 'Order cancelled.'); renderTrade(); return; }
    try { state.trade = await rpc('p2p_cancel_trade', { p_trade_id: t.id }); notify('Order cancelled', 'success'); afterBalanceChange(); renderTrade(); }
    catch (e) { notify(errText(e), 'error'); }
  }
  function afterBalanceChange() {
    loadProfile().then(() => {
      try { if (window.api && typeof window.api.syncBalanceFromSupabase === 'function') window.api.syncBalanceFromSupabase(); } catch (_) {}
    });
  }

  // -- practice trades (sample traders, nothing moves) ------------------------
  const SAMPLE = [
    ['Hamza_Trades', 9.78, 4200, 50, 4200, ['JazzCash', 'Easypaisa'], 612, 99.2],
    ['AX_Vault', 9.82, 12500, 200, 8000, ['Bank Transfer / IBFT', 'Raast'], 1408, 99.8],
    ['LahoreOTC', 9.85, 2600, 25, 2600, ['Easypaisa', 'NayaPay'], 233, 98.7],
    ['Ayesha.PK', 9.88, 900, 20, 900, ['SadaPay', 'JazzCash'], 87, 100],
    ['KarachiDesk', 9.92, 7000, 100, 5000, ['Bank Transfer / IBFT', 'JazzCash', 'Raast'], 954, 99.5],
    ['QuickSwap_PK', 9.95, 1800, 30, 1800, ['NayaPay', 'Easypaisa'], 158, 97.9]
  ];
  const SAMPLE_BUY = [
    ['ZainCrypto', 9.72, 6000, 50, 3000, ['JazzCash', 'Bank Transfer / IBFT'], 488, 99.4],
    ['Bilal_Merchant', 9.68, 3500, 40, 3500, ['Easypaisa', 'Raast'], 301, 98.9],
    ['IslamabadAX', 9.65, 9000, 150, 6000, ['Bank Transfer / IBFT'], 1120, 99.7],
    ['Sana_Desk', 9.6, 1200, 20, 1200, ['SadaPay', 'NayaPay'], 64, 100]
  ];
  function practiceBook(side) {
    const rows = side === 'sell' ? SAMPLE : SAMPLE_BUY;
    return rows.map((r, i) => ({
      id: `px-${side}-${i}`, maker_id: `px-maker-${side}-${i}`, maker_username: r[0], side,
      price_pkr: r[1], total_ax: r[2], remaining_ax: r[2], min_ax: r[3], max_ax: r[4], payment_methods: r[5],
      terms: side === 'sell' ? 'Pay from an account in your own name. Share the receipt in chat. Release within 5 minutes of payment.' : 'I pay within 10 minutes of the order opening. Please release only after the money arrives.',
      created_at: new Date(Date.now() - (i + 1) * 7 * 60000).toISOString(),
      _practice: { trades: r[6], rate: r[7] }
    }));
  }
  function openPracticeTrade(o, amountAx, method) {
    const iBuy = o.side === 'sell';
    const now = new Date();
    const t = {
      id: 'px-trade-' + now.getTime(), ref: 'PX' + String(now.getTime()).slice(-8), order_id: o.id,
      maker_id: o.maker_id, maker_username: o.maker_username, taker_id: uid() || 'me', taker_username: state.profile?.username || 'You',
      buyer_id: iBuy ? (uid() || 'me') : o.maker_id, seller_id: iBuy ? o.maker_id : (uid() || 'me'),
      amount_ax: amountAx, price_pkr: o.price_pkr, total_pkr: Math.round(amountAx * o.price_pkr * 100) / 100,
      payment_method: method, status: 'pending_payment', created_at: now.toISOString(),
      expires_at: new Date(now.getTime() + WINDOW_MIN * 60000).toISOString(), _messages: [], _practice: true
    };
    state.myTrades.unshift(t);
    practiceSystem(t, `Order created for ${fmtAx(amountAx)} AX at ${fmtPkr(o.price_pkr)}. The seller's AX is locked in escrow until the order completes.`);
    closeSheet();
    enterTrade(t.id);
    const masked = method.includes('Bank') ? 'IBAN PK** **** **** 4417' : method === 'Raast' ? 'Raast ID 03xx-xxx-x417' : '03xx-xxx-x417';
    setTimeout(() => practiceSay(t, iBuy
      ? { body: `Hi! Please send ${fmtPkr(t.total_pkr)} to my ${method}: ${masked} (${o.maker_username.replace(/[_.]/g, ' ')}). Tap "I've paid" once it's done.` }
      : { body: `Hi! I'll send ${fmtPkr(t.total_pkr)} to your ${method} now. Please share your account details here.` }), 1400);
    if (!iBuy) setTimeout(() => { if (t.status === 'pending_payment') practiceMarkPaid(t, null, true); }, 9000);
  }
  function practiceSay(t, m) {
    const msg = { id: 'pm-' + Math.random().toString(36).slice(2), trade_id: t.id, kind: 'user', created_at: new Date().toISOString(),
      sender_id: m.mine ? (uid() || 'me') : t.maker_id, sender_username: m.mine ? (state.profile?.username || 'You') : t.maker_username,
      body: m.body || null, attachment_url: m.attachment_url || null };
    t._messages.push(msg);
    if (state.trade === t) { if (!m.mine && !state.chatOpen && isMobile()) state.unread++; renderChat(); updateChatBadge(); }
  }
  function practiceSystem(t, body) {
    t._messages.push({ id: 'ps-' + Math.random().toString(36).slice(2), trade_id: t.id, kind: 'system', sender_username: 'System', body, created_at: new Date().toISOString() });
    if (state.trade === t) renderChat();
  }
  function practiceAutoReply(t, body) {
    if (t.status !== 'pending_payment' && t.status !== 'paid') return;
    const iBuy = t.buyer_id !== t.maker_id;
    const reply = /detail|account|number/i.test(body)
      ? (iBuy ? 'Details are in my first message above. Send from your own account please.' : 'Thanks, sending now.')
      : /release/i.test(body) ? 'Checking my account now, one moment.' : 'Okay, noted.';
    setTimeout(() => practiceSay(t, { body: reply }), 1600);
  }
  function practiceMarkPaid(t, proof, byMaker) {
    t.status = 'paid'; t.paid_at = new Date().toISOString(); if (proof) t.payment_proof_url = proof;
    practiceSystem(t, byMaker ? 'The buyer marked the payment as sent. Check your account before releasing.' : 'You marked the payment as sent. The seller has been notified.');
    if (byMaker) practiceSay(t, { body: `Sent ${fmtPkr(t.total_pkr)}. Please check and release.` });
    renderTrade();
    if (!byMaker) {
      setTimeout(() => practiceSay(t, { body: 'Got it, checking my account.' }), 2000);
      setTimeout(() => { if (t.status === 'paid') { practiceSay(t, { body: 'Payment received. Releasing now, thanks for trading!' }); practiceComplete(t, 'The seller released the AX.'); } }, 6500);
    }
  }
  function practiceComplete(t, line) {
    t.status = 'completed'; t.completed_at = new Date().toISOString();
    practiceSystem(t, `${line} Order complete. (Practice order: no AX or money moved.)`);
    if (state.trade === t) renderTrade();
  }

  // -- render: shell ---------------------------------------------------------
  const openCount = () => state.myTrades.filter((t) => ['pending_payment', 'paid', 'disputed'].includes(t.status)).length;
  function updateNavBadge() {
    const n = openCount();
    document.querySelectorAll('[data-section="marketplace"]').forEach((b) => {
      let s = b.querySelector('.pm-nav-dot');
      if (!n) { s && s.remove(); return; }
      if (!s) { s = document.createElement('span'); s.className = 'pm-nav-dot'; b.appendChild(s); }
      s.textContent = n;
    });
  }

  function render() {
    const root = $('p2pRoot');
    if (!root) return;
    updateNavBadge();
    if (!state.ready) { root.innerHTML = `<div class="pm-loading">${I('circle-notch', 'pm-spin')} Loading market…</div>`; return; }
    if (state.trade) { renderTrade(); return; }
    document.body.classList.remove('pm-chat-open');

    const asks = state.side === 'buy' ? state.orders : [];
    const best = (arr, f) => arr.length ? arr.reduce((a, o) => f(a, o.price_pkr), arr[0].price_pkr) : null;
    root.innerHTML = `
      <header class="pm-hero">
        <div class="pm-hero-top">
          <div class="pm-hero-pair">
            <span class="pm-coin"><img src="assets/brand/ax-mark-128.png" alt="AX" /></span>
            <div><b>AX <i>/</i> PKR</b><small>${I('shield-check-fill')} Peer-to-peer, escrow protected</small></div>
          </div>
          <button class="pm-btn gold" data-act="post">${I('plus')}<span>Post ad</span></button>
        </div>
        <div class="pm-hero-stats">
          <div><small>Best ${state.side === 'buy' ? 'buy' : 'sell'} price</small><b>${state.orders.length ? fmtPkr(state.side === 'buy' ? Math.min(...state.orders.map((o) => o.price_pkr)) : Math.max(...state.orders.map((o) => o.price_pkr))) : '—'}</b></div>
          <div><small>Live ads</small><b>${state.orders.length}</b></div>
          <div><small>Your balance</small><b>${fmtAx(state.profile?.balance)} <span>AX</span></b>${state.profile?.escrow_ax ? `<em>${I('lock-simple')} ${fmtAx(state.profile.escrow_ax)} in escrow</em>` : ''}</div>
        </div>
      </header>
      ${state.practice ? `<div class="pm-banner">${I('info')}<span><b>Practice mode.</b> Sample traders only. Nothing you do here moves AX or money.</span></div>` : ''}
      <nav class="pm-tabs" role="tablist">
        ${[['market', 'storefront', 'Market'], ['orders', 'receipt', 'Orders'], ['ads', 'megaphone-simple', 'My ads']].map(([k, ico, label]) => `
          <button role="tab" class="${state.view === k ? 'on' : ''}" data-view="${k}">${I(ico)}<span>${label}</span>${k === 'orders' && openCount() ? `<b>${openCount()}</b>` : ''}</button>`).join('')}
      </nav>
      <div id="pmBody"></div>`;
    root.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => { state.view = b.dataset.view; render(); });
    root.querySelector('[data-act="post"]').onclick = () => openPostSheet();
    renderBody();
    void asks; void best;
  }

  function renderBody() {
    const body = $('pmBody');
    if (!body) return;
    body.innerHTML = state.view === 'orders' ? viewOrders() : state.view === 'ads' ? viewAds() : viewMarket();
    bindBody(body);
  }

  // -- market ----------------------------------------------------------------
  function traderLine(o) {
    if (o._practice) return `${fmtAx(o._practice.trades)} orders <i></i> ${o._practice.rate.toFixed(1)}%`;
    const s = state.stats.get(o.maker_id);
    if (!s) return 'New trader';
    return `${fmtAx(s.completed)} orders <i></i> ${s.disputes ? `<span class="pm-bad">${s.disputes} appeal${s.disputes > 1 ? 's' : ''}</span>` : 'no appeals'}`;
  }
  function verified(o) {
    const n = o._practice ? o._practice.trades : (state.stats.get(o.maker_id) || {}).completed || 0;
    return n >= 50 ? `<span class="pm-verified" title="Verified trader">${I('seal-check-fill')}</span>` : '';
  }
  function viewMarket() {
    const buying = state.side === 'buy';
    const real = state.orders.filter((o) => !o._practice).length;
    return `
      <div class="pm-toolbar">
        <div class="pm-seg" role="tablist">
          <button class="${buying ? 'on buy' : ''}" data-side="buy">Buy</button>
          <button class="${!buying ? 'on sell' : ''}" data-side="sell">Sell</button>
        </div>
        <label class="pm-amount">
          <input id="pmAmount" type="number" inputmode="decimal" min="0" placeholder="Amount" value="${esc(state.filterAmount)}">
          <span>PKR</span>
        </label>
        <label class="pm-select">
          ${I('credit-card')}
          <select id="pmMethod">
            <option value="">All payments</option>
            ${PAYMENT_METHODS.map((m) => `<option ${state.filterMethod === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
          </select>
          ${I('caret-down', 'pm-caret')}
        </label>
        <button class="pm-icon-btn" data-act="refresh" title="Refresh">${I('arrows-clockwise')}</button>
      </div>
      <div class="pm-list-head">
        <span>Advertiser</span><span>Price</span><span>Available / Limits</span><span>Payment</span><span></span>
      </div>
      <div class="pm-list">
        ${state.orders.length ? state.orders.map((o, i) => adRow(o, buying, i === real && real < state.orders.length)).join('') : `
          <div class="pm-empty">${I('storefront')}<h3>No ads match</h3><p>Try a different amount or payment method, or post your own ad.</p></div>`}
      </div>
      <div class="pm-trust">
        <div>${I('shield-check')}<span><b>Escrow protected.</b> The seller's AX is locked the moment an order opens and only released when they confirm your payment.</span></div>
        <div>${I('chats-circle')}<span><b>Private trade chat.</b> Only you and the other trader can read it. Keep all talk on ArenaX.</span></div>
        <div>${I('warning-octagon')}<span><b>Appeals freeze escrow.</b> If something goes wrong, file an appeal and support reviews the chat.</span></div>
      </div>`;
  }
  function adRow(o, buying, divider) {
    const cap = Math.min(o.max_ax, o.remaining_ax);
    return `
      ${divider ? `<div class="pm-divider"><span>Practice listings</span></div>` : ''}
      <article class="pm-ad ${o._practice ? 'practice' : ''}">
        <div class="pm-ad-who">
          ${avatar(o.maker_username)}
          <div>
            <div class="pm-name"><span>${esc(o.maker_username)}</span>${verified(o)}</div>
            <div class="pm-sub">${o._practice ? '<span class="pm-chip">Practice</span>' : ''}${traderLine(o)}</div>
          </div>
        </div>
        <div class="pm-ad-price"><strong>${fmtPkr(o.price_pkr)}</strong><span>/AX</span></div>
        <div class="pm-ad-lim">
          <div><small>Available</small><b>${fmtAx(o.remaining_ax)} AX</b></div>
          <div><small>Limit</small><b>${fmtPkr0(o.min_ax * o.price_pkr)} – ${fmtPkr0(cap * o.price_pkr)}</b></div>
        </div>
        <div class="pm-ad-pay">${(o.payment_methods || []).map(methodTag).join('')}<span class="pm-window">${I('timer')} ${WINDOW_MIN}m</span></div>
        <div class="pm-ad-cta"><button class="pm-btn take ${buying ? 'buy' : 'sell'}" data-take="${esc(o.id)}">${buying ? 'Buy' : 'Sell'} AX</button></div>
      </article>`;
  }

  // -- orders ----------------------------------------------------------------
  function viewOrders() {
    const groups = { active: ['pending_payment', 'paid', 'disputed'], completed: ['completed'], cancelled: ['cancelled'] };
    const rows = state.myTrades.filter((t) => groups[state.orderTab].includes(t.status));
    return `
      <div class="pm-subtabs">
        ${[['active', 'In progress'], ['completed', 'Completed'], ['cancelled', 'Cancelled']].map(([k, l]) => `<button class="${state.orderTab === k ? 'on' : ''}" data-otab="${k}">${l}</button>`).join('')}
      </div>
      <div class="pm-orders">
        ${rows.length ? rows.map(orderCard).join('') : `<div class="pm-empty">${I('receipt')}<h3>No orders here</h3><p>${state.orderTab === 'active' ? 'Orders you open from the market show up here until they finish.' : 'Nothing yet.'}</p></div>`}
      </div>`;
  }
  function orderCard(t) {
    const buyer = t.buyer_id === (uid() || 'me') || (t._practice && t.buyer_id !== t.maker_id);
    const other = t.maker_id === uid() ? t.taker_username : t.maker_username;
    const st = STATUS[t.status] || { label: t.status, tone: 'mute' };
    return `
      <button class="pm-order" data-open="${esc(t.id)}">
        <div class="pm-order-top">
          <span class="pm-side ${buyer ? 'buy' : 'sell'}">${buyer ? 'Buy' : 'Sell'} AX</span>
          <span class="pm-status ${st.tone}">${st.label}</span>
          <span class="pm-time">${timeAgo(t.created_at)}</span>
        </div>
        <div class="pm-order-mid">
          <div><small>Amount</small><b>${fmtAx(t.amount_ax)} AX</b></div>
          <div><small>Price</small><b>${fmtPkr(t.price_pkr)}</b></div>
          <div><small>Total</small><b>${fmtPkr(t.total_pkr)}</b></div>
        </div>
        <div class="pm-order-bot">${avatar(other, 'sm')}<span>${esc(other)}</span>${t._practice ? '<span class="pm-chip">Practice</span>' : ''}<span class="pm-ref">#${esc(t.ref)}</span>${I('caret-right')}</div>
      </button>`;
  }

  // -- my ads ----------------------------------------------------------------
  function viewAds() {
    if (state.practice) return `<div class="pm-empty">${I('lock-key')}<h3>Sign in to post ads</h3><p>Your trading session could not be opened. Reload the page or log in again.</p></div>`;
    return `
      <div class="pm-ads-head"><p>Ads you post appear in the market until they fill or you close them.</p><button class="pm-btn gold" data-act="post2">${I('plus')}<span>New ad</span></button></div>
      <div class="pm-myads">
        ${state.myOrders.length ? state.myOrders.map((o) => {
          const pct = Math.round((1 - o.remaining_ax / o.total_ax) * 100);
          return `<article class="pm-myad">
            <div class="pm-myad-top"><span class="pm-side ${o.side === 'sell' ? 'sell' : 'buy'}">${o.side === 'sell' ? 'Selling' : 'Buying'} AX</span><span class="pm-status ${o.status === 'active' ? 'good' : 'mute'}">${o.status === 'active' ? 'Online' : 'Paused'}</span><span class="pm-time">${timeAgo(o.created_at)}</span></div>
            <div class="pm-order-mid"><div><small>Price</small><b>${fmtPkr(o.price_pkr)}</b></div><div><small>Remaining</small><b>${fmtAx(o.remaining_ax)} / ${fmtAx(o.total_ax)} AX</b></div><div><small>Limit</small><b>${fmtAx(o.min_ax)}–${fmtAx(o.max_ax)} AX</b></div></div>
            <div class="pm-progress"><i style="width:${pct}%"></i></div>
            <div class="pm-myad-bot"><div class="pm-ad-pay">${(o.payment_methods || []).map(methodTag).join('')}</div><button class="pm-btn ghost sm" data-close-ad="${esc(o.id)}">Close ad</button></div>
          </article>`;
        }).join('') : `<div class="pm-empty">${I('megaphone-simple')}<h3>No ads yet</h3><p>Post an ad to buy or sell AX at your own price.</p></div>`}
      </div>`;
  }

  function bindBody(body) {
    body.querySelectorAll('[data-side]').forEach((b) => b.onclick = () => { state.side = b.dataset.side; loadBook().then(render); });
    const amt = body.querySelector('#pmAmount');
    if (amt) amt.onchange = () => { state.filterAmount = amt.value; loadBook().then(render); };
    const meth = body.querySelector('#pmMethod');
    if (meth) meth.onchange = () => { state.filterMethod = meth.value; loadBook().then(render); };
    const rf = body.querySelector('[data-act="refresh"]');
    if (rf) rf.onclick = () => { rf.classList.add('pm-spin'); refreshAll(); };
    body.querySelectorAll('[data-take]').forEach((b) => b.onclick = () => openTakeSheet(b.dataset.take));
    body.querySelectorAll('[data-otab]').forEach((b) => b.onclick = () => { state.orderTab = b.dataset.otab; renderBody(); });
    body.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => enterTrade(b.dataset.open));
    const p2 = body.querySelector('[data-act="post2"]'); if (p2) p2.onclick = () => openPostSheet();
    body.querySelectorAll('[data-close-ad]').forEach((b) => b.onclick = async () => {
      const ok = await confirmSheet('Close this ad?', 'It leaves the market and any AX still locked in it returns to your balance. Orders already open are not affected.', 'Close ad', 'bad');
      if (!ok) return;
      try { await rpc('p2p_cancel_order', { p_order_id: b.dataset.closeAd }); notify('Ad closed. Escrow returned.', 'success'); afterBalanceChange(); refreshAll(); }
      catch (e) { notify(errText(e), 'error'); }
    });
  }

  // -- order page (trade room) ------------------------------------------------
  function renderTrade() {
    const root = $('p2pRoot');
    const t = state.trade;
    const oldLayer = $('pmChatLayer'); if (oldLayer) oldLayer.remove();
    if (!root || !t) return;
    const me = uid() || 'me';
    const iBuy = t._practice ? t.buyer_id !== t.maker_id : t.buyer_id === me;
    const other = t._practice ? t.maker_username : (t.maker_id === me ? t.taker_username : t.maker_username);
    const st = STATUS[t.status] || { label: t.status, tone: 'mute' };
    const live = ['pending_payment', 'paid'].includes(t.status);
    const step = t.status === 'completed' ? 3 : t.status === 'paid' || t.status === 'disputed' ? 2 : 1;
    const banner = {
      pending_payment: iBuy ? ['Pay the seller', `Transfer ${fmtPkr(t.total_pkr)} within <b id="pmTimer">${countdown(t.expires_at)}</b>, then tap “I've paid”.`]
        : ['Waiting for the buyer to pay', `The buyer has <b id="pmTimer">${countdown(t.expires_at)}</b> to send ${fmtPkr(t.total_pkr)}. Your AX is locked in escrow.`],
      paid: iBuy ? ['Waiting for the seller to release', 'The seller has been notified. AX is released to you as soon as they confirm your payment.']
        : ['The buyer says they have paid', `Check that ${fmtPkr(t.total_pkr)} has arrived in your ${esc(t.payment_method)} account, then release the AX.`],
      completed: ['Order completed', iBuy ? `${fmtAx(t.amount_ax)} AX has been added to your balance.` : `${fmtAx(t.amount_ax)} AX was released to the buyer.`],
      cancelled: ['Order cancelled', 'Escrow was returned. No AX moved.'],
      disputed: ['Order in appeal', 'Escrow is frozen while support reviews the chat and receipts.']
    }[t.status] || [st.label, ''];

    root.innerHTML = `
      <div class="pm-trade ${state.chatOpen ? 'chat-open' : ''}">
        <header class="pm-trade-head">
          <button class="pm-icon-btn" data-act="back" aria-label="Back">${I('arrow-left')}</button>
          <div class="pm-trade-title">
            <h2>${iBuy ? 'Buy' : 'Sell'} AX</h2>
            <button class="pm-ref-btn" data-copy="${esc(t.ref)}" data-label="Order number">#${esc(t.ref)} ${I('copy')}</button>
          </div>
          <span class="pm-status ${st.tone}">${st.label}</span>
        </header>
        ${t._practice ? `<div class="pm-banner">${I('info')}<span>Practice order with a sample trader. No AX or money moves.</span></div>` : ''}
        <div class="pm-trade-grid">
          <div class="pm-trade-main">
            <section class="pm-state ${st.tone}">
              <div class="pm-state-ico">${I(t.status === 'completed' ? 'check-circle-fill' : t.status === 'cancelled' ? 'x-circle-fill' : t.status === 'disputed' ? 'warning-circle-fill' : 'clock-fill')}</div>
              <div><h3>${banner[0]}</h3><p>${banner[1]}</p></div>
            </section>
            <ol class="pm-steps">
              ${[iBuy ? 'Pay the seller' : 'Buyer pays', iBuy ? "Tap “I've paid”" : 'Confirm payment', iBuy ? 'Receive AX' : 'AX released'].map((s, i) => `
                <li class="${i + 1 < step || t.status === 'completed' ? 'done' : i + 1 === step && live ? 'now' : ''}"><span>${i + 1 < step || t.status === 'completed' ? I('check') : i + 1}</span>${s}</li>`).join('')}
            </ol>
            <section class="pm-card">
              <div class="pm-fiat"><small>${iBuy ? 'You pay' : 'You receive'}</small><strong>${fmtPkr(t.total_pkr)}</strong><button class="pm-icon-btn sm" data-copy="${Number(t.total_pkr).toFixed(2)}" data-label="Amount">${I('copy')}</button></div>
              <dl class="pm-dl">
                <div><dt>Price</dt><dd>${fmtPkr(t.price_pkr)} / AX</dd></div>
                <div><dt>Quantity</dt><dd>${fmtAx(t.amount_ax)} AX</dd></div>
                <div><dt>Fee</dt><dd class="pm-good">0 AX</dd></div>
                <div><dt>Payment method</dt><dd>${methodTag(t.payment_method)}</dd></div>
                <div><dt>${iBuy ? 'Seller' : 'Buyer'}</dt><dd>${esc(other)}</dd></div>
                <div><dt>Created</dt><dd>${stamp(t.created_at)}</dd></div>
              </dl>
            </section>
            <section class="pm-card pm-tips">
              <h4>${I('shield-check')} ${iBuy ? 'Before you pay' : 'Before you release'}</h4>
              <ul>${(iBuy
                ? ['Pay only to the account the seller shares in this order chat.', 'Send from an account in your own name. Do not write “AX” or “crypto” in the payment note.', `Don't tap “I've paid” until the transfer has actually gone through.`]
                : ['Open your banking app and confirm the money has arrived. Screenshots can be faked.', 'Check that the sender name matches the buyer.', 'Never release before payment, even if the buyer is in a hurry.']).map((x) => `<li>${x}</li>`).join('')}</ul>
            </section>
            ${t.payment_proof_url ? `<section class="pm-card"><h4>${I('image')} Payment receipt</h4><div class="pm-proof" id="pmProof">Loading…</div></section>` : ''}
            <div class="pm-actions">
              ${iBuy && t.status === 'pending_payment' ? `<button class="pm-btn buy lg" data-act="paid">${I('check-circle')}I've paid, notify seller</button>` : ''}
              ${!iBuy && live ? `<button class="pm-btn buy lg" data-act="release">${I('hand-coins')}Release ${fmtAx(t.amount_ax)} AX</button>` : ''}
              <div class="pm-actions-row">
                <button class="pm-btn ghost pm-chat-toggle" data-act="chat">${I('chat-teardrop-text')}Chat<b id="pmUnread" ${state.unread ? '' : 'hidden'}>${state.unread}</b></button>
                ${t.status === 'pending_payment' && iBuy ? `<button class="pm-btn ghost" data-act="cancel">${I('x')}Cancel</button>` : ''}
                ${live ? `<button class="pm-btn ghost danger" data-act="appeal">${I('warning-octagon')}Appeal</button>` : ''}
              </div>
            </div>
          </div>
          <aside class="pm-chat" aria-label="Order chat">
            <header class="pm-chat-head">
              <button class="pm-icon-btn pm-chat-close" data-act="chat-close" aria-label="Back to order">${I('arrow-left')}</button>
              ${avatar(other)}
              <div><b>${esc(other)}</b><small>${I('lock-simple')} Private order chat</small></div>
            </header>
            <div class="pm-chat-log" id="pmChatLog"></div>
            ${live || t.status === 'disputed' ? `
              <div class="pm-quick">${QUICK_REPLIES[iBuy ? 'buyer' : 'seller'].map((q) => `<button data-quick="${esc(q)}">${esc(q)}</button>`).join('')}</div>
              <form class="pm-chat-form" id="pmChatForm">
                <label class="pm-icon-btn" title="Attach image">${I('paperclip')}<input type="file" accept="image/*" id="pmChatFile" hidden></label>
                <input id="pmChatInput" placeholder="Write a message…" autocomplete="off" maxlength="1000">
                <button class="pm-send" type="submit" aria-label="Send">${I('paper-plane-right')}</button>
              </form>` : `<div class="pm-chat-closed">${I('lock-simple')} This order is closed. The chat is kept for 90 days.</div>`}
          </aside>
        </div>
      </div>`;

    document.body.classList.toggle('pm-chat-open', state.chatOpen && isMobile());
    // Phones: the chat goes full screen. Section ancestors carry transforms, which
    // would trap position:fixed, so lift the panel into a layer under <body>.
    if (state.chatOpen && isMobile()) {
      const layer = document.createElement('div');
      layer.id = 'pmChatLayer';
      layer.className = 'pm-chat-layer p2p-app';
      layer.appendChild(root.querySelector('.pm-chat'));
      document.body.appendChild(layer);
    }
    const scope = document;
    const on = (act, fn) => { const b = scope.querySelector(`[data-act="${act}"]`); if (b) b.onclick = fn; };
    on('back', exitTrade);
    on('paid', markPaid);
    on('release', release);
    on('cancel', cancelTrade);
    on('appeal', openAppealSheet);
    on('chat', () => { state.chatOpen = true; state.unread = 0; renderTrade(); setTimeout(() => $('pmChatInput')?.focus(), 50); });
    on('chat-close', () => { state.chatOpen = false; renderTrade(); });
    scope.querySelectorAll('[data-copy]').forEach((b) => b.onclick = () => copyText(b.dataset.copy, b.dataset.label));
    scope.querySelectorAll('[data-quick]').forEach((b) => b.onclick = () => {
      const input = $('pmChatInput'); if (!input) return;
      if (b.dataset.quick.endsWith(': ')) { input.value = b.dataset.quick; input.focus(); return; }
      sendMessage(b.dataset.quick, null);
    });
    const form = $('pmChatForm');
    if (form) {
      form.onsubmit = (e) => { e.preventDefault(); const input = $('pmChatInput'); const v = input.value; input.value = ''; sendMessage(v, null); };
      $('pmChatFile').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; const p = await uploadProof(f); if (p) sendMessage('', p); };
    }
    renderChat();
    if (t.payment_proof_url) signedUrl(t.payment_proof_url).then((u) => { const box = $('pmProof'); if (box) box.innerHTML = u ? `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Payment receipt"></a>` : 'Receipt unavailable'; });
  }

  function renderChat() {
    const log = $('pmChatLog');
    if (!log || !state.trade) return;
    const me = uid() || 'me';
    let lastDay = '';
    log.innerHTML = state.messages.map((m) => {
      const day = new Date(m.created_at).toDateString();
      const sep = day !== lastDay ? `<div class="pm-day">${day === new Date().toDateString() ? 'Today' : new Date(m.created_at).toLocaleDateString([], { day: 'numeric', month: 'short' })}</div>` : '';
      lastDay = day;
      if (m.kind === 'system') return sep + `<div class="pm-sys">${I('shield-check')}<span>${esc(m.body)}</span></div>`;
      const mine = m.sender_id === me;
      return sep + `<div class="pm-msg ${mine ? 'mine' : ''}">
        ${m.body ? `<p>${esc(m.body)}</p>` : ''}
        ${m.attachment_url ? `<div class="pm-msg-img" data-att="${esc(m.attachment_url)}">${I('image')} Loading image…</div>` : ''}
        <time>${clock(m.created_at)}${mine ? I('checks') : ''}</time>
      </div>`;
    }).join('') || `<div class="pm-chat-empty">${I('chat-circle-dots')}<p>Say hello and agree on the payment details here.</p></div>`;
    log.scrollTop = log.scrollHeight;
    log.querySelectorAll('[data-att]').forEach(async (box) => {
      const u = await signedUrl(box.dataset.att);
      box.innerHTML = u ? `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Attachment"></a>` : 'Image unavailable';
    });
  }
  function updateChatBadge() { const b = $('pmUnread'); if (b) { b.hidden = !state.unread; b.textContent = state.unread; } }

  function tick() {
    const t = state.trade, el = $('pmTimer');
    if (t && el && t.status === 'pending_payment') el.textContent = countdown(t.expires_at);
  }

  // -- sheets (bottom sheet on phones, dialog on desktop) ----------------------
  function sheet(html, cls) {
    closeSheet();
    const wrap = document.createElement('div');
    wrap.className = 'pm-sheet-wrap';
    wrap.id = 'pmSheet';
    wrap.innerHTML = `<div class="pm-sheet ${cls || ''}" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('show'));
    wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
    wrap.querySelectorAll('[data-x]').forEach((b) => b.onclick = closeSheet);
    return wrap;
  }
  function closeSheet() { const w = $('pmSheet'); if (w) { if (w._resolve) w._resolve(undefined); w.remove(); } }
  const sheetHead = (title, sub) => `<header class="pm-sheet-head"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div><button class="pm-icon-btn" data-x aria-label="Close">${I('x')}</button></header>`;

  function openTakeSheet(orderId) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    const iBuy = o.side === 'sell';
    const cap = Math.min(o.max_ax, o.remaining_ax);
    const bal = Number(state.profile?.balance || 0);
    const w = sheet(`
      ${sheetHead(`${iBuy ? 'Buy' : 'Sell'} AX`, `${iBuy ? 'from' : 'to'} <b>${esc(o.maker_username)}</b>${verified(o)}`)}
      <div class="pm-sheet-body">
        <div class="pm-take-stats">
          <div><small>Price</small><b>${fmtPkr(o.price_pkr)}</b></div>
          <div><small>Limit</small><b>${fmtPkr0(o.min_ax * o.price_pkr)} – ${fmtPkr0(cap * o.price_pkr)}</b></div>
          <div><small>Pay within</small><b>${WINDOW_MIN} min</b></div>
        </div>
        <label class="pm-field"><span>${iBuy ? 'I want to pay' : 'I will receive'}</span>
          <div class="pm-input"><input id="pmPkr" type="number" inputmode="decimal" placeholder="${fmtPkr0(o.min_ax * o.price_pkr)} – ${fmtPkr0(cap * o.price_pkr)}"><em>PKR</em></div></label>
        <label class="pm-field"><span>${iBuy ? 'I will receive' : 'I will sell'}</span>
          <div class="pm-input"><input id="pmAx" type="number" inputmode="numeric" step="1" placeholder="${fmtAx(o.min_ax)} – ${fmtAx(cap)}"><em>AX</em><button type="button" class="pm-max" id="pmMax">All</button></div>
          ${!iBuy ? `<small class="pm-hint">Balance: ${fmtAx(bal)} AX. It moves into escrow when the order opens.</small>` : ''}</label>
        <div class="pm-field"><span>Payment method</span>
          <div class="pm-pick">${(o.payment_methods || []).map((m, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-m="${esc(m)}" style="--c:${METHOD_COLOR[m] || '#9a9488'}">${methodLogo(m)}${esc(m)}</button>`).join('')}</div></div>
        ${o.terms ? `<div class="pm-terms"><b>${I('note-pencil')} Trader's terms</b><p>${esc(o.terms)}</p></div>` : ''}
        <p class="pm-err" id="pmTakeErr"></p>
      </div>
      <footer class="pm-sheet-foot">
        <button class="pm-btn ghost" data-x>Cancel</button>
        <button class="pm-btn ${iBuy ? 'buy' : 'sell'}" id="pmTakeGo">${iBuy ? 'Buy' : 'Sell'} AX</button>
      </footer>`);
    const pkr = w.querySelector('#pmPkr'), ax = w.querySelector('#pmAx'), err = w.querySelector('#pmTakeErr');
    let method = (o.payment_methods || [])[0];
    pkr.oninput = () => { ax.value = pkr.value ? Math.floor(Number(pkr.value) / o.price_pkr) : ''; err.textContent = ''; };
    ax.oninput = () => { pkr.value = ax.value ? (Number(ax.value) * o.price_pkr).toFixed(2) : ''; err.textContent = ''; };
    w.querySelector('#pmMax').onclick = () => { ax.value = iBuy ? cap : Math.min(cap, bal); ax.oninput(); };
    w.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { w.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x === b)); method = b.dataset.m; });
    w.querySelector('#pmTakeGo').onclick = async () => {
      const n = Math.floor(Number(ax.value || 0));
      if (n < o.min_ax || n > cap) { err.textContent = `Enter between ${fmtAx(o.min_ax)} and ${fmtAx(cap)} AX.`; return; }
      if (!iBuy && !isPractice(o) && n > bal) { err.textContent = `You only have ${fmtAx(bal)} AX.`; return; }
      const go = w.querySelector('#pmTakeGo'); go.disabled = true; go.textContent = 'Opening order…';
      try { await openTrade(o, n, method); }
      catch (e) { err.textContent = errText(e); go.disabled = false; go.textContent = `${iBuy ? 'Buy' : 'Sell'} AX`; }
    };
    setTimeout(() => pkr.focus(), 60);
  }

  function openPostSheet() {
    if (state.practice) { notify('Your trading session is not open. Reload the page and try again.', 'error'); return; }
    const bestAsk = Math.min(...state.orders.filter((o) => o.side === 'sell').map((o) => o.price_pkr), Infinity);
    const ref = isFinite(bestAsk) ? bestAsk : 9.85;
    const bal = Number(state.profile?.balance || 0);
    const w = sheet(`
      ${sheetHead('Post an ad', 'Set your price and limits. Other players trade against it.')}
      <div class="pm-sheet-body">
        <div class="pm-seg wide"><button type="button" class="on buy" data-ps="buy">I want to buy AX</button><button type="button" data-ps="sell">I want to sell AX</button></div>
        <label class="pm-field"><span>Price per AX</span>
          <div class="pm-input"><input id="paPrice" type="number" step="0.01" min="0.01" value="${ref.toFixed(2)}"><em>PKR</em></div>
          <small class="pm-hint">Market reference: ${fmtPkr(ref)} · AX is pegged near ₨10.</small></label>
        <label class="pm-field"><span>Total amount</span>
          <div class="pm-input"><input id="paTotal" type="number" step="1" min="1" placeholder="e.g. 500"><em>AX</em><button type="button" class="pm-max" id="paMax">Max</button></div>
          <small class="pm-hint" id="paTotalHint"></small></label>
        <div class="pm-two">
          <label class="pm-field"><span>Min per order</span><div class="pm-input"><input id="paMin" type="number" step="1" min="1" value="20"><em>AX</em></div></label>
          <label class="pm-field"><span>Max per order</span><div class="pm-input"><input id="paMaxOrder" type="number" step="1" min="1" placeholder="All"><em>AX</em></div></label>
        </div>
        <div class="pm-field"><span>Payment methods <small>(pick up to 3)</small></span>
          <div class="pm-pick multi">${PAYMENT_METHODS.map((m) => `<button type="button" data-m="${esc(m)}" style="--c:${METHOD_COLOR[m]}">${methodLogo(m)}${esc(m)}</button>`).join('')}</div></div>
        <label class="pm-field"><span>Terms <small>(optional)</small></span>
          <textarea id="paTerms" rows="2" maxlength="300" placeholder="e.g. Pay from your own account only. No third-party payments."></textarea></label>
        <div class="pm-summary" id="paSummary"></div>
        <p class="pm-err" id="paErr"></p>
      </div>
      <footer class="pm-sheet-foot"><button class="pm-btn ghost" data-x>Cancel</button><button class="pm-btn gold" id="paGo">Post ad</button></footer>`, 'wide');
    let side = 'buy';
    const q = (s) => w.querySelector(s);
    const picked = () => [...w.querySelectorAll('.pm-pick [data-m].on')].map((b) => b.dataset.m);
    const update = () => {
      const p = Number(q('#paPrice').value || 0), tot = Number(q('#paTotal').value || 0);
      q('#paTotalHint').textContent = side === 'sell' ? `Balance ${fmtAx(bal)} AX. The full amount is locked in escrow while the ad is live.` : 'Nothing is locked now. Sellers lock their AX when they take your ad.';
      q('#paSummary').innerHTML = tot && p ? `${side === 'sell' ? 'You sell' : 'You buy'} up to <b>${fmtAx(tot)} AX</b> for <b>${fmtPkr(tot * p)}</b> at ${fmtPkr(p)} each.` : '';
    };
    w.querySelectorAll('[data-ps]').forEach((b) => b.onclick = () => { side = b.dataset.ps; w.querySelectorAll('[data-ps]').forEach((x) => { x.classList.toggle('on', x === b); x.classList.toggle('buy', x === b && side === 'buy'); x.classList.toggle('sell', x === b && side === 'sell'); }); update(); });
    w.querySelectorAll('.pm-pick [data-m]').forEach((b) => b.onclick = () => { if (!b.classList.contains('on') && picked().length >= 3) return notify('Pick up to 3 payment methods'); b.classList.toggle('on'); });
    ['#paPrice', '#paTotal'].forEach((s) => q(s).oninput = update);
    q('#paMax').onclick = () => { if (side === 'sell') { q('#paTotal').value = bal; update(); } };
    update();
    q('#paGo').onclick = async () => {
      const err = q('#paErr');
      const total = Math.trunc(Number(q('#paTotal').value || 0));
      const methods = picked();
      if (!total) { err.textContent = 'Enter the total amount of AX.'; return; }
      if (side === 'sell' && total > bal) { err.textContent = `You only have ${fmtAx(bal)} AX.`; return; }
      if (!methods.length) { err.textContent = 'Pick at least one payment method.'; return; }
      const go = q('#paGo'); go.disabled = true; go.textContent = 'Posting…';
      try {
        await rpc('p2p_create_order', {
          p_side: side, p_price_pkr: Number(q('#paPrice').value), p_total_ax: total,
          p_min_ax: Math.trunc(Number(q('#paMin').value || 1)), p_max_ax: Math.trunc(Number(q('#paMaxOrder').value || 0)),
          p_payment_methods: methods, p_terms: q('#paTerms').value
        });
        closeSheet(); notify('Ad posted. It is live in the market.', 'success');
        state.view = 'ads'; afterBalanceChange(); refreshAll();
      } catch (e) { err.textContent = errText(e); go.disabled = false; go.textContent = 'Post ad'; }
    };
  }

  function openAppealSheet() {
    const t = state.trade;
    const w = sheet(`
      ${sheetHead('Appeal this order', 'Escrow is frozen until support has reviewed it.')}
      <div class="pm-sheet-body">
        <div class="pm-terms warn"><b>${I('warning')} Before you appeal</b><p>Try the chat first. Most problems are a slow bank transfer. False appeals can get your account restricted.</p></div>
        <label class="pm-field"><span>What happened?</span><select id="apReason">${REPORT_REASONS.map((r) => `<option>${esc(r)}</option>`).join('')}</select></label>
        <label class="pm-field"><span>Details</span><textarea id="apDetails" rows="3" placeholder="Transaction ID, time, account used: anything that helps support check it."></textarea></label>
        <label class="pm-field"><span>Evidence <small>(optional)</small></span><input id="apFile" type="file" accept="image/*"></label>
        <p class="pm-err" id="apErr"></p>
      </div>
      <footer class="pm-sheet-foot"><button class="pm-btn ghost" data-x>Back</button><button class="pm-btn sell" id="apGo">Submit appeal</button></footer>`);
    w.querySelector('#apGo').onclick = async () => {
      const go = w.querySelector('#apGo'); go.disabled = true;
      if (isPractice(t)) { t.status = 'disputed'; practiceSystem(t, 'Appeal submitted. Escrow is frozen while support reviews the order.'); closeSheet(); renderTrade(); return; }
      try {
        const f = w.querySelector('#apFile').files[0];
        const path = f ? await uploadProof(f) : null;
        await rpc('p2p_report', { p_trade_id: t.id, p_reason: w.querySelector('#apReason').value, p_details: w.querySelector('#apDetails').value, p_evidence_url: path });
        closeSheet(); notify('Appeal submitted. Escrow is frozen pending review.', 'success');
        await enterTrade(t.id);
      } catch (e) { w.querySelector('#apErr').textContent = errText(e); go.disabled = false; }
    };
  }

  function confirmSheet(title, body, okLabel, tone) {
    return new Promise((resolve) => {
      const w = sheet(`${sheetHead(title)}<div class="pm-sheet-body"><p class="pm-confirm">${body}</p></div>
        <footer class="pm-sheet-foot"><button class="pm-btn ghost" data-no>Go back</button><button class="pm-btn ${tone === 'good' ? 'buy' : tone === 'bad' ? 'sell' : 'gold'}" data-yes>${esc(okLabel)}</button></footer>`, 'narrow');
      w._resolve = resolve;
      w.querySelector('[data-no]').onclick = () => { w._resolve = null; w.remove(); resolve(false); };
      w.querySelector('[data-yes]').onclick = () => { w._resolve = null; w.remove(); resolve(true); };
    }).then((v) => !!v);
  }

  // resolves File, null (no receipt), or undefined (cancelled)
  function pickReceipt() {
    return new Promise((resolve) => {
      const t = state.trade;
      const w = sheet(`${sheetHead('Confirm payment', `Only continue if you sent <b>${fmtPkr(t.total_pkr)}</b> via ${esc(t.payment_method)}.`)}
        <div class="pm-sheet-body">
          <label class="pm-drop" id="prDrop">${I('image')}<span id="prName">Attach the receipt screenshot (recommended)</span><input type="file" accept="image/*" id="prFile" hidden></label>
          <p class="pm-hint">Marking an order paid without paying can get your account banned.</p>
        </div>
        <footer class="pm-sheet-foot"><button class="pm-btn ghost" data-x>Not yet</button><button class="pm-btn buy" id="prGo">Yes, I've paid</button></footer>`, 'narrow');
      w._resolve = resolve;
      const f = w.querySelector('#prFile');
      f.onchange = () => { w.querySelector('#prName').textContent = f.files[0] ? f.files[0].name : 'Attach the receipt screenshot (recommended)'; w.querySelector('#prDrop').classList.toggle('on', !!f.files[0]); };
      w.querySelector('#prGo').onclick = () => { w._resolve = null; w.remove(); resolve(f.files[0] || null); };
    });
  }

  // -- public API --------------------------------------------------------------
  window.P2P = {
    init,
    refresh: refreshAll,
    open() { if (typeof window.switchSection === 'function') window.switchSection('marketplace'); refreshAll(); },
    onShow() { if (state.ready && !state.trade) refreshAll(); },
    async snapshot() { return { asks: [], bids: [] }; },
    async signOut() { try { if (state.client) await state.client.auth.signOut({ scope: 'local' }); } catch (_) {} state.session = null; },
    get state() { return state; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
