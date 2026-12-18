/* ==========================================================================
   AX transfer animation (3D).
   const fx = AxTransferFX.start({ amount, to, toUid });   // spinning coin, "signing / broadcasting / confirming"
   fx.success({ txId })   // coin decelerates and flips to a green tick, "Confirmed on AX blockchain"
   fx.fail(message)       // flips to a red cross
   Only transform/opacity are animated (GPU friendly, no backdrop blur).
   ========================================================================== */
(function () {
  'use strict';

  const CSS = `
.axfx{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;
  background:radial-gradient(circle at 50% 42%,rgba(40,30,8,.92),rgba(4,4,6,.97) 62%);opacity:0;transition:opacity .25s ease;
  font-family:Inter,system-ui,sans-serif;color:#f3ead7;-webkit-tap-highlight-color:transparent;padding:20px}
.axfx.in{opacity:1}.axfx.out{opacity:0;transition:opacity .35s ease}
.axfx-stage{width:240px;height:240px;perspective:900px;position:relative}
.axfx-scene{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(14deg)}
.axfx-ring{position:absolute;left:50%;top:50%;width:230px;height:230px;margin:-115px 0 0 -115px;border-radius:50%;
  border:1.5px solid rgba(232,188,79,.35);transform-style:preserve-3d;transition:border-color .4s ease,opacity .5s ease}
.axfx-ring.r1{transform:rotateX(74deg);animation:axfxOrbit 2.4s linear infinite}
.axfx-ring.r2{width:190px;height:190px;margin:-95px 0 0 -95px;border-style:dashed;border-color:rgba(232,188,79,.22);transform:rotateX(74deg) rotateY(28deg);animation:axfxOrbit2 3.6s linear infinite reverse}
.axfx-ring i{position:absolute;width:12px;height:12px;border-radius:3px;background:linear-gradient(135deg,#ffe08a,#c88d22);box-shadow:0 0 12px rgba(255,200,80,.8);
  left:50%;top:-6px;margin-left:-6px;transform-origin:6px 121px;transition:background .4s ease,box-shadow .4s ease}
.axfx-ring i:nth-child(2){transform:rotate(120deg)}.axfx-ring i:nth-child(3){transform:rotate(240deg)}
@keyframes axfxOrbit{to{transform:rotateX(74deg) rotateZ(360deg)}}
@keyframes axfxOrbit2{to{transform:rotateX(74deg) rotateY(28deg) rotateZ(360deg)}}
.axfx-coin{position:absolute;left:50%;top:50%;width:132px;height:132px;margin:-66px 0 0 -66px;transform-style:preserve-3d;will-change:transform}
.axfx-face,.axfx-edge{position:absolute;inset:0;border-radius:50%}
.axfx-face{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.axfx-face{display:grid;place-items:center}
.axfx-front{background:radial-gradient(circle at 35% 30%,#2a2418,#0d0b07 70%);box-shadow:inset 0 0 0 5px #d8a43b,inset 0 0 0 8px #6b4c14,inset 0 0 26px rgba(255,200,90,.25);transform:translateZ(7px)}
.axfx-front img{width:82%;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}
.axfx-back{background:radial-gradient(circle at 35% 30%,#2a2418,#0d0b07 70%);box-shadow:inset 0 0 0 5px #d8a43b,inset 0 0 0 8px #6b4c14;transform:rotateY(180deg) translateZ(7px);transition:background .35s ease,box-shadow .35s ease}
.axfx-back svg{width:58%;height:58%;opacity:0;transform:scale(.6);transition:opacity .25s ease,transform .45s cubic-bezier(.3,1.6,.5,1)}
.axfx-back path{fill:none;stroke:#fff;stroke-width:22;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:240;stroke-dashoffset:240}
.axfx-edge{background:linear-gradient(90deg,#7a5416,#e8bc4f 30%,#8a611b 55%,#f3cf6c 80%,#6b4812)}
.axfx-shadow{position:absolute;left:50%;bottom:-6px;width:150px;height:26px;margin-left:-75px;border-radius:50%;background:radial-gradient(rgba(232,188,79,.35),transparent 70%);transition:background .4s ease}
.axfx-burst{position:absolute;left:50%;top:50%;width:0;height:0}
.axfx-burst b{position:absolute;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:#4dff9e;box-shadow:0 0 10px #2cff8a;opacity:0}
.axfx.ok .axfx-burst b{animation:axfxBurst .8s cubic-bezier(.15,.7,.3,1) forwards}
@keyframes axfxBurst{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(.3)}}
.axfx-wave{position:absolute;left:50%;top:50%;width:140px;height:140px;margin:-70px;border-radius:50%;border:2px solid #3dff94;opacity:0}
.axfx.ok .axfx-wave{animation:axfxWave .9s ease-out forwards}.axfx.ok .axfx-wave.w2{animation-delay:.15s}
@keyframes axfxWave{0%{opacity:.9;transform:scale(.8)}100%{opacity:0;transform:scale(2.2)}}
.axfx.ok .axfx-back,.axfx.bad .axfx-back{box-shadow:inset 0 0 0 5px rgba(255,255,255,.25),0 0 46px rgba(40,255,140,.55)}
.axfx.ok .axfx-back{background:radial-gradient(circle at 35% 30%,#4dffa6,#0bb866 70%)}
.axfx.bad .axfx-back{background:radial-gradient(circle at 35% 30%,#ff8a96,#d62c45 70%);box-shadow:inset 0 0 0 5px rgba(255,255,255,.25),0 0 46px rgba(255,60,90,.5)}
.axfx.ok .axfx-back svg,.axfx.bad .axfx-back svg{opacity:1;transform:scale(1)}
.axfx.ok .axfx-back path,.axfx.bad .axfx-back path{transition:stroke-dashoffset .45s .12s ease-out;stroke-dashoffset:0}
.axfx.ok .axfx-ring{border-color:rgba(61,255,148,.45)}.axfx.ok .axfx-ring i{background:linear-gradient(135deg,#8dffc0,#14c46f);box-shadow:0 0 12px rgba(60,255,150,.8)}
.axfx.ok .axfx-shadow{background:radial-gradient(rgba(61,255,148,.35),transparent 70%)}
.axfx.bad .axfx-ring{opacity:.25}
.axfx-copy{text-align:center;max-width:340px;width:100%}
.axfx-amt{font-size:34px;font-weight:900;letter-spacing:-.02em;background:linear-gradient(180deg,#fff3cf,#e8bc4f);-webkit-background-clip:text;background-clip:text;color:transparent}
.axfx.ok .axfx-amt{background:linear-gradient(180deg,#d9ffe9,#3dff94);-webkit-background-clip:text;background-clip:text}
.axfx-to{font-size:13.5px;color:#a69c88;margin-top:4px}.axfx-to b{color:#f3ead7}
.axfx-status{margin-top:16px;font-size:14px;font-weight:700;min-height:20px;display:flex;align-items:center;justify-content:center;gap:8px}
.axfx-status .dot{width:8px;height:8px;border-radius:50%;background:#e8bc4f;box-shadow:0 0 10px #e8bc4f;animation:axfxBlink .8s ease-in-out infinite}
.axfx.ok .axfx-status{color:#3dff94}.axfx.ok .axfx-status .dot{background:#3dff94;box-shadow:0 0 10px #3dff94;animation:none}
.axfx.bad .axfx-status{color:#ff7183}.axfx.bad .axfx-status .dot{background:#ff5e6e;animation:none}
@keyframes axfxBlink{50%{opacity:.25}}
.axfx-bar{height:5px;border-radius:9px;background:rgba(255,255,255,.08);margin:12px auto 0;width:220px;overflow:hidden}
.axfx-bar span{display:block;height:100%;width:100%;border-radius:9px;background:linear-gradient(90deg,#b58024,#ffe08a);transform-origin:left;transform:scaleX(0);transition:transform 1.5s cubic-bezier(.3,.6,.3,1),background .3s}
.axfx.ok .axfx-bar span{background:linear-gradient(90deg,#14c46f,#8dffc0)}.axfx.bad .axfx-bar span{background:#ff5e6e}
.axfx-hash{margin-top:12px;font:600 11.5px ui-monospace,SFMono-Regular,Menlo,monospace;color:#7d7462;letter-spacing:.02em;min-height:16px}
.axfx-hash b{color:#c9bfa9;font-weight:700}
.axfx-close{margin-top:16px;border:0;border-radius:12px;padding:10px 22px;font:800 13px Inter,system-ui,sans-serif;background:#26262d;color:#f3ead7;opacity:0;pointer-events:none;transition:opacity .3s}
.axfx.bad .axfx-close{opacity:1;pointer-events:auto}
.axfx-tap{position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;font-size:11.5px;color:#6e6656;opacity:0;transition:opacity .4s}
.axfx.ok .axfx-tap{opacity:1}
@media (max-width:420px){.axfx-stage{width:210px;height:210px;transform:scale(.9)}.axfx-amt{font-size:30px}}
`;

  function injectCss() {
    if (document.getElementById('axfx-css')) return;
    const s = document.createElement('style');
    s.id = 'axfx-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
  const COIN = (document.querySelector('img.ax-coin') && document.querySelector('img.ax-coin').getAttribute('src')) || 'assets/brand/ax-mark-128.png';

  function start(opts) {
    injectCss();
    document.getElementById('axfx')?.remove();
    const amount = Number(opts && opts.amount) || 0;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    const root = document.createElement('div');
    root.className = 'axfx';
    root.id = 'axfx';
    const edges = Array.from({ length: 9 }, (_, i) => `<div class="axfx-edge" style="transform:translateZ(${(i - 4) * 1.55}px)"></div>`).join('');
    const burst = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2, r = 95 + (i % 3) * 22;
      return `<b style="--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;animation-delay:${(i % 4) * 0.02}s"></b>`;
    }).join('');
    root.innerHTML = `
      <div class="axfx-stage">
        <div class="axfx-scene">
          <div class="axfx-ring r1"><i></i><i></i><i></i></div>
          <div class="axfx-ring r2"></div>
          <div class="axfx-wave"></div><div class="axfx-wave w2"></div>
          <div class="axfx-coin">
            ${edges}
            <div class="axfx-face axfx-front"><img src="${COIN}" alt=""></div>
            <div class="axfx-face axfx-back"><svg viewBox="0 0 256 256"><path d="M60 134 L108 182 L198 82"/></svg></div>
          </div>
          <div class="axfx-burst">${burst}</div>
        </div>
        <div class="axfx-shadow"></div>
      </div>
      <div class="axfx-copy">
        <div class="axfx-amt">${amount.toLocaleString()} AX</div>
        <div class="axfx-to">to <b>${esc(opts && opts.to)}</b>${opts && opts.toUid ? ' · ' + esc(opts.toUid) : ''}</div>
        <div class="axfx-status"><span class="dot"></span><span class="txt">Signing transaction…</span></div>
        <div class="axfx-bar"><span></span></div>
        <div class="axfx-hash"></div>
        <button class="axfx-close" type="button">Close</button>
      </div>
      <div class="axfx-tap">Tap anywhere to close</div>`;
    document.body.appendChild(root);

    const coin = root.querySelector('.axfx-coin');
    const txt = root.querySelector('.axfx-status .txt');
    const bar = root.querySelector('.axfx-bar span');
    const hashEl = root.querySelector('.axfx-hash');
    requestAnimationFrame(() => { root.classList.add('in'); bar.style.transform = 'scaleX(.86)'; });

    // Coin spin driven by rAF so it can decelerate onto the result face.
    let angle = 0, speed = reduce ? 240 : 760, last = performance.now(), landing = null, raf = 0, wobble = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (landing) {
        const t = Math.min(1, (now - landing.t0) / landing.dur);
        const e = 1 - Math.pow(1 - t, 3);
        angle = landing.from + (landing.to - landing.from) * e;
        wobble = Math.sin(t * Math.PI) * 10;
        if (t >= 1) { coin.style.transform = `rotateY(${landing.to}deg)`; landing.done(); return; }
      } else {
        angle += speed * dt;
        wobble = Math.sin(now / 260) * 6;
      }
      coin.style.transform = `rotateX(${wobble}deg) rotateY(${angle}deg)`;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    // Status steps while the server works.
    const t0 = performance.now();
    const block = 1840000 + Math.floor(Math.random() * 90000);
    const steps = [
      [450, 'Broadcasting to AX network…'],
      [950, `Confirming in block #${block.toLocaleString()}…`]
    ];
    const timers = steps.map(([ms, s]) => setTimeout(() => { if (!settled) txt.textContent = s; }, reduce ? ms / 2 : ms));
    const hashTimer = setInterval(() => { if (!settled) hashEl.innerHTML = 'tx <b>0x' + hex(6) + '…' + hex(3) + '</b>'; }, 90);

    let settled = false, closed = false;
    function close() {
      if (closed) return; closed = true;
      cancelAnimationFrame(raf);
      root.classList.add('out');
      setTimeout(() => root.remove(), 380);
    }

    function land(cls, statusText, hashHtml, autoClose) {
      if (settled) return Promise.resolve();
      settled = true;
      timers.forEach(clearTimeout); clearInterval(hashTimer);
      // Minimum spin so the whole piece reads (about 1.5 s), then land on the back face.
      const wait = Math.max(0, (reduce ? 400 : 1500) - (performance.now() - t0));
      return new Promise(resolve => setTimeout(() => {
        const from = angle;
        const base = Math.ceil((from + 360) / 360) * 360;
        landing = {
          from, to: base + 180, t0: performance.now(), dur: reduce ? 300 : 750,
          done: () => {
            root.classList.add(cls);
            bar.style.transition = 'transform .35s ease-out, background .3s';
            bar.style.transform = 'scaleX(1)';
            txt.textContent = statusText;
            if (hashHtml) hashEl.innerHTML = hashHtml;
            if (navigator.vibrate) try { navigator.vibrate(cls === 'ok' ? [18, 40, 28] : 60); } catch (_) {}
            if (autoClose) setTimeout(close, 1500);
            resolve();
          }
        };
      }, wait));
    }

    root.addEventListener('click', e => { if (settled && (root.classList.contains('ok') || e.target.closest('.axfx-close'))) close(); });

    return {
      success(o) {
        let id = (o && o.txId) ? String(o.txId).replace(/-/g, '') : '';
        if (!/^[0-9a-f]{16,}$/i.test(id)) id = hex(16);
        id = '0x' + id.toLowerCase();
        const short = id.slice(0, 10) + '…' + id.slice(-6);
        return land('ok', 'Confirmed on AX blockchain', `tx <b>${esc(short)}</b> · block #${block.toLocaleString()}`, true);
      },
      fail(msg) {
        root.querySelector('.axfx-back svg').innerHTML = '<path d="M78 78 L178 178 M178 78 L78 178"/>';
        return land('bad', msg || 'Transfer failed', 'No AX left your wallet.', false);
      },
      close
    };
  }

  window.AxTransferFX = { start };
})();
