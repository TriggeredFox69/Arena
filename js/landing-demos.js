(() => {
  'use strict';

  const demos = [
    {
      key: 'pool', label: 'Live table · Ranked', round: 'FINAL RACK', prize: '2,400 AX',
      p1: ['AK', 'YOUR TURN', 'ARX_KING'], p2: ['N7', 'LEVEL 16', 'NOVA_7'],
      title: '8 Ball Pool cue strike demo',
      scene: `<div class="ld-scene ld-media-demo ld-media-pool"><video src="assets/demos/pool-fhd.mp4" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="ld-media-vignette"></div><div class="ld-demo-caption"><strong>8 Ball Pool</strong><span>Contact. Control. Finish.</span></div></div>`
    },
    {
      key: 'ludo', label: 'Live board · Classic', round: 'RACE TO HOME', prize: '1,600 AX',
      p1: ['LS', 'ROLLING', 'LUDO_STAR'], p2: ['RK', '3 TOKENS HOME', 'ROLL_KING'],
      title: 'Ludo token and dice demo',
      scene: `<div class="ld-scene ld-media-demo"><video src="assets/demos/ludo-fhd-v2.mp4" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="ld-media-vignette"></div><div class="ld-demo-caption"><strong>Ludo Stars</strong><span>Roll six. Enter the race.</span></div></div>`
    },
    {
      key: 'chess', label: 'Ranked strategy · Live', round: 'MOVE 24', prize: '3,200 AX',
      p1: ['QK', 'YOUR MOVE', 'QUEEN_KNIGHT'], p2: ['BM', 'CLOCK 00:18', 'BISHOP_MIND'],
      title: 'Chess move and capture demo',
      scene: `<div class="ld-scene ld-media-demo"><video src="assets/demos/chess-fhd.mp4" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="ld-media-vignette"></div><div class="ld-demo-caption"><strong>Chess Royale</strong><span>See the line before it opens.</span></div></div>`
    },
    {
      key: 'hockey', label: 'Neon arena · Live', round: 'SUDDEN DEATH', prize: '1,900 AX',
      p1: ['VX', 'ATTACKING', 'VOLT_X'], p2: ['NP', 'DEFENDING', 'NEON_PULSE'],
      title: 'Glow Hockey rally demo',
      scene: `<div class="ld-scene ld-media-demo"><video src="assets/demos/hockey-fhd.mp4" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="ld-media-vignette"></div><div class="ld-demo-caption"><strong>Glow Hockey</strong><span>React fast. Own the angle.</span></div></div>`
    },
    {
      key: 'carrom', label: 'Precision board · Live', round: 'BREAK SHOT', prize: '2,100 AX',
      p1: ['CS', 'AIM LOCKED', 'CARROM_STRIKE'], p2: ['Q7', 'QUEEN COVER', 'QUEEN_7'],
      title: 'Carrom break shot demo',
      scene: `<div class="ld-scene ld-media-demo ld-media-carrom"><video src="assets/demos/carrom-fhd.mp4" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="ld-media-vignette"></div><div class="ld-demo-caption"><strong>Carrom Clash</strong><span>Break the cluster. Cover the queen.</span></div></div>`
    },
    {
      key: 'checkers', label: 'Tactical arena · Live', round: 'KING HUNT', prize: '1,800 AX',
      p1: ['RD', 'FORCED JUMP', 'RED_CROWN'], p2: ['IV', '2 KINGS', 'IVORY_MOVE'],
      title: 'Checkers jump demo',
      scene: `<div class="ld-scene ld-media-demo"><video src="assets/demos/checkers-fhd-v3.mp4" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="ld-media-vignette"></div><div class="ld-demo-caption"><strong>Checkers</strong><span>Jump. Capture. Crown the king.</span></div></div>`
    }
  ];

  function chooseStart() {
    let previous = '';
    try { previous = localStorage.getItem('arenax_last_landing_demo') || ''; } catch (_) {}
    const choices = demos.map((_, i) => i).filter(i => demos[i].key !== previous);
    return choices[Math.floor(Math.random() * choices.length)] ?? 0;
  }

  // Phones get 854px clips (~100-800KB), desktops 1280px; the originals were up to 4K / 26MB.
  const variant = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches ? 'sd' : 'hd';
  const sceneFor = demo => demo.scene
    .replace(/assets\/demos\/[\w-]+\.mp4/, `assets/demos/${demo.key}-${variant}.mp4`);

  function initLandingDemos() {
    const viewport = document.getElementById('lxDemoViewport');
    const card = document.getElementById('lxDemoCard');
    if (!viewport || !card) return;
    const fields = {
      label: document.getElementById('lxDemoLabel'), round: document.getElementById('lxDemoRound'), prize: document.getElementById('lxDemoPrize'),
      p1Badge: document.getElementById('lxDemoP1Badge'), p1Meta: document.getElementById('lxDemoP1Meta'), p1: document.getElementById('lxDemoP1'),
      p2Badge: document.getElementById('lxDemoP2Badge'), p2Meta: document.getElementById('lxDemoP2Meta'), p2: document.getElementById('lxDemoP2')
    };
    const dots = document.getElementById('lxDemoDots');
    let current = chooseStart();
    let timer = null;

    if (dots) dots.innerHTML = demos.map((d, i) => `<i data-demo="${i}" title="${d.key}"></i>`).join('');

    const render = (index, initial = false) => {
      const demo = demos[index];
      if (!demo) return;
      const apply = () => {
        viewport.innerHTML = sceneFor(demo);
        viewport.setAttribute('aria-label', demo.title);
        card.dataset.demo = demo.key;
        fields.label.textContent = demo.label; fields.round.textContent = demo.round; fields.prize.textContent = demo.prize;
        fields.p1Badge.textContent = demo.p1[0]; fields.p1Meta.textContent = demo.p1[1]; fields.p1.textContent = demo.p1[2];
        fields.p2Badge.textContent = demo.p2[0]; fields.p2Meta.textContent = demo.p2[1]; fields.p2.textContent = demo.p2[2];
        dots?.querySelectorAll('i').forEach((dot, i) => dot.classList.toggle('active', i === index));
        card.classList.remove('is-switching');
        try { localStorage.setItem('arenax_last_landing_demo', demo.key); } catch (_) {}
      };
      if (initial) apply();
      else { card.classList.add('is-switching'); window.setTimeout(apply, 360); }
    };

    const next = () => {
      current = (current + 1) % demos.length;
      render(current);
    };
    const restart = () => { window.clearInterval(timer); timer = window.setInterval(next, 15000); };

    dots?.addEventListener('click', event => {
      const dot = event.target.closest('[data-demo]');
      if (!dot) return;
      const index = Number(dot.dataset.demo);
      if (!Number.isInteger(index) || index === current) return;
      current = index; render(current); restart();
    });

    // Only play while the landing page is on screen: logged-in users never see it,
    // so drop the video (stops download + decode) and the rotation timer.
    const landingOn = () => document.body.classList.contains('landing-active') && !document.hidden;
    let running = false;
    const sync = () => {
      const on = landingOn();
      if (on === running) return;
      running = on;
      if (on) { render(current, true); restart(); }
      else { window.clearInterval(timer); viewport.innerHTML = ''; }
    };
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', sync);
    sync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLandingDemos, { once: true });
  else initLandingDemos();
})();
