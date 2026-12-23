/* ArenaX game effects, shared by all six games.
   One canvas over the page draws sparks, rings, trails and fireworks; short praise
   words are real text so they can be translated. Nothing runs while nothing is
   happening, particle numbers are capped, and slow phones get fewer of them.

   All positions are in screen pixels. Use AxFx.at(el, x, y, w, h) to turn a point
   on a board (w x h units, drawn inside el) into screen pixels.

     AxFx.burst(x, y, { colors, count, speed, size, gravity, life, shape })
     AxFx.ring(x, y, { color, size, width, life })
     AxFx.flash(x, y, { color, size, life })
     AxFx.trail(x, y, color, size)
     AxFx.text('Nice!', x, y, { color, size })
     AxFx.shake(el, pixels)      AxFx.buzz(ms)      AxFx.fireworks(n)
   Everything is safe to call at any time, and does little or nothing for people
   who asked their device for reduced motion. */
(function () {
  'use strict';
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const GOLD = ['#fff2b8', '#ffd56b', '#f0b429', '#ffffff'];

  let canvas, ctx, dpr = 1, W = 0, H = 0, raf = 0, last = 0, slow = 0, quality = weak ? 0.55 : 1;
  let parts = [], rings = [], dirty = null;
  const cap = () => Math.round(260 * quality);

  function setup() {
    if (canvas) return true;
    if (!document.body) return false;
    const css = document.createElement('style');
    css.textContent =
      '.axfx-canvas{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;pointer-events:none;z-index:9000;display:block!important;background:none!important;border:0!important;border-radius:0!important;filter:none!important}' + // game pages style every <canvas> +
      '.axfx-word{position:fixed;left:0;top:0;z-index:9001;pointer-events:none;white-space:nowrap;font-family:Orbitron,Inter,system-ui,sans-serif;font-weight:900;line-height:1.15;letter-spacing:.02em;' +
      'color:var(--c,#ffd56b);-webkit-text-stroke:.16em #1b1206;paint-order:stroke fill;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45));will-change:transform,opacity}' +
      'html[lang=ur] .axfx-word{letter-spacing:0}';
    document.head.appendChild(css);
    canvas = document.createElement('canvas');
    canvas.className = 'axfx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    size();
    addEventListener('resize', size);
    return true;
  }
  function size() {
    dpr = Math.min(weak ? 1 : 1.5, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect();
    W = r.width || innerWidth; H = r.height || innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = null;
  }
  function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // Soft round glow, drawn once per colour and then stamped.
  const glows = new Map();
  function glow(color) {
    let g = glows.get(color);
    if (g) return g;
    g = document.createElement('canvas'); g.width = g.height = 64;
    const c = g.getContext('2d'), k = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    c.fillStyle = color; c.fillRect(0, 0, 64, 64);
    k.addColorStop(0, 'rgba(0,0,0,1)'); k.addColorStop(.35, 'rgba(0,0,0,.45)'); k.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = k; c.fillRect(0, 0, 64, 64);
    if (glows.size > 40) glows.clear();
    glows.set(color, g);
    return g;
  }
  function star(x, y, r, a) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const q = a + i * Math.PI / 5, d = i % 2 ? r * .46 : r;
      ctx.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d);
    }
    ctx.closePath(); ctx.fill();
  }

  function frame(now) {
    const raw = now - last, dt = Math.min(.05, raw / 1000);
    last = now;
    // Three slow frames in a row: use fewer particles from now on.
    slow = raw > 34 ? slow + 1 : Math.max(0, slow - .25);
    if (slow > 3 && quality > .35) { quality = Math.max(.35, quality * .8); slow = 0; }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (dirty) ctx.clearRect(dirty[0], dirty[1], dirty[2] - dirty[0], dirty[3] - dirty[1]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const mark = (x, y, r) => { if (x - r < x0) x0 = x - r; if (y - r < y0) y0 = y - r; if (x + r > x1) x1 = x + r; if (y + r > y1) y1 = y + r; };

    let n = 0;
    for (const r of rings) {
      r.t += dt;
      if (r.t < 0) { rings[n++] = r; continue; }
      const k = r.t / r.life;
      if (k >= 1) continue;
      rings[n++] = r;
      const e = 1 - Math.pow(1 - k, 3);
      ctx.globalAlpha = (1 - k) * r.alpha;
      if (r.fill) {
        const s = r.size * (.5 + .5 * e);
        ctx.drawImage(glow(r.color), r.x - s, r.y - s, s * 2, s * 2); mark(r.x, r.y, s + 2);
      } else {
        const s = r.size * e;
        ctx.lineWidth = Math.max(.5, r.width * (1 - k)); ctx.strokeStyle = r.color;
        ctx.beginPath(); ctx.arc(r.x, r.y, s, 0, 6.2832); ctx.stroke(); mark(r.x, r.y, s + r.width + 2);
      }
    }
    rings.length = n;

    n = 0;
    for (const p of parts) {
      p.t += dt;
      if (p.t < 0) { parts[n++] = p; continue; }
      const k = p.t / p.life;
      if (k >= 1 || p.y > H + 30) continue;
      parts[n++] = p;
      p.vy += p.g * dt;
      const drag = Math.max(0, 1 - p.drag * dt);
      p.vx *= drag; p.vy *= drag;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      ctx.globalAlpha = k < .6 ? 1 : (1 - k) / .4;
      ctx.fillStyle = p.c;
      const s = p.s * (p.kind === 'flake' ? 1 : 1 - k * .7);
      if (p.kind === 'star') star(p.x, p.y, s, p.a);
      else if (p.kind === 'spark') {
        const v = Math.hypot(p.vx, p.vy) || 1, len = Math.min(18, 3 + v * .035) * (1 - k * .5);
        ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(1, s * .7); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / v * len, p.y - p.vy / v * len); ctx.stroke();
      } else if (p.kind === 'flake') {
        const w = s * 2 * Math.abs(Math.cos(p.a * 1.7)) + 1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-w / 2, -s * .55, w, s * 1.1); ctx.restore();
      } else if (p.kind === 'glow') ctx.drawImage(glow(p.c), p.x - s, p.y - s, s * 2, s * 2);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(.4, s), 0, 6.2832); ctx.fill(); }
      mark(p.x, p.y, Math.max(20, p.s * 2 + 2));
    }
    parts.length = n;
    ctx.globalAlpha = 1;
    dirty = x1 > x0 ? [x0 - 2, y0 - 2, x1 + 2, y1 + 2] : null;
    raf = parts.length || rings.length || dirty ? requestAnimationFrame(frame) : 0;
  }

  const Fx = {
    calm,
    GOLD,
    /** Point (x, y) of a w x h board drawn inside `el`, in screen pixels. `s` = pixels per unit. */
    at(el, x, y, w, h) {
      const r = el.getBoundingClientRect();
      return { x: r.left + x / w * r.width, y: r.top + y / h * r.height, s: r.width / w };
    },
    centre(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; },

    burst(x, y, o = {}) {
      if (calm || document.hidden || !setup()) return;
      const colors = o.colors || GOLD, shape = o.shape || 'dot', speed = o.speed || 220;
      const room = cap() - parts.length, n = Math.min(room, Math.max(3, Math.round((o.count || 16) * quality)));
      for (let i = 0; i < n; i++) {
        const a = o.angle == null ? rnd(0, 6.2832) : o.angle + rnd(-1, 1) * (o.spread || .5);
        const v = speed * rnd(.25, 1);
        const kind = shape === 'mix' ? ['dot', 'star', 'spark'][i % 3] : shape;
        parts.push({
          kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.lift || 0), g: o.gravity == null ? 420 : o.gravity, drag: o.drag == null ? 1.6 : o.drag,
          s: (o.size || 4) * rnd(.6, 1.25) * (kind === 'star' ? 1.5 : 1), t: -(o.delay || 0), life: (o.life || .7) * rnd(.65, 1.15), c: colors[i % colors.length], a: rnd(0, 6.28), va: rnd(-6, 6)
        });
      }
      run();
    },
    ring(x, y, o = {}) {
      if (calm || document.hidden || rings.length > 14 || !setup()) return;
      rings.push({ x, y, t: -(o.delay || 0), life: o.life || .5, size: o.size || 60, width: o.width || 5, color: o.color || '#ffd56b', alpha: o.alpha || .95 });
      run();
    },
    flash(x, y, o = {}) {
      if (calm || document.hidden || rings.length > 14 || !setup()) return;
      rings.push({ fill: true, x, y, t: -(o.delay || 0), life: o.life || .35, size: o.size || 80, width: 0, color: o.color || '#fff2b8', alpha: o.alpha || .9 });
      run();
    },
    trail(x, y, color, size) {
      if (calm || document.hidden || parts.length > cap() * .6 || !setup()) return;
      parts.push({ kind: 'glow', x, y, vx: 0, vy: 0, g: 0, drag: 0, s: size || 8, t: 0, life: .28, c: color || '#ffffff', a: 0, va: 0 });
      run();
    },
    /** A praise word that pops in, floats up and fades. */
    text(str, x, y, o = {}) {
      if (document.hidden || !setup()) return;
      const live = document.querySelectorAll('.axfx-word');
      if (live.length > 3) live[0].remove();
      const el = document.createElement('div');
      el.className = 'axfx-word';
      el.setAttribute('aria-hidden', 'true');
      el.textContent = window.AxLang ? AxLang.t(str) : str;
      const px = o.size || 30;
      el.style.fontSize = px + 'px';
      el.style.setProperty('--c', o.color || '#ffd56b');
      document.body.appendChild(el);
      // Keep the whole word on the screen.
      const w = el.offsetWidth, h = el.offsetHeight, vw = document.documentElement.clientWidth;
      const cx = Math.max(w / 2 + 8, Math.min(vw - w / 2 - 8, x)), top = Math.max(8, y - h / 2);
      const pos = (dy, s, r) => `translate(${(cx - w / 2).toFixed(1)}px,${(top + dy).toFixed(1)}px) scale(${s}) rotate(${r || 0}deg)`;
      const done = () => el.remove();
      const ms = o.life || 1150;
      if (calm || !el.animate) { el.style.transform = pos(0, 1); setTimeout(done, ms); return; }
      el.animate([
        { transform: pos(14, .2, -8), opacity: 0 },
        { transform: pos(0, 1.22, 3), opacity: 1, offset: .16 },
        { transform: pos(0, 1, 0), opacity: 1, offset: .28 },
        { transform: pos(-10, 1, 0), opacity: 1, offset: .7 },
        { transform: pos(-44, .92, 0), opacity: 0 }
      ], { duration: ms, easing: 'ease-out', fill: 'both' });
      setTimeout(done, ms + 60);
    },
    shake(el, px) {
      if (calm || !el || !el.animate) return;
      const p = px || 6, k = (x, y) => ({ translate: `${x}px ${y}px` });
      el.animate([k(0, 0), k(-p, p * .4), k(p * .9, -p * .5), k(-p * .6, -p * .3), k(p * .4, p * .2), k(0, 0)], { duration: 320, easing: 'ease-out' });
    },
    buzz(ms) { if (calm) return; try { navigator.vibrate && navigator.vibrate(ms || 15); } catch (_) {} },
    /** Coloured shells across the top of the screen, then falling paper. */
    fireworks(n) {
      if (calm || document.hidden || !setup()) return;
      const sets = [GOLD, ['#ff6b81', '#ffb3c0', '#fff'], ['#5ad1ff', '#b8ecff', '#fff'], ['#63e6a4', '#c8ffe2', '#fff'], ['#c08bff', '#e6d3ff', '#fff']];
      for (let i = 0; i < (n || 4); i++) {
        const x = W * rnd(.15, .85), y = H * rnd(.14, .5), d = i * .24, c = sets[i % sets.length];
        this.flash(x, y, { color: c[1], size: 90, delay: d });
        this.ring(x, y, { color: c[0], size: 80, delay: d, width: 4 });
        this.burst(x, y, { colors: c, count: 26, speed: 330, gravity: 260, life: 1.1, shape: 'mix', delay: d });
      }
      this.paper(40);
    },
    paper(n) {
      if (calm || document.hidden || !setup()) return;
      const c = ['#ffd56b', '#ff6b81', '#5ad1ff', '#63e6a4', '#c08bff', '#ffffff'];
      const room = Math.min(cap() - parts.length, Math.round((n || 40) * quality));
      for (let i = 0; i < room; i++) parts.push({ kind: 'flake', x: rnd(0, W), y: rnd(-H * .25, -10), vx: rnd(-30, 30), vy: rnd(60, 170), g: 60, drag: .15, s: rnd(4, 7), t: 0, life: 5, c: c[i % 6], a: rnd(0, 6), va: rnd(-5, 5) });
      run();
    },
    stats: () => ({ parts: parts.length, rings: rings.length, running: !!raf, quality })
  };
  window.AxFx = Fx;
})();
