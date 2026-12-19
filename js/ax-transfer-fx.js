/* ==========================================================================
   AX transfer animation: a real 3D coin (WebGL, no library) goes from you to your friend.
   AxTransferFX.prepare();                 // optional: warm up before the send button is tapped
   const fx = AxTransferFX.start({ amount, to, toAvatar, toColor, from, fromAvatar, fromColor });
   fx.success({ txId })   // the gold coin turns into a green tick, small coins land on the friend
   fx.fail(message, title) // the coin flies back to you
   ========================================================================== */
(function () {
  'use strict';

  const CSS = `
.axfx{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;
  background:radial-gradient(90% 55% at 50% 36%,#2a1f0a 0%,#100d08 48%,#070709 100%);opacity:0;transition:opacity .22s ease;
  font-family:Inter,system-ui,sans-serif;color:#faf5ea;-webkit-tap-highlight-color:transparent;padding:16px 0 calc(16px + env(safe-area-inset-bottom))}
.axfx.in{opacity:1}.axfx.out{opacity:0;transition-duration:.3s}
.axfx::before{content:"";position:absolute;inset:0;opacity:0;transition:opacity .6s ease;background:radial-gradient(90% 55% at 50% 36%,#0b3d26 0%,#081710 48%,#070709 100%)}
.axfx.ok::before{opacity:1}
.axfx>*{position:relative}
.axfx-stage{width:min(100%,480px);height:300px;flex:none}
.axfx-stage canvas{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
.axfx-track{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.axfx-track path{fill:none;stroke-linecap:round}
.axfx-track .bg{stroke:rgba(255,231,166,.22);stroke-width:2.5;stroke-dasharray:.1 9}
.axfx-track .fg{stroke:#e8bc4f;stroke-width:2.5;transition:stroke .4s}
.axfx.ok .axfx-track .fg{stroke:#3be08c}.axfx.bad .axfx-track .fg{opacity:0}
.axfx-who{position:absolute;top:196px;width:96px;text-align:center}
.axfx-who.me{left:14px}.axfx-who.you{right:14px}
.axfx-av{width:60px;height:60px;margin:0 auto;border-radius:20px;display:grid;place-items:center;overflow:hidden;
  font-size:23px;font-weight:800;color:#fff;box-shadow:0 0 0 2px #0c0b0a,0 0 0 4px rgba(255,231,166,.3);transition:box-shadow .35s}
.axfx-av img{width:100%;height:100%;object-fit:cover}
.axfx-who span{display:block;margin-top:11px;font-size:13px;font-weight:600;color:#cdc2ab;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.axfx-who.hit .axfx-av{animation:axfxHit .5s cubic-bezier(.3,1.5,.5,1)}
.axfx-who.you.hit .axfx-av{box-shadow:0 0 0 2px #0c0b0a,0 0 0 4px #3be08c}
@keyframes axfxHit{0%{transform:scale(1)}35%{transform:scale(1.17)}100%{transform:scale(1)}}
.axfx-plus{position:absolute;left:50%;top:-34px;padding:5px 11px;border-radius:99px;background:#3be08c;color:#04160c;font-size:13px;font-weight:800;white-space:nowrap;
  opacity:0;transform:translate(-50%,16px) scale(.7);transition:opacity .2s,transform .45s cubic-bezier(.3,1.6,.5,1)}
.axfx-who.you.hit .axfx-plus{opacity:1;transform:translate(-50%,0);transition-delay:.34s}
.axfx-copy{text-align:center;padding:26px 24px 0;width:min(100%,420px)}
.axfx-amt{font-size:46px;line-height:1.1;font-weight:900;letter-spacing:-.035em;font-variant-numeric:tabular-nums}
.axfx-amt small{font-size:.52em;font-weight:800;letter-spacing:0;color:#e8bc4f;margin-left:7px;transition:color .4s}
.axfx.ok .axfx-amt small{color:#3be08c}
.axfx-status{margin-top:10px;font-size:16px;line-height:1.45;font-weight:600;color:#cdc2ab;min-height:24px}
.axfx.ok .axfx-status{color:#6ff0ad}.axfx.bad .axfx-status{color:#ff9aa5}
.axfx-status.swap{animation:axfxSwap .32s ease-out}
@keyframes axfxSwap{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
.axfx-note{margin-top:7px;font-size:13px;line-height:1.45;color:#978c78;min-height:19px}
.axfx-close{margin-top:22px;height:48px;padding:0 34px;border:0;border-radius:14px;font:700 15px Inter,system-ui,sans-serif;background:#2a2a31;color:#faf5ea;cursor:pointer;visibility:hidden}
.axfx.bad .axfx-close{visibility:visible}
.axfx-flat{position:absolute;left:50%;top:50px;width:144px;height:144px;margin-left:-72px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#ffe7a6,#b27c20);box-shadow:inset 0 0 0 8px #8a5d14;transition:background .4s}
.axfx-flat img{width:74%}.axfx-flat svg{display:none;width:62%}
.axfx.ok .axfx-flat{background:linear-gradient(145deg,#6ff0ad,#0f9c58);box-shadow:inset 0 0 0 8px #0a7a44}.axfx.ok .axfx-flat img{display:none}.axfx.ok .axfx-flat svg{display:block}
.axfx.bad .axfx-flat{opacity:.35}
@media (max-height:480px){.axfx-stage{height:210px;margin-top:-6px}.axfx-who{top:112px}.axfx-copy{padding-top:6px}.axfx-amt{font-size:30px}.axfx-status{margin-top:2px}.axfx-note{margin-top:0}.axfx-close{margin-top:6px;height:40px}.axfx-flat{top:20px;width:110px;height:110px;margin-left:-55px}}
@media (prefers-reduced-motion:reduce){.axfx *{animation:none!important}}
`;

  const VS = `
attribute vec3 aP;attribute vec3 aN;attribute float aF;
uniform mat3 uM;uniform vec2 uC;uniform vec2 uRes;uniform float uR;
varying vec3 vL;varying vec3 vN;varying float vF;
void main(){vL=aP;vN=aN;vF=aF;vec3 p=uM*aP;float k=1.0/(1.0-p.z*uR/760.0);
vec2 q=(uC+vec2(p.x,-p.y)*uR*k)/uRes*2.0-1.0;gl_Position=vec4(q.x,-q.y,-p.z*uR/1200.0,1.0);}`;

  // Polished metal lit by a small studio: two soft boxes, a warm floor and a cool rim light.
  const FS = `
precision highp float;
varying vec3 vL;varying vec3 vN;varying float vF;
uniform mat3 uM;uniform sampler2D uA;uniform sampler2D uB;uniform float uOk;uniform float uFade;
float box(vec3 d,vec3 c,vec2 s,float e){vec3 x=normalize(cross(vec3(0.,1.,0.),c));vec3 y=cross(c,x);float f=dot(d,c);
 vec2 q=abs(vec2(dot(d,x),dot(d,y)))/max(f,.001);return step(0.,f)*(1.-smoothstep(s.x-e,s.x+e,q.x))*(1.-smoothstep(s.y-e,s.y+e,q.y));}
vec3 env(vec3 d,float e){float u=d.y*.5+.5;vec3 c=mix(vec3(.16,.11,.07),vec3(.34,.33,.36),smoothstep(.1,.95,u));
 c+=vec3(2.5,2.35,2.1)*box(d,normalize(vec3(-.55,.75,.65)),vec2(.42,.26),e);
 c+=vec3(1.25,1.15,1.)*box(d,normalize(vec3(.95,.15,.5)),vec2(.14,.75),e);
 c+=vec3(1.05,1.,.92)*exp(-2.6*dot(d-vec3(-.22,.28,.93),d-vec3(-.22,.28,.93)));
 c+=vec3(.5,.36,.2)*box(d,normalize(vec3(-.2,-.9,.5)),vec2(.8,.25),e+.1);
 return c;}
void main(){
 float s=sign(vL.z);vec2 uv=vec2(vL.x*s,vL.y)*.5+.5;
 float cut=uOk*1.5-.25;float sw=vL.y*.5+.5+.03*sin(vL.x*9.);float ok=1.-smoothstep(cut-.015,cut+.015,sw);
 vec4 a=texture2D(uA,uv),b=texture2D(uB,uv);vec4 t=mix(a,b,ok);
 vec3 n=vN;float ang=atan(vL.y,vL.x);float r=length(vL.xy);float rel=0.;
 if(vF<.5){vec2 g=(t.xy*2.-1.)*1.5;float ray=sin(ang*72.)*.045*smoothstep(.12,.4,r)*(1.-t.a);
  g+=vec2(-sin(ang)*s,cos(ang))*ray;n=normalize(vec3(g.x*s,g.y,s));rel=t.a;}
 else if(vF>1.5){n=normalize(n+vec3(-sin(ang),cos(ang),0.)*sin(ang*84.)*.55);}
 vec3 N=normalize(uM*n);vec3 R=reflect(vec3(0.,0.,-1.),N);
 float field=vF<.5?1.-rel:0.;
 vec3 e=env(R,mix(.06,.42,field));
 vec3 gold=vec3(1.,.76,.31),deep=vec3(.92,.56,.15);
 vec3 m1=mix(mix(gold,deep,field),vec3(.96,.96,1.),rel*a.z*step(vF,.5));
 vec3 m2=mix(mix(vec3(.16,.90,.48),vec3(.05,.62,.31),field),vec3(1.),rel);
 vec3 m=mix(m1,m2,ok);
 float f=pow(1.-max(N.z,0.),4.);
 vec3 c=m*(e*1.05+.14+.30*field*(1.-ok*.6))+f*.3*e;
 c+=m*rel*mix(.45,1.5,ok);
 c*=1.-.45*(1.-rel)*smoothstep(.06,.5,length(t.xy*2.-1.))*step(vF,.5);
 c*=1.-field*.4*smoothstep(.64,.80,r);
 float line=exp(-pow((sw-cut)*16.,2.))*step(.001,uOk)*step(uOk,.999);c+=vec3(.75,1.,.8)*line*1.6;
 c=c/(1.+c*.32);c=pow(c,vec3(.86));
 gl_FragColor=vec4(c*uFade,uFade);}`;

  const PVS = `attribute vec4 aS;attribute vec4 aK;uniform vec2 uRes;uniform float uD;varying vec4 k;
void main(){k=aK;gl_Position=vec4(aS.x/uRes.x*2.-1.,1.-aS.y/uRes.y*2.,0.,1.);gl_PointSize=aS.z*uD;}`;
  const PFS = `precision mediump float;varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2)*k.a;gl_FragColor=vec4(k.rgb*a,0.);}`;

  const COIN_SRC = 'assets/brand/ax-mark.png';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- 3D renderer (one WebGL context, reused for every transfer) ----
  let gfx; // undefined = not tried, null = no WebGL

  function reliefTexture(gl, draw, blur, S) {
    // Height map from a drawing -> normal in r,g; "silver" in b; coverage in a.
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const x = cv.getContext('2d', { willReadFrequently: true }); draw(x, S);
    const src = x.getImageData(0, 0, S, S).data;
    let h = new Float32Array(S * S), tmp = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) h[i] = src[i * 4 + 3] / 255;
    const pass = (from, to, step, jump) => {
      for (let l = 0; l < S; l++) {
        let sum = 0; const at = i => from[l * jump + clamp(i, 0, S - 1) * step];
        for (let i = -blur; i <= blur; i++) sum += at(i);
        for (let i = 0; i < S; i++) { to[l * jump + i * step] = sum / (2 * blur + 1); sum += at(i + blur + 1) - at(i - blur); }
      }
    };
    for (let k = 0; k < 2; k++) { pass(h, tmp, 1, S); pass(tmp, h, S, 1); }
    const out = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) {
      const p = y * S + i, q = ((S - 1 - y) * S + i) * 4, o = p * 4;
      const dx = h[y * S + Math.min(S - 1, i + 1)] - h[y * S + Math.max(0, i - 1)];
      const dy = h[Math.min(S - 1, y + 1) * S + i] - h[Math.max(0, y - 1) * S + i];
      const hi = Math.max(src[o], src[o + 1], src[o + 2]), lo = Math.min(src[o], src[o + 1], src[o + 2]);
      out[q] = clamp(128 - dx * 127 * blur * 1.6, 0, 255);
      out[q + 1] = clamp(128 + dy * 127 * blur * 1.6, 0, 255);
      out[q + 2] = hi && (hi - lo) / hi < .22 ? 255 : 0;
      out[q + 3] = src[o + 3];
    }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function coinMesh() {
    // Profile from the middle of the front, over the raised rim, to the middle of the back.
    // [radius, z, normal radial, normal z, part] (part 0 face, 1 rim, 2 reeded edge)
    const half = [[0, .085, 0, 1, 0], [.80, .085, 0, 1, 0], [.80, .085, -.6, .8, 1], [.835, .125, -.5, .86, 1], [.86, .135, 0, 1, 1], [.93, .135, .1, .99, 1], [.975, .12, .6, .8, 1], [1, .085, .95, .3, 1], [1, .085, 1, 0, 2]];
    const prof = half.concat(half.slice().reverse().map(([r, z, a, b, f]) => [r, -z, a, -b, f]));
    const N = 112, v = [], idx = [];
    for (let j = 0; j <= N; j++) {
      const a = j / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      for (const [r, z, nr, nz, f] of prof) v.push(c * r, s * r, z, c * nr, s * nr, nz, f);
    }
    const P = prof.length;
    for (let j = 0; j < N; j++) for (let i = 0; i < P - 1; i++) {
      if (prof[i][0] === prof[i + 1][0] && prof[i][1] === prof[i + 1][1]) continue;
      const a = j * P + i, b = a + P; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    return { v: new Float32Array(v), idx: new Uint16Array(idx) };
  }

  function prepare() {
    if (gfx !== undefined) return gfx;
    gfx = null;
    try {
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
      if (!gl) return null;
      const prog = (vs, fs) => {
        const p = gl.createProgram();
        for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader');
        const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
        return { p, u, a: n => gl.getAttribLocation(p, n) };
      };
      const coin = prog(VS, FS), pts = prog(PVS, PFS), mesh = coinMesh();
      const vb = gl.createBuffer(), ib = gl.createBuffer(), pb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);

      const tick = reliefTexture(gl, (x, S) => {
        x.strokeStyle = '#fff'; x.lineWidth = S * .115; x.lineCap = x.lineJoin = 'round';
        x.beginPath(); x.moveTo(S * .285, S * .525); x.lineTo(S * .44, S * .67); x.lineTo(S * .72, S * .35); x.stroke();
      }, 4, 256);
      let mark = reliefTexture(gl, () => {}, 1, 4);
      const img = new Image();
      img.onload = () => { try { mark = reliefTexture(gl, (x, S) => { const w = S * .7, hh = w * img.height / img.width; x.drawImage(img, (S - w) / 2, (S - hh) / 2, w, hh); }, 3, 512); } catch (_) {} };
      img.src = COIN_SRC;

      let W = 0, H = 0, D = 1;
      gfx = {
        canvas: cv,
        size(w, h) { D = Math.min(2, window.devicePixelRatio || 1); W = w; H = h; cv.width = Math.round(w * D); cv.height = Math.round(h * D); },
        lost: () => gl.isContextLost(),
        // coins: [{x,y,r,rx,ry,ok,fade}], sparks: flat array of x,y,size,0,r,g,b,a
        draw(coins, sparks) {
          gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.useProgram(coin.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
          gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
          [['aP', 3, 0], ['aN', 3, 12], ['aF', 1, 24]].forEach(([n, c, o]) => { const l = coin.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 28, o); });
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mark); gl.uniform1i(coin.u.uA, 0);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tick); gl.uniform1i(coin.u.uB, 1);
          gl.uniform2f(coin.u.uRes, W, H);
          for (const c of coins) {
            if (c.r < .5 || c.fade <= 0) continue;
            gl.clear(gl.DEPTH_BUFFER_BIT);
            const cx = Math.cos(c.rx), sx = Math.sin(c.rx), cy = Math.cos(c.ry), sy = Math.sin(c.ry), cz = Math.cos(c.rz || 0), sz = Math.sin(c.rz || 0);
            // column-major Rz * Rx * Ry
            const m = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
            const M = []; for (let k = 0; k < 9; k += 3) M.push(cz * m[k] - sz * m[k + 1], sz * m[k] + cz * m[k + 1], m[k + 2]);
            gl.uniformMatrix3fv(coin.u.uM, false, M);
            gl.uniform2f(coin.u.uC, c.x, c.y); gl.uniform1f(coin.u.uR, c.r); gl.uniform1f(coin.u.uOk, c.ok || 0); gl.uniform1f(coin.u.uFade, c.fade == null ? 1 : c.fade);
            gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_SHORT, 0);
          }
          if (sparks.length) {
            gl.useProgram(pts.p); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE);
            gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sparks), gl.DYNAMIC_DRAW);
            for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i);
            [['aS', 0], ['aK', 16]].forEach(([n, o]) => { const l = pts.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); });
            gl.uniform2f(pts.u.uRes, W, H); gl.uniform1f(pts.u.uD, D);
            gl.drawArrays(gl.POINTS, 0, sparks.length / 8);
          }
        }
      };
      gfx.size(64, 64); gfx.draw([{ x: 32, y: 32, r: 20, rx: 0, ry: 0, fade: 1 }], [0, 0, 1, 0, 0, 0, 0, 0]); // compile now, not mid-animation
    } catch (e) { console.warn('[transfer fx] 3D unavailable:', e.message); gfx = null; }
    return gfx;
  }

  function injectCss() {
    if (document.getElementById('axfx-css')) return;
    const s = document.createElement('style'); s.id = 'axfx-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  let current = null;

  function start(o) {
    o = o || {};
    injectCss();
    if (current) current.kill();
    if (gfx && gfx.lost()) gfx = undefined;
    const G = prepare();
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const amount = (Number(o.amount) || 0).toLocaleString();
    const face = (cls, name, label, avatar, color) => `<div class="axfx-who ${cls}">${cls === 'you' ? `<div class="axfx-plus">+${amount} AX</div>` : ''}
      <div class="axfx-av" style="background:${esc(color || '#5b4a1e')}">${avatar ? `<img src="${esc(avatar)}" alt="" data-i="${esc((name || '?').charAt(0).toUpperCase())}">` : esc((name || '?').charAt(0).toUpperCase())}</div><span>${esc(label)}</span></div>`;

    const root = document.createElement('div');
    root.className = 'axfx'; root.id = 'axfx';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Sending AX');
    root.innerHTML = `
      <div class="axfx-stage">
        <svg class="axfx-track" aria-hidden="true"><path class="bg"/><path class="fg" pathLength="1" stroke-dasharray="0 2"/></svg>
        ${face('me', o.from || 'You', 'You', o.fromAvatar, o.fromColor)}${face('you', o.to, o.to, o.toAvatar, o.toColor)}
        ${G ? '' : `<div class="axfx-flat"><img src="${COIN_SRC}" alt=""><svg viewBox="0 0 100 100"><path d="M22 53 43 73 80 30" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`}
      </div>
      <div class="axfx-copy">
        <div class="axfx-amt">${amount}<small>AX</small></div>
        <div class="axfx-status" role="status">Sending to ${esc(o.to)}</div>
        <div class="axfx-note"></div>
        <button class="axfx-close" type="button">Close</button>
      </div>`;
    root.querySelectorAll('.axfx-av img').forEach(i => { i.onerror = () => { i.parentNode.textContent = i.dataset.i; }; });
    document.body.appendChild(root);

    const $ = s => root.querySelector(s);
    const stage = $('.axfx-stage'), me = $('.axfx-who.me'), you = $('.axfx-who.you'), status = $('.axfx-status'), note = $('.axfx-note'), fg = $('.axfx-track .fg');
    if (G) stage.appendChild(G.canvas);

    // Geometry, in stage pixels
    let W, H, A, B, C, R;
    function layout() {
      W = stage.clientWidth; H = stage.clientHeight;
      const c = el => { const a = el.querySelector('.axfx-av'); return { x: el.offsetLeft + a.offsetLeft + a.offsetWidth / 2, y: el.offsetTop + a.offsetTop + a.offsetHeight / 2 }; };
      A = c(me); B = c(you); R = H < 260 ? 54 : 74; C = { x: W / 2, y: H < 260 ? 72 : 116 };
      const top = C.y - (A.y - C.y) * .55;
      const d = `M${A.x} ${A.y - 40}C${A.x + 10} ${top + 30} ${C.x - 70} ${C.y} ${C.x} ${C.y}S${B.x - 10} ${top + 30} ${B.x} ${B.y - 40}`;
      root.querySelectorAll('.axfx-track path').forEach(p => p.setAttribute('d', d));
      if (G) G.size(W, H);
    }
    layout();
    window.addEventListener('resize', layout);
    void root.offsetWidth; root.classList.add('in');

    const say = t => { status.textContent = t; status.classList.remove('swap'); void status.offsetWidth; status.classList.add('swap'); };
    const bez = (a, c, b, t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * c.y + t * t * b.y });

    // ---- Timeline ----
    const FLY = reduce ? 0 : 650, MIN = reduce ? 500 : 1550, LAND = reduce ? 250 : 900;
    const t0 = performance.now();
    let phase = 'go', tPhase = 0, yaw0 = 0, yaw1 = 0, raf = 0, dead = false, settled = false, confirmSaid = false, last = t0, hit = false, trackTo = .5;
    let sparks = [];
    const spark = (x, y, vx, vy, life, size, col) => { if (sparks.length < 160) sparks.push({ x, y, vx, vy, life, age: 0, size, col }); };
    const GOLD = [1, .72, .28], GREEN = [.25, 1, .6];
    const minis = reduce ? [] : Array.from({ length: 7 }, (_, i) => ({ d: 120 + i * 62, side: (i % 3 - 1) * 26, sp: 9 + i % 3 * 3 }));
    // Turns slowly while the face is towards you, quickly while it is edge-on.
    const spinAt = ms => { const w = ms / 1000 * 3.1; return w - .34 * Math.sin(2 * w); };
    const hover = now => { const s = (now - t0 - FLY) / 1000; return { x: C.x, y: C.y + Math.sin(s * 2.6) * 4, r: R, rx: -.2 + Math.sin(s * 1.9) * .07, ry: spinAt(now - t0 - FLY), fade: 1, ok: 0 }; };

    function land(kind, now) {
      phase = kind; tPhase = now;
      const y = hover(now).ry; yaw0 = y; yaw1 = (Math.ceil(y / Math.PI) + (reduce ? 0 : 2)) * Math.PI;
    }

    function frame(now) {
      if (dead) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const t = now - t0, coins = [];
      let c, track;

      if (phase === 'go' && t < FLY) {
        // Tossed out of your picture, flipping, growing towards the camera
        const k = t / FLY, e = easeOut(k), p = bez(A, { x: A.x + 8, y: C.y - 70 }, C, e);
        c = { x: p.x, y: p.y, r: 14 + (R - 14) * easeInOut(k), rx: -.2 - (1 - e) * Math.PI * 3, ry: 0, rz: (1 - e) * -.5, fade: clamp(k * 6, 0, 1), ok: 0 };
        if (k < .62) for (let i = 0; i < 2; i++) spark(p.x + (Math.random() - .5) * c.r, p.y + (Math.random() - .5) * c.r, (Math.random() - .5) * 40, 20 + Math.random() * 50, .55, 5 + Math.random() * 6, GOLD);
        track = e * .5;
      } else if (phase === 'go' || phase === 'wait') {
        phase = 'wait'; c = hover(now); track = .5;
        if (!confirmSaid) { confirmSaid = true; say('Confirming on AX blockchain…'); }
      } else if (phase === 'ok') {
        const s = now - tPhase, k = clamp(s / LAND, 0, 1), e = easeOut(k), h = hover(now);
        const pop = 1 + Math.sin(clamp((s - LAND * .25) / (LAND * .6), 0, 1) * Math.PI) * .13;
        c = { x: C.x, y: C.y + (h.y - C.y) * (1 - k * .5), r: R * pop, rx: h.rx * (1 - e) - .06 * e, ry: yaw0 + (yaw1 - yaw0) * e + Math.sin(s / 700) * .16 * e, fade: 1, ok: clamp((s - LAND * .22) / (LAND * .55), 0, 1) };
        track = .5 + .5 * easeInOut(clamp(s / 620, 0, 1));
        for (const m of minis) {
          const q = (s - m.d) / 560; if (q <= 0 || q >= 1) continue;
          const u = q * q * (3 - 2 * q), p = bez({ x: C.x + R * .55, y: C.y - R * .3 }, { x: B.x - 6 + m.side * .6, y: C.y - 74 - m.side }, B, u);
          coins.push({ x: p.x, y: p.y, r: 13 - 3 * u, rx: -.4 + q * 3, ry: q * m.sp, fade: clamp(q * 8, 0, 1) * clamp((1 - q) * 9, 0, 1), ok: 0 });
          if (Math.random() < .6) spark(p.x, p.y, (Math.random() - .5) * 24, (Math.random() - .5) * 24, .35, 6, GOLD);
        }
        if (!hit && s > (minis.length ? minis[0].d + 500 : 0)) {
          hit = true; you.classList.add('hit');
          if (navigator.vibrate) try { navigator.vibrate([16, 40, 26]); } catch (_) {}
          if (!reduce) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, v = 90 + Math.random() * 120; spark(C.x + Math.cos(a) * R, C.y + Math.sin(a) * R, Math.cos(a) * v, Math.sin(a) * v, .5 + Math.random() * .35, 5 + Math.random() * 6, GREEN); }
        }
      } else { // 'bad': the coin goes back to you
        const k = clamp((now - tPhase) / (reduce ? 1 : 620), 0, 1), e = easeInOut(k), p = bez(C, { x: A.x + 30, y: C.y - 50 }, A, e);
        c = { x: p.x, y: p.y, r: R + (14 - R) * e, rx: -.2 + e * Math.PI * 2, ry: yaw0, fade: clamp((1 - k) * 6, 0, 1), ok: 0 };
        track = .5 * (1 - e);
        if (k >= 1 && !hit) { hit = true; me.classList.add('hit'); }
      }

      coins.push(c); // last, so the small coins come out from behind it
      fg.setAttribute('stroke-dasharray', `${track} 2`);
      if (G) {
        const flat = [];
        sparks = sparks.filter(p => (p.age += dt) < p.life);
        for (const p of sparks) { p.vx *= .97; p.vy = p.vy * .97 + 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.age / p.life; flat.push(p.x, p.y, p.size * (.5 + a), 0, p.col[0], p.col[1], p.col[2], a); }
        G.draw(coins, flat);
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function kill() {
      if (dead) return; dead = true;
      cancelAnimationFrame(raf); window.removeEventListener('resize', layout); document.removeEventListener('keydown', onKey);
      root.remove(); if (current === api) current = null;
    }
    function close() {
      if (dead || root.classList.contains('out')) return;
      root.classList.add('out'); setTimeout(kill, 320);
    }
    const onKey = e => { if (e.key === 'Escape' && settled && /\b(ok|bad)\b/.test(root.className)) close(); };
    document.addEventListener('keydown', onKey);
    root.addEventListener('click', e => { if (root.classList.contains('ok') || e.target.closest('.axfx-close')) close(); });

    function settle(kind, text, noteText) {
      if (settled) return Promise.resolve();
      settled = true;
      return new Promise(resolve => setTimeout(() => {
        if (dead) return resolve();
        land(kind, performance.now());
        setTimeout(() => {
          root.classList.add(kind); say(text); note.textContent = noteText || '';
          if (kind === 'bad') $('.axfx-close').focus({ preventScroll: true });
          else setTimeout(close, 2300);
          resolve();
        }, kind === 'ok' ? LAND * .4 : 250);
      }, Math.max(0, MIN - (performance.now() - t0))));
    }

    const api = {
      success(r) {
        const id = r && r.txId ? String(r.txId).replace(/-/g, '') : '';
        return settle('ok', 'Transfer done on AX blockchain', id ? 'Transaction ' + (id.length > 18 ? id.slice(0, 8) + '…' + id.slice(-6) : id) : '');
      },
      fail(msg, title) { return settle('bad', title || 'Not sent', msg || 'Something went wrong. Try again.'); },
      close, kill
    };
    current = api;
    return api;
  }

  window.AxTransferFX = { start, prepare };
})();
