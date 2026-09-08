/* Analytic 3D spheres: surface normals, rolling textures and studio lighting.
   A single transparent WebGL layer is composited into the existing table canvas. */
class PoolBallRenderer {
    constructor(width, height) {
        this.canvas = document.createElement('canvas');
        this.canvas.width = width;
        this.canvas.height = height;
        const gl = this.gl = this.canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
        if (!gl) throw new Error('WebGL unavailable');
        this.lost = false;
        this.canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); this.lost = true; });
        this.canvas.addEventListener('webglcontextrestored', () => { this.initialize(); this.lost = false; });
        this.initialize();
    }

    initialize() {
        const gl = this.gl;
        const shader = (type, source) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, source); gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
            return s;
        };
        const vertex = shader(gl.VERTEX_SHADER, `
            precision mediump float;
            attribute vec2 position;
            uniform vec2 resolution, center;
            uniform float radius;
            varying vec2 surface;
            void main() {
                surface = position * 1.08;
                vec2 pixel = center + surface * radius;
                gl_Position = vec4(pixel / resolution * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
            }`);
        const fragment = shader(gl.FRAGMENT_SHADER, `
            precision mediump float;
            varying vec2 surface;
            uniform vec3 color;
            uniform vec4 rotation;
            uniform float number, stripe, radius;
            uniform sampler2D labels;
            vec3 rotate(vec3 v, vec4 q) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
            void main() {
                float d = dot(surface, surface);
                if (d > 1.) discard;
                vec3 n = vec3(surface.x, -surface.y, sqrt(max(0., 1. - d)));
                vec3 local = rotate(n, vec4(-rotation.xyz, rotation.w));
                vec3 ivory = vec3(.97, .965, .92);
                vec3 base = color;
                if (number < .5) base = ivory;
                if (stripe > .5) base = mix(color, ivory, smoothstep(.49, .53, abs(local.y)));
                if (number > .5 && abs(local.z) > .86) {
                    vec2 uv = local.xy / 1.02 + .5;
                    if (local.z < 0.) uv.x = 1. - uv.x;
                    float ink = texture2D(labels, vec2((number + uv.x) / 16., 1. - uv.y)).r;
                    base = mix(vec3(.035), ivory, ink);
                }
                vec3 light = normalize(vec3(-.42, .58, .95));
                float diffuse = max(0., dot(n, light));
                float spec = pow(max(0., dot(n, normalize(light + vec3(0.,0.,1.)))), 85.);
                float softbox = pow(max(0., dot(n, normalize(vec3(.4,.55,1.)))), 34.);
                float rim = pow(1. - n.z, 3.);
                vec3 lit = base * (.27 + .73 * diffuse) + vec3(.9,.95,1.) * spec * .8;
                lit += softbox * .16 + vec3(.08,.24,.3) * rim * .35;
                float alpha = 1. - smoothstep(1. - 1.5 / radius, 1., sqrt(d));
                gl_FragColor = vec4(lit * alpha, alpha);
            }`);
        const program = this.program = gl.createProgram();
        gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        gl.deleteShader(vertex); gl.deleteShader(fragment);
        gl.useProgram(program);
        const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
        const attr = gl.getAttribLocation(program, 'position');
        gl.enableVertexAttribArray(attr); gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
        this.uniforms = {};
        for (const key of ['resolution','center','radius','color','rotation','number','stripe','labels']) this.uniforms[key] = gl.getUniformLocation(program, key);
        const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 64;
        const ctx = atlas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,1024,64);
        ctx.fillStyle = '#000'; ctx.font = 'bold 38px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let n = 1; n < 16; n++) ctx.fillText(n, n * 64 + 32, 34);
        const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(this.uniforms.labels, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    draw(ctx, balls, width, height) {
        if (this.lost) return false;
        const gl = this.gl, u = this.uniforms;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(u.resolution, width, height);
        for (const ball of balls) {
            if (ball.isPocketed) continue;
            // Rotation follows displacement, including received online snapshots.
            const prev = ball._renderPosition;
            let q = ball._rotation || [0,0,0,1];
            if (prev) {
                const dx = ball.x - prev.x, dy = ball.y - prev.y, distance = Math.hypot(dx,dy);
                if (distance > .001 && distance < 90) {
                    const half = distance / ball.radius / 2, s = Math.sin(half) / distance;
                    const a = [dy*s, dx*s, 0, Math.cos(half)];
                    q = [a[3]*q[0]+a[0]*q[3]+a[1]*q[2], a[3]*q[1]+a[1]*q[3]-a[0]*q[2], a[3]*q[2]+a[0]*q[1]-a[1]*q[0], a[3]*q[3]-a[0]*q[0]-a[1]*q[1]];
                    const length = Math.hypot(...q); q = q.map(v => v / length);
                }
            }
            ball._rotation = q; ball._renderPosition = {x:ball.x,y:ball.y};
            const hex = parseInt(ball.color.slice(1), 16);
            gl.uniform2f(u.center, ball.x, ball.y); gl.uniform1f(u.radius, ball.radius);
            gl.uniform3f(u.color, (hex>>16)/255, ((hex>>8)&255)/255, (hex&255)/255);
            gl.uniform4fv(u.rotation, q); gl.uniform1f(u.number, ball.number); gl.uniform1f(u.stripe, ball.isStripe ? 1 : 0);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        ctx.drawImage(this.canvas, 0, 0, width, height);
        return true;
    }
}
