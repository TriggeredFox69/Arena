/* ==========================================================================
   AX transfer animation (real 3D, WebGL, no library).
   A gold AX coin spins inside two orbiting rings that carry blocks. When the server
   confirms, the rings snap into a circle and the coin lands on a green tick.
   AxTransferFX.prepare();                       // optional: warm up before sending
   const fx = AxTransferFX.start({ amount, to, toUid });
   fx.success({ txId })    // green tick, "Transfer done on AX blockchain"
   fx.fail(message, title) // red cross
   ========================================================================== */
(function () {
  'use strict';

  const CSS = `
.axfx{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:#1a1a20;
  opacity:0;transition:opacity .22s ease;font-family:Inter,system-ui,sans-serif;color:#faf5ea;-webkit-tap-highlight-color:transparent;padding:16px 0 calc(16px + env(safe-area-inset-bottom))}
.axfx.in{opacity:1}.axfx.out{opacity:0;transition-duration:.3s}
.axfx>*{position:relative}
.axfx-stage{width:min(100%,480px);height:370px;flex:none}
.axfx-stage canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.axfx-glow{position:absolute;left:50%;top:50%;width:760px;height:760px;margin:-380px;border-radius:50%;opacity:.9;transition:opacity .5s;
  background:radial-gradient(closest-side,rgba(206,145,38,.34),rgba(150,98,20,.13) 45%,transparent)}
.axfx-glow.g{opacity:0;background:radial-gradient(closest-side,rgba(46,255,146,.5),rgba(24,190,104,.17) 46%,transparent)}
.axfx-glow.r{opacity:0;background:radial-gradient(closest-side,rgba(235,64,84,.28),rgba(140,24,40,.11) 45%,transparent)}
.axfx.ok .axfx-glow,.axfx.bad .axfx-glow{opacity:0}.axfx.ok .axfx-glow.g,.axfx.bad .axfx-glow.r{opacity:1}
.axfx-wave{position:absolute;left:50%;top:50%;width:250px;height:250px;margin:-125px;border-radius:50%;border:3px solid #7dffbb;opacity:0}
.axfx.boom .axfx-wave{animation:axfxWave .85s cubic-bezier(.12,.7,.3,1)}.axfx.boom .axfx-wave.b{animation-duration:1.15s;animation-delay:.1s;border-width:1.5px}
@keyframes axfxWave{0%{opacity:.95;transform:scale(.72)}100%{opacity:0;transform:scale(2.3)}}
.axfx-copy{text-align:center;padding:14px 24px 0;width:min(100%,420px)}
.axfx-amt{font-size:50px;line-height:1.08;font-weight:900;letter-spacing:-.035em;font-variant-numeric:tabular-nums}
.axfx-amt small{font-size:.52em;font-weight:800;letter-spacing:0;color:#e8bc4f;margin-left:8px;transition:color .4s}
.axfx.ok .axfx-amt small{color:#2cf08a}
.axfx.boom .axfx-amt{animation:axfxPop .5s cubic-bezier(.3,1.5,.5,1)}
@keyframes axfxPop{0%{transform:scale(1)}35%{transform:scale(1.1)}100%{transform:scale(1)}}
.axfx-to{margin-top:7px;font-size:15px;line-height:1.45;color:#c4bdaf;overflow:hidden;text-overflow:ellipsis}.axfx-to b{color:#faf5ea;font-weight:700}
.axfx-bar{width:210px;height:4px;margin:22px auto 0;border-radius:9px;background:rgba(255,231,166,.14);overflow:hidden}
.axfx-bar i{display:block;height:100%;border-radius:9px;background:#e8bc4f;transform:scaleX(0);transform-origin:left;transition:transform 2.2s cubic-bezier(.15,.7,.3,1),background .3s}
.axfx.in .axfx-bar i{transform:scaleX(.82)}
.axfx.ok .axfx-bar i{transform:scaleX(1);transition-duration:.35s;background:#2cf08a}.axfx.bad .axfx-bar i{background:#ff6b7c}
.axfx-status{margin-top:14px;font-size:16px;line-height:1.45;font-weight:600;color:#dad3c3;min-height:24px}
.axfx.ok .axfx-status{color:#6ff0ad}.axfx.bad .axfx-status{color:#ff9aa5}
.axfx-status.swap{animation:axfxSwap .3s ease-out}
@keyframes axfxSwap{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
.axfx-note{margin-top:5px;font-size:13px;line-height:1.45;color:#b9b2a5;min-height:19px}
.axfx-close{margin-top:16px;height:48px;padding:0 34px;border:0;border-radius:14px;font:700 15px Inter,system-ui,sans-serif;background:#3b3b44;color:#faf5ea;cursor:pointer;visibility:hidden}
.axfx.bad .axfx-close{visibility:visible}
.axfx-flat{position:absolute;left:50%;top:50%;width:176px;height:176px;margin:-88px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#ffe7a6,#b27c20);box-shadow:inset 0 0 0 10px #8a5d14}
.axfx-flat img{width:74%}.axfx-flat svg{display:none;width:60%;fill:none;stroke:#fff;stroke-width:12;stroke-linecap:round;stroke-linejoin:round}
.axfx.ok .axfx-flat{background:linear-gradient(145deg,#5dffa6,#12cf6c);box-shadow:inset 0 0 0 8px #8dffc4,0 0 46px rgba(46,255,146,.55)}.axfx.bad .axfx-flat{background:linear-gradient(145deg,#ff9aa5,#c22840);box-shadow:inset 0 0 0 10px #8f1a2e}
.axfx.ok .axfx-flat img,.axfx.bad .axfx-flat img{display:none}.axfx.ok .axfx-flat .y,.axfx.bad .axfx-flat .n{display:block}
@media (max-height:640px){.axfx-stage{height:270px}.axfx-amt{font-size:40px}.axfx-bar{margin-top:14px}.axfx-flat{transform:scale(.74)}.axfx-wave{width:180px;height:180px;margin:-90px}}
@media (max-height:480px){.axfx{flex-direction:row;gap:8px}.axfx-stage{width:290px}.axfx-copy{width:300px;padding:0 16px 0 0}.axfx-close{margin-top:6px;height:42px}}
@media (prefers-reduced-motion:reduce){.axfx *{animation:none!important}}
`;

  const VS = `
attribute vec3 aP;attribute vec3 aN;attribute float aF;
uniform mat3 uM;uniform vec3 uO;uniform vec2 uC;uniform vec2 uRes;uniform float uR;
varying vec3 vL;varying vec3 vN;varying float vF;
void main(){vL=aP;vN=aN;vF=aF;vec3 p=uM*aP*uR+uO;float k=1.0/(1.0-p.z/760.0);
vec2 q=(uC+vec2(p.x,-p.y)*k)/uRes*2.0-1.0;gl_Position=vec4(q.x,-q.y,-p.z/1200.0,1.0);}`;

  // Polished metal lit by a small studio: two soft boxes, a warm floor and a cool rim light.
  const FS = `
precision highp float;
varying vec3 vL;varying vec3 vN;varying float vF;
uniform mat3 uM;uniform sampler2D uA;uniform sampler2D uB;uniform float uOk;uniform float uFade;uniform float uBad;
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
 if(vF<.5){vec2 g=(t.xy*2.-1.)*1.5;float ray=sin(ang*72.)*.045*smoothstep(.12,.4,r)*(1.-t.a)*(1.-ok);
  g+=vec2(-sin(ang)*s,cos(ang))*ray;n=normalize(vec3(g.x*s,g.y,s));rel=t.a;}
 else if(vF>1.5){n=normalize(n+vec3(-sin(ang),cos(ang),0.)*sin(ang*84.)*.55);}
 vec3 N=normalize(uM*n);vec3 R=reflect(vec3(0.,0.,-1.),N);
 float field=vF<.5?1.-rel:0.;
 vec3 e=env(R,mix(.06,.42,field));float face=field*ok*(1.-uBad);
 e=mix(e,vec3(1.02)+.30*vec3(vL.y),face*.82);
 vec3 gold=vec3(1.,.76,.31),deep=vec3(.92,.56,.15);
 vec3 m1=mix(mix(gold,deep,field),vec3(.96,.96,1.),rel*a.z*step(vF,.5));
 vec3 m2=mix(mix(mix(vec3(.30,1.,.56),vec3(.03,.86,.38),field),mix(vec3(.98,.24,.32),vec3(.72,.08,.17),field),uBad),vec3(1.),rel);
 vec3 m=mix(m1,m2,ok);
 float f=pow(1.-max(N.z,0.),4.);
 vec3 c=m*(e*1.05+.14+.30*field*(1.-ok*.6))+f*.3*e;
 c+=m*rel*mix(.45,1.5,ok);c+=vec3(.02,.34,.15)*face;
 c*=1.-.45*(1.-face*.86)*(1.-rel)*smoothstep(.06,.5,length(t.xy*2.-1.))*step(vF,.5);
 c*=1.-field*.4*(1.-face*.8)*smoothstep(.64,.80,r);
 float line=exp(-pow((sw-cut)*16.,2.))*step(.001,uOk)*step(uOk,.999);c+=mix(vec3(.75,1.,.8),vec3(1.,.7,.7),uBad)*line*1.6*step(vF+.5,2.6);
 c=c/(1.+c*.32);c=pow(c,vec3(.86));
 gl_FragColor=vec4(c*uFade,uFade);}`;

  const PVS = `attribute vec4 aS;attribute vec4 aK;uniform vec2 uRes;uniform float uD;varying vec4 k;
void main(){k=aK;gl_Position=vec4(aS.x/uRes.x*2.-1.,1.-aS.y/uRes.y*2.,0.,1.);gl_PointSize=aS.z*uD;}`;
  const PFS = `precision mediump float;varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2)*k.a;gl_FragColor=vec4(k.rgb*a,0.);}`;

  const COIN_SRC = 'assets/brand/ax-mark.png';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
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

  // ---- Small matrix helpers (column-major 3x3) ----
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
  const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
  const mul = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2]); return o; };
  const at = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

  function ringMesh(tube) { // flat band with rounded edges, radius 1
    const N = 144, M = 12, v = [], idx = [];
    for (let j = 0; j <= N; j++) {
      const a = j / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i <= M; i++) {
        const b = i / M * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b), r = 1 + cb * tube;
        v.push(c * r, s * r, sb * tube * 1.5, c * cb, s * cb, sb, 1);
      }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    return { v: new Float32Array(v), idx: new Uint16Array(idx) };
  }
  function blockMesh() { // cube with bevelled edges
    const v = [], idx = [], b = .78;
    const quad = (p, n) => { const k = v.length / 7; p.forEach((q, i) => v.push(...q, ...(Array.isArray(n[0]) ? n[i] : n), 1)); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    const mk = (a, x, y, z) => { const o = [0, 0, 0]; o[a[0]] = x; o[a[1]] = y; o[a[2]] = z; return o; };
    for (const a of ax) for (const s of [-1, 1]) quad([mk(a, -b, -b, s), mk(a, b, -b, s), mk(a, b, b, s), mk(a, -b, b, s)], mk(a, 0, 0, s));
    for (const a of ax) for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const n1 = mk(a, 0, 0, s), n2 = mk(a, 0, t, 0); // bevel between the z=s face and the y=t face
      quad([mk(a, -b, t * b, s), mk(a, b, t * b, s), mk(a, b, t, s * b), mk(a, -b, t, s * b)], [n1, n1, n2, n2]);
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
      const metal = prog(VS, FS), pts = prog(PVS, PFS), pb = gl.createBuffer();
      const load = m => {
        const o = { vb: gl.createBuffer(), ib: gl.createBuffer(), n: m.idx.length };
        gl.bindBuffer(gl.ARRAY_BUFFER, o.vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
        return o;
      };
      const meshes = { coin: load(coinMesh()), ring: load(ringMesh(.02)), thin: load(ringMesh(.012)), block: load(blockMesh()) };

      const line = points => reliefTexture(gl, (x, S) => {
        x.strokeStyle = '#fff'; x.lineWidth = S * .135; x.lineCap = x.lineJoin = 'round';
        x.beginPath(); points.forEach(([a, b, move]) => move ? x.moveTo(S * a, S * b) : x.lineTo(S * a, S * b)); x.stroke();
      }, 4, 256);
      const tick = line([[.275, .525, 1], [.435, .68], [.735, .345]]), cross = line([[.34, .34, 1], [.66, .66], [.66, .34, 1], [.34, .66]]);
      let mark = reliefTexture(gl, () => {}, 1, 4);
      const img = new Image();
      img.onload = () => { try { mark = reliefTexture(gl, (x, S) => { const w = S * .7, hh = w * img.height / img.width; x.drawImage(img, (S - w) / 2, (S - hh) / 2, w, hh); }, 3, 512); } catch (_) {} };
      img.src = COIN_SRC;

      let W = 0, H = 0, D = 1;
      gfx = {
        canvas: cv,
        size(w, h) { D = Math.min(2, window.devicePixelRatio || 1); W = w; H = h; cv.width = Math.round(w * D); cv.height = Math.round(h * D); },
        lost: () => gl.isContextLost(),
        // items: [{mesh, m, r, off:[x,y,z], ok, bad, fade}] around (x,y); sparks: flat x,y,size,0,r,g,b,a
        draw(x, y, items, sparks) {
          gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.useProgram(metal.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
          const u = metal.u;
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mark); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1);
          gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uC, x, y);
          let bound = null;
          for (const c of items) {
            if (c.r < .5 || c.fade <= 0) continue;
            if (bound !== c.mesh) {
              bound = c.mesh; const g = meshes[bound];
              gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib);
              [['aP', 3, 0], ['aN', 3, 12], ['aF', 1, 24]].forEach(([n, k, o]) => { const l = metal.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 28, o); });
            }
            gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.bad ? cross : tick);
            gl.uniformMatrix3fv(u.uM, false, c.m); gl.uniform3fv(u.uO, c.off || [0, 0, 0]);
            gl.uniform1f(u.uR, c.r); gl.uniform1f(u.uOk, c.ok || 0); gl.uniform1f(u.uBad, c.bad ? 1 : 0); gl.uniform1f(u.uFade, c.fade == null ? 1 : c.fade);
            gl.drawElements(gl.TRIANGLES, meshes[bound].n, gl.UNSIGNED_SHORT, 0);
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
      gfx.size(64, 64); gfx.draw(32, 32, [{ mesh: 'coin', m: rotX(0), r: 20 }], [0, 0, 1, 0, 0, 0, 0, 0]); // compile now, not mid-animation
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

    const root = document.createElement('div');
    root.className = 'axfx'; root.id = 'axfx';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Sending AX');
    root.innerHTML = `
      <div class="axfx-stage">
        <div class="axfx-glow"></div><div class="axfx-glow g"></div><div class="axfx-glow r"></div>
        <div class="axfx-wave"></div><div class="axfx-wave b"></div>
        ${G ? '' : `<div class="axfx-flat"><img src="${COIN_SRC}" alt=""><svg class="y" viewBox="0 0 100 100"><path d="M22 53 43 73 80 30"/></svg><svg class="n" viewBox="0 0 100 100"><path d="M28 28 72 72M72 28 28 72"/></svg></div>`}
      </div>
      <div class="axfx-copy">
        <div class="axfx-amt">${(Number(o.amount) || 0).toLocaleString()}<small>AX</small></div>
        <div class="axfx-to">to <b>${esc(o.to)}</b>${o.toUid && o.toUid !== o.to ? ' · ' + esc(o.toUid) : ''}</div>
        <div class="axfx-bar"><i></i></div>
        <div class="axfx-status" role="status">Signing transaction…</div>
        <div class="axfx-note"></div>
        <button class="axfx-close" type="button">Close</button>
      </div>`;
    document.body.appendChild(root);

    const $ = s => root.querySelector(s);
    const stage = $('.axfx-stage'), status = $('.axfx-status'), note = $('.axfx-note');
    if (G) stage.appendChild(G.canvas);
    let W, H, X, Y, R;
    function layout() { W = stage.clientWidth; H = stage.clientHeight; X = W / 2; Y = H / 2; R = Math.min(94, H * .25, W * .25); if (G) G.size(W, H); }
    layout();
    window.addEventListener('resize', layout);
    void root.offsetWidth; root.classList.add('in');

    const say = t => { status.textContent = t; status.classList.remove('swap'); void status.offsetWidth; status.classList.add('swap'); };

    // ---- Timeline ----
    const IN = reduce ? 1 : 620, MIN = reduce ? 500 : 1750, LAND = reduce ? 250 : 950, BLOCKS = 6;
    const t0 = performance.now();
    let phase = 'spin', tPhase = 0, yaw0 = 0, yaw1 = 0, raf = 0, dead = false, settled = false, boomed = false, last = t0, sparks = [];
    const spark = (x, y, vx, vy, life, size, col) => { if (sparks.length < 220) sparks.push({ x, y, vx, vy, life, age: 0, size, col }); };
    const GOLD = [1, .72, .28], GREEN = [.25, 1, .6];
    // Fast spin-up, then a steady spin that lingers while the logo faces you.
    const spinAt = ms => { const s = ms / 1000, w = s * 4.3; return w - .36 * Math.sin(2 * w) - 7 * Math.exp(-s * 3.4); };
    const back = t => { const c = 1.9, p = t - 1; return 1 + (c + 1) * p * p * p + c * p * p; };
    const lerp = (a, b, t) => a + (b - a) * t;

    function frame(now) {
      if (dead) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const t = now - t0, s = t / 1000, items = [];
      const enter = clamp(t / IN, 0, 1), q = phase === 'spin' ? 0 : now - tPhase;
      const k = clamp(q / LAND, 0, 1), e = easeOut(k);
      const lock = phase === 'ok' ? clamp(back(clamp(q / (LAND * .86), 0, 1)), 0, 1.2) : 0; // rings swing flat, a touch past, and settle
      const turned = phase === 'spin' ? 0 : clamp((q - LAND * .3) / (LAND * .5), 0, 1);
      const bad = phase === 'bad';

      // Coin
      let yaw = phase === 'spin' ? spinAt(reduce ? t * .3 : t) : lerp(yaw0, yaw1, e) + Math.sin(q / 640) * .17 * e;
      let cr = R * (reduce ? 1 : back(enter));
      if (phase === 'ok') cr *= 1 + Math.sin(clamp((q - LAND * .62) / 420, 0, 1) * Math.PI) * .12;
      const shake = bad ? Math.sin(q / 32) * 9 * Math.max(0, 1 - Math.abs(q - LAND * .95) / 260) : 0;
      const tilt = lerp(-.2 + Math.sin(s * 2.1) * .07, -.05, e), bob = Math.sin(s * 2.4) * 4 * (1 - e);
      items.push({ mesh: 'coin', m: mul(rotX(tilt), rotY(yaw)), r: cr, ok: turned, bad });

      // Rings: always tilted far enough from edge-on to read as rings; they circle the coin in 3D.
      const grow = reduce ? 1 : back(clamp((t - 130) / 640, 0, 1)), away = bad ? 1 - easeOut(clamp(q / 420, 0, 1)) : 1;
      const pose = (tiltA, az, sp) => mul(mul(rotZ(az * (1 - lock)), rotX(tiltA * (1 - lock))), rotZ(sp));
      const outer = pose(1.12 + Math.sin(s * 1.3) * .08, s * .95 - .5, s * 1.5), inner = pose(-1.02 + Math.sin(s * 1.7) * .08, -s * 1.25 + .9, -s * 2);
      const rOut = R * 1.52 * grow, rIn = R * 1.25 * grow;
      items.push({ mesh: 'ring', m: outer, r: rOut, ok: turned, fade: away }, { mesh: 'thin', m: inner, r: rIn, ok: turned, fade: phase === 'ok' ? 1 - clamp(q / (LAND * .6), 0, 1) : away }); // one clean ring around the tick
      for (let i = 0; i < BLOCKS; i++) {
        const a = i / BLOCKS * Math.PI * 2, p = at(outer, Math.cos(a) * rOut, Math.sin(a) * rOut, 0);
        items.push({ mesh: 'block', m: mul(outer, rotZ(a)), r: R * .092 * grow * (phase === 'ok' ? 1 + Math.sin(clamp((q - LAND * .6 - i * 22) / 320, 0, 1) * Math.PI) * .5 : 1), off: p, ok: turned, fade: away });
        if (!reduce && phase === 'spin' && enter === 1 && Math.random() < .22) { const f = 1 / (1 - p[2] / 760); spark(X + p[0] * f, Y - p[1] * f, (Math.random() - .5) * 22, (Math.random() - .5) * 22, .5, 7, GOLD); }
      }

      if (phase === 'ok' && !boomed && q > LAND * .66) {
        boomed = true; root.classList.add('boom');
        if (navigator.vibrate) try { navigator.vibrate([16, 40, 28]); } catch (_) {}
        if (!reduce) for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283 + Math.random() * .1, v = 110 + Math.random() * 300; spark(X + Math.cos(a) * rOut, Y + Math.sin(a) * rOut, Math.cos(a) * v, Math.sin(a) * v, .55 + Math.random() * .6, 5 + Math.random() * 8, i % 4 ? GREEN : GOLD); }
      }

      if (G) {
        const flat = [];
        sparks = sparks.filter(p => (p.age += dt) < p.life);
        for (const p of sparks) { p.vx *= .955; p.vy = p.vy * .955 + 70 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.age / p.life; flat.push(p.x, p.y, p.size * (.45 + a * .75), 0, p.col[0], p.col[1], p.col[2], a); }
        G.draw(X + shake, Y + bob, items, flat);
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    const steps = [[620, 'Sending to AX network…'], [1250, 'Confirming on AX blockchain…']].map(([ms, text]) => setTimeout(() => { if (phase === 'spin') say(text); }, ms));

    function kill() {
      if (dead) return; dead = true;
      steps.forEach(clearTimeout);
      cancelAnimationFrame(raf); window.removeEventListener('resize', layout); document.removeEventListener('keydown', onKey);
      root.remove(); if (current === api) current = null;
    }
    function close() {
      if (dead || root.classList.contains('out')) return;
      root.classList.add('out'); setTimeout(kill, 320);
    }
    const onKey = e => { if (e.key === 'Escape' && /\b(ok|bad)\b/.test(root.className)) close(); };
    document.addEventListener('keydown', onKey);
    root.addEventListener('click', e => { if (root.classList.contains('ok') || e.target.closest('.axfx-close')) close(); });

    function settle(kind, text, noteText) {
      if (settled) return Promise.resolve();
      settled = true;
      return new Promise(resolve => setTimeout(() => {
        if (dead) return resolve();
        tPhase = performance.now(); phase = kind;
        yaw0 = spinAt(reduce ? (tPhase - t0) * .3 : tPhase - t0);
        yaw1 = (Math.ceil(yaw0 / Math.PI) + (reduce ? 0 : 2)) * Math.PI; // land facing you
        setTimeout(() => {
          root.classList.add(kind); say(text); note.textContent = noteText || '';
          if (kind === 'bad') $('.axfx-close').focus({ preventScroll: true });
          else setTimeout(close, 2100);
          resolve();
        }, LAND * .45);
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
