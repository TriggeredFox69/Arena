/* ArenaX languages. English is the source text; Urdu lives in js/lang-ur.js.
   Load this first in <head>. With English selected it does nothing at all.
   With Urdu it swaps every known English text on the page, and anything the app
   writes later, before the browser paints it. Unknown text simply stays English.

   AxLang.lang            'en' | 'ur'
   AxLang.t('Games')      translated text
   AxLang.set('ur')       save here + on the account, then reload
   AxLang.ask(done)       "choose your language" screen after sign-up
   Put data-raw on an element whose text must never be translated (names, chat). */
(function () {
  'use strict';
  const KEY = 'arenax_lang', LANGS = ['en', 'ur'];
  const read = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} };
  const lang = LANGS.includes(read(KEY)) ? read(KEY) : 'en';
  const ur = lang === 'ur';
  const root = document.documentElement;
  const base = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'js/';

  let exact = null, patterns = [];
  const lower = new Map();
  const cache = new Map();
  function dict() {
    if (exact) return exact;
    const d = window.AX_LANG_UR;
    if (!d) return {};
    patterns = d.patterns; exact = new Map(Object.entries(d.text));
    for (const [k, v] of Object.entries(d.text)) { const l = k.toLowerCase(); if (!lower.has(l)) lower.set(l, v); }
    return exact;
  }
  const look = k => { const v = exact.get(k); return v === undefined ? lower.get(k.toLowerCase()) : v; };
  // Same text with an emoji, an arrow or other punctuation around it.
  const PUNCT = { '.': '۔', '?': '؟', ',': '،', '...': '…' };
  function loose(k) {
    const m = /^([^\p{L}\p{N}(“"]*)([\s\S]*?)([^\p{L}\p{N})”"]*)$/u.exec(k);
    if (!m || !m[2]) return;
    let v = look(m[1] + m[2]), head = '', tail = m[3];
    if (v === undefined) { head = m[1]; v = look(m[2]); }
    if (v === undefined) for (const p of ['.', '!', '?', '…', ':']) { v = look(m[2] + p); if (v !== undefined) { tail = tail.replace(/^[.!?…:]+/, ''); break; } }
    return v === undefined ? undefined : head + v + (PUNCT[tail] || tail);
  }
  function t(s) {
    if (!ur || s == null) return s;
    s = String(s);
    const core = s.trim();
    if (!core || /[\u0600-\u06ff]/.test(core) || !/[A-Za-z]{2}/.test(core) || /^[-+\d.,\s]*(AX|AXLITE|USDT|PKR|UID|XP|GG|ArenaX)$/.test(core) || /^AX[0-9A-F]{6}$/.test(core)) return s;
    const key = core.replace(/\s+/g, ' ');
    let out = cache.get(key);
    if (out === undefined) {
      const d = dict();
      out = d.get ? look(key) : undefined;
      if (out === undefined) for (const [re, to] of patterns) {
        const m = re.exec(key);
        if (m) { out = typeof to === 'function' ? to(m, t) : to.replace(/([$@])(\d)/g, (_, k, n) => k === '@' ? t(m[n] || '') : m[n] || ''); break; }
      }
      if (out === undefined && d.get) out = loose(key);
      if (out !== undefined && root.dir === 'rtl') out = out.replace(/[→←]/g, a => a === '→' ? '←' : '→'); // "next" points left here
      if (out !== undefined && /[\u0600-\u06ff]/.test(out)) out = '\u200f' + out; // reads right to left even when it starts with AX or a number
      if (out === undefined) { out = null; if (window.AX_LANG_MISS) window.AX_LANG_MISS(key); }
      if (cache.size > 3000) cache.clear();
      cache.set(key, out);
    }
    return out === null ? s : s.replace(core, () => out);
  }

  const ATTRS = ['placeholder', 'title', 'aria-label', 'data-label', 'alt'];
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT|CODE)$/;
  const RAW = '[data-raw],#chatMessages,.dm-messages,.pm-chat-body';
  function text(n) { const v = n.nodeValue, r = t(v); if (r !== v) n.nodeValue = r; }
  function attrs(e) { for (const a of ATTRS) { const v = e.getAttribute(a); if (v) { const r = t(v); if (r !== v) e.setAttribute(a, r); } } }
  function walk(n) {
    if (n.nodeType === 3) { const p = n.parentElement; if (p && !SKIP.test(p.tagName) && !p.closest(RAW)) text(n); return; }
    if (n.nodeType !== 1 || SKIP.test(n.tagName) || n.closest(RAW)) return;
    attrs(n);
    const w = document.createTreeWalker(n, 5, { acceptNode: e => e.nodeType === 1 && (SKIP.test(e.tagName) || e.matches(RAW)) ? 2 : 1 });
    while (w.nextNode()) w.currentNode.nodeType === 3 ? text(w.currentNode) : attrs(w.currentNode);
  }

  if (ur) {
    root.lang = 'ur'; root.classList.add('ur');
    // Whole pages mirror; game tables keep their left-to-right layout.
    if (!/\/games\//.test(location.pathname)) root.dir = 'rtl';
    document.write('<script src="' + base + 'lang-ur.js?v=7"><\/script>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700;800;900&display=swap">' +
      '<link rel="stylesheet" href="' + base + '../css/urdu.css?v=1">');
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') walk(m.target);
        else if (!m.target.closest(RAW)) attrs(m.target);
      }
    }).observe(root, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });

    for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; window[f] = function (m, ...r) { return o.call(window, t(m), ...r); }; }
    const C = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (C) for (const f of ['fillText', 'strokeText', 'measureText']) { const o = C[f]; C[f] = function (s, ...r) { return o.call(this, t(s), ...r); }; }
  }

  async function save(l) {
    const token = read('arenax_token');
    if (!token) return true;
    write('arenax_lang_unsaved', l);
    try {
      const r = await fetch('/api/profile/language', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ lang: l }), signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined });
      if (r.ok) { write('arenax_lang_unsaved', null); return true; }
    } catch (_) {}
    return false; // sent again at the next account sync
  }
  async function set(l, url) {
    if (!LANGS.includes(l)) return;
    write(KEY, l);
    await save(l);
    if (url) location.href = url; else location.reload();
  }
  // The account's language wins on a new device. A choice not yet sent goes out first.
  function fromServer(l) {
    const mine = read('arenax_lang_unsaved');
    if (mine) return void save(mine);
    if (LANGS.includes(l) && l !== lang) { write(KEY, l); return true; }
    if (!l && ur) save(lang);
    return false;
  }

  const cards = sel => '<div class="lg-row" role="radiogroup" aria-label="Language">' +
    [['en', 'English', 'Default'], ['ur', 'اردو', 'Urdu']].map(([k, n, s]) => '<button type="button" class="lg-opt' + (k === sel ? ' on' : '') + '" role="radio" aria-checked="' + (k === sel) + '" data-lang="' + k + '"><strong lang="' + k + '">' + n + '</strong><small>' + s + '</small></button>').join('') + '</div>';
  function bindCards(box, pick) {
    box.querySelectorAll('.lg-opt').forEach(b => b.addEventListener('click', () => {
      box.querySelectorAll('.lg-opt').forEach(o => { const on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-checked', String(on)); });
      pick(b.dataset.lang);
    }));
  }

  function ask(done) {
    const TXT = {
      en: ['Choose your language', 'You can change it later on your Account page.', 'Continue'],
      ur: ['اپنی زبان منتخب کریں', 'آپ اسے بعد میں اپنے اکاؤنٹ کے صفحے سے بدل سکتے ہیں۔', 'جاری رکھیں']
    };
    let sel = lang;
    const box = document.createElement('div');
    box.className = 'lg-ask'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('data-raw', '');
    box.innerHTML = '<div class="lg-box"><img src="assets/brand/arenax-logo.png" alt="ArenaX" width="640" height="105"><h1></h1><p></p>' + cards(sel) + '<button type="button" class="st-btn"></button></div>';
    const go = box.querySelector('.st-btn');
    const show = () => { const x = TXT[sel]; box.dir = sel === 'ur' ? 'rtl' : 'ltr'; box.lang = sel; box.querySelector('h1').textContent = x[0]; box.querySelector('p').textContent = x[1]; go.textContent = x[2]; };
    show(); bindCards(box, l => { sel = l; show(); });
    go.addEventListener('click', async () => {
      go.disabled = true;
      write('arenax_lang_ask', null);
      if (sel !== lang) { write('arenax_lang_tour', '1'); return set(sel); }
      save(sel);
      box.classList.add('out'); setTimeout(() => box.remove(), 220);
      done();
    });
    document.body.appendChild(box);
    go.focus({ preventScroll: true });
  }

  window.AxLang = { lang, t, set, ask, fromServer, cards, bindCards };
})();
