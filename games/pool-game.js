// ==========================================
// 8 Ball Pool - Game Engine
// Physics, Cue Stick, AI, Multiplayer
// ==========================================

class Ball {
    constructor(x, y, radius, color, number, isStripe = false) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = radius;
        this.color = color;
        this.number = number;
        this.isStripe = isStripe;
        this.isPocketed = false;
        this.mass = 1;
        this.friction = 0.992;
        this.STOP_SPEED = 0.06;
    }

    update() {
        if (this.isPocketed) return;

        this.x += this.vx;
        this.y += this.vy;

        this.vx *= this.friction;
        this.vy *= this.friction;

        if (Math.abs(this.vx) < this.STOP_SPEED) this.vx = 0;
        if (Math.abs(this.vy) < this.STOP_SPEED) this.vy = 0;
    }

    isMoving() {
        return !this.isPocketed && Math.hypot(this.vx, this.vy) > this.STOP_SPEED;
    }

    draw(ctx) {
        if (this.isPocketed) return;

        const r = this.radius;
        const hx = this.x - r * 0.32;   // highlight offset (light from top-left)
        const hy = this.y - r * 0.32;

        ctx.save();

        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 3;

        // ---- Base ball fill ----
        ctx.beginPath();
        ctx.arc(this.x, this.y, r, 0, Math.PI * 2);

        if (this.number === 0) {
            // Cue ball: plain white with soft shading
            const g = ctx.createRadialGradient(hx, hy, 0, this.x, this.y, r);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.65, '#f5f5f5');
            g.addColorStop(0.9, '#e0e0e0');
            g.addColorStop(1, '#bfbfbf');
            ctx.fillStyle = g;
            ctx.fill();
        } else if (!this.isStripe) {
            // Solid ball: whole ball coloured
            const g = ctx.createRadialGradient(hx, hy, 0, this.x, this.y, r);
            g.addColorStop(0, this.lightenColor(this.color, 60));
            g.addColorStop(0.5, this.color);
            g.addColorStop(1, this.darkenColor(this.color, 42));
            ctx.fillStyle = g;
            ctx.fill();
            ctx.strokeStyle = this.darkenColor(this.color, 58);
            ctx.lineWidth = 1.5;
            ctx.stroke();
        } else {
            // Stripe ball: white base, coloured band across the middle
            const g = ctx.createRadialGradient(hx, hy, 0, this.x, this.y, r);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.7, '#f2f2f2');
            g.addColorStop(1, '#c0c0c0');
            ctx.fillStyle = g;
            ctx.fill();
            ctx.strokeStyle = '#9a9a9a';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.save();
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
            ctx.clip();
            const bandGrad = ctx.createLinearGradient(0, this.y - r * 0.55, 0, this.y + r * 0.55);
            bandGrad.addColorStop(0, this.lightenColor(this.color, 30));
            bandGrad.addColorStop(0.5, this.color);
            bandGrad.addColorStop(1, this.darkenColor(this.color, 35));
            ctx.fillStyle = bandGrad;
            ctx.fillRect(this.x - r, this.y - r * 0.55, r * 2, r * 1.1);
            ctx.restore();
        }

        // ---- Number disc ----
        if (this.number !== 0) {
            ctx.shadowColor = 'transparent';
            const cr = r * 0.58;
            ctx.beginPath();
            ctx.arc(this.x, this.y, cr, 0, Math.PI * 2);
            ctx.fillStyle = 'white';
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.25)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = '#333';
            ctx.font = `bold ${r * 0.72}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.number, this.x, this.y);
        }

        // ---- Specular highlight: makes every ball look glossy / 3D ----
        ctx.shadowColor = 'transparent';
        ctx.beginPath();
        ctx.ellipse(hx - r * 0.22, hy - r * 0.28, r * 0.3, r * 0.2, -0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(hx - r * 0.45, hy - r * 0.5, r * 0.16, r * 0.1, -0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fill();

        // ---- 8-ball: bright rim + glow so it never blends into the dark felt ----
        if (this.number === 8) {
            ctx.shadowColor = 'rgba(255,255,255,0.55)';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r - 1.5, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.restore();
    }

    lightenColor(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.min(255, (num >> 16) + amt);
        const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
        const B = Math.min(255, (num & 0x0000FF) + amt);
        return `rgb(${R}, ${G}, ${B})`;
    }

    darkenColor(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max(0, (num >> 16) - amt);
        const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
        const B = Math.max(0, (num & 0x0000FF) - amt);
        return `rgb(${R}, ${G}, ${B})`;
    }
}

class PoolGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');

        this.tableWidth = 1000;
        this.tableHeight = 500;
        this.canvas.width = this.tableWidth;
        this.canvas.height = this.tableHeight;

        this.ballRadius = 12;
        this.pocketRadius = 22;
        this.cushionMargin = 30;

        this.balls = [];
        this.cueBall = null;
        this.pockets = [];

        this.gameMode = null;
        this.currentPlayer = 1;
        this.player1Type = null;
        this.player2Type = null;
        this.aiDifficulty = 'medium';
        this.lastShooter = null;

        // Online (Quick-Match) state. Set by PoolOnline.handlePoolStart().
        // online=true, myPlayerNumber=1|2 (host is always 1/breaks first).
        // While the local player's shot is resolving, isRemoteShot stays
        // false and this client streams snapshots; while displaying the
        // opponent's shot, isRemoteShot is true and physics is driven purely
        // by incoming snapshots instead of the local update() loop.
        this.online = false;
        this.myPlayerNumber = null;
        this.isRemoteShot = false;
        // True only between OUR OWN fireShot() and the resolution of that
        // shot. Only the client that actually fired a shot is allowed to
        // resolve its outcome — see checkSettleState().
        this.myShotInFlight = false;

        // Aiming
        this.aimAngle = 0;
        this.aimPower = 0;
        // Full power ~48 px per 60-Hz frame: the cue ball crosses the table in
        // about a third of a second and rolls ~5 table lengths, like 8 Ball Pool.
        this.maxPower = 48;
        this.aiPowerScale = 0.78; // the AI's shot lengths were tuned on the old, heavier table
        this.charging = false;
        this.chargeDirection = 1;
        this.cuePullback = 0;             // pixels cue is pulled back
        this.cueStrike = 0;               // strike animation offset (0-1)
        this.cueStriking = false;
        this.isShooting = false;          // balls are moving, waiting to settle

        // Spin (english): spinX = left(-1)/right(+1), spinY = follow(+1)/draw(-1)
        this.spinX = 0;
        this.spinY = 0;
        this._physicsAccumulator = 0;
        this.pocketAnimations = [];

        this.firstBallType = null;
        this.gameStarted = false;
        this.gameOver = false;
        this.turnTimeLimit = 30;
        this.turnTimeLeft = this.turnTimeLimit;
        this.turnTimerRunning = false;
        this.lastTurnTick = null;
        this.turnResolved = false;
        this.awaitingAITurn = false;
        this.aiShotScheduled = false;
        this.tableSettling = false;

        // --- 8-ball rule / shot-tracking state ---
        this.breakShot = true;          // true until the break is complete
        this.shotActive = false;        // true while a shot's balls are in motion
        this.shotPocketed = [];         // balls pocketed on the current shot
        this.firstHitBall = null;       // first ball the cue ball contacted
        this.anyCushion = false;        // whether any ball hit a cushion this shot
        this.cushionHitBalls = new Set(); // distinct balls that reached a rail this shot
        this.player1Pocketed = [];      // ball numbers pocketed by player 1
        this.player2Pocketed = [];      // ball numbers pocketed by player 2
        this.ballInHand = false;        // true when the shooter must place the cue ball
        this.ballInHandPlayer = null;   // player number entitled to place it

        this.cushionBounce = 0.82;
        this.MAX_SPEED = 60;

        this.entryFee = 1;
        this.winAmount = 2;
        this.gameStartedWithBet = false;

        this.audioCtx = null;
        this.soundOn = localStorage.getItem('pool_sound') !== 'off';
        this.lastCollisionSoundAt = 0;
        this.lastCushionSoundAt = 0;
        this.chargeSoundOsc = null;
        this.chargeSoundGain = null;
        this.masterVolume = 0.7;

        this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = this.tableWidth * this.pixelRatio;
        this.canvas.height = this.tableHeight * this.pixelRatio;
        this.ctx.scale(this.pixelRatio, this.pixelRatio);
        try { this.ballRenderer = new PoolBallRenderer(this.canvas.width, this.canvas.height); }
        catch (e) { this.ballRenderer = null; }

        this.initPockets();
        this.initBalls();
        this.setupEventListeners();
        if (window.ResizeObserver) {
            this._canvasObserver = new ResizeObserver(() => this.resizeRenderer());
            this._canvasObserver.observe(this.canvas);
        }
        this.updateSoundButton();
        this.gameLoop();
    }

    ensureAudio() {
        if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
        return this.audioCtx;
    }

    resizeRenderer() {
        const bounds = this.canvas.getBoundingClientRect();
        if (!bounds.width) return;
        const scale = Math.max(.6, Math.min(2, bounds.width / this.tableWidth * (window.devicePixelRatio || 1)));
        const width = Math.round(this.tableWidth * scale), height = Math.round(this.tableHeight * scale);
        if (this.canvas.width === width && this.canvas.height === height) return;
        this.canvas.width = width; this.canvas.height = height;
        this.pixelRatio = width / this.tableWidth;
        this.ctx.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);
        if (this.ballRenderer) { this.ballRenderer.canvas.width=width; this.ballRenderer.canvas.height=height; }
        this.tableSurface = null;
    }

    beep(freq, dur, type = 'sine', vol = 0.08, when = 0) {
        if (!this.soundOn) return;
        try {
            const ctx = this.ensureAudio();
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = type;
            o.frequency.value = freq;
            g.gain.setValueAtTime(vol * this.masterVolume, ctx.currentTime + when);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
            o.connect(g); g.connect(ctx.destination);
            o.start(ctx.currentTime + when);
            o.stop(ctx.currentTime + when + dur);
        } catch (e) {}
    }

    startChargeSound() {
        try { this.ensureAudio(); } catch (e) {}
    }

    updateChargeSound() {
        if (!this.soundOn || !this.chargeSoundOsc || !this.chargeSoundGain) return;
        try {
            const ctx = this.ensureAudio();
            const powerNorm = Math.max(0, Math.min(1, this.aimPower / 100));
            this.chargeSoundOsc.frequency.setTargetAtTime(170 + powerNorm * 95, ctx.currentTime, 0.045);
            this.chargeSoundGain.gain.setTargetAtTime((0.008 + powerNorm * 0.014) * this.masterVolume, ctx.currentTime, 0.05);
        } catch (e) {}
    }

    stopChargeSound() {
        if (!this.chargeSoundOsc || !this.chargeSoundGain) return;
        try {
            const ctx = this.ensureAudio();
            this.chargeSoundGain.gain.cancelScheduledValues(ctx.currentTime);
            this.chargeSoundGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.045);
            const osc = this.chargeSoundOsc;
            setTimeout(() => {
                try { osc.stop(); } catch (e) {}
            }, 120);
        } catch (e) {}
        this.chargeSoundOsc = null;
        this.chargeSoundGain = null;
    }

    playPoolSound(kind, intensity = 1, position = this.tableWidth / 2) {
        if (['shot', 'ballHit', 'cushion', 'pocket', 'scratch'].includes(kind)) {
            this.playImpactSound(kind, intensity, position);
            return;
        }
        const i = Math.max(0.25, Math.min(2, intensity));
        switch (kind) {
            case 'foul':
                this.beep(190, 0.08, 'sine', 0.075);
                this.beep(130, 0.16, 'sine', 0.07, 0.05);
                this.beep(95, 0.18, 'triangle', 0.05, 0.12);
                break;
            case 'assign':
                this.beep(460, 0.05, 'triangle', 0.06);
                this.beep(680, 0.06, 'triangle', 0.06, 0.045);
                this.beep(900, 0.08, 'triangle', 0.05, 0.09);
                break;
            case 'place':
                this.beep(560, 0.03, 'sine', 0.05);
                break;
            case 'turn':
                this.beep(420, 0.04, 'sine', 0.04);
                break;
            case 'win':
                [392, 523, 659, 784, 988].forEach((f, idx) => this.beep(f, 0.2, 'triangle', 0.085, idx * 0.09));
                break;
            case 'lose':
                [349, 262, 196, 147].forEach((f, idx) => this.beep(f, 0.2, 'triangle', 0.08, idx * 0.1));
                break;
            case 'ui':
                this.beep(620, 0.03, 'sine', 0.038);
                break;
        }
    }

    updateSoundButton() {
        const btn = document.getElementById('poolSoundBtn');
        if (btn) btn.textContent = this.soundOn ? '🔊' : '🔇';
    }

    playImpactSound(kind, intensity, position) {
        if (!this.soundOn) return;
        try {
            const ctx = this.ensureAudio(), now = ctx.currentTime;
            const pocket = kind === 'pocket' || kind === 'scratch';
            const rail = kind === 'cushion';
            const duration = pocket ? .22 : rail ? .095 : .065;
            const strength = Math.min(1, Math.max(.04, intensity));
            if (!this._impactNoise) {
                this._impactNoise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .3), ctx.sampleRate);
                const data = this._impactNoise.getChannelData(0);
                for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            }
            const noise = ctx.createBufferSource(); noise.buffer = this._impactNoise;
            const filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
            filter.frequency.value = pocket ? 480 : rail ? 650 : kind === 'shot' ? 1800 : 3100;
            filter.Q.value = rail || pocket ? .7 : 1.8;
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(.001, now);
            gain.gain.linearRampToValueAtTime(strength * this.masterVolume * .65, now + .001);
            gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
            const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
            if (pan.pan) pan.pan.value = Math.max(-.75, Math.min(.75, position / this.tableWidth * 1.5 - .75));
            noise.connect(filter); filter.connect(gain); gain.connect(pan); pan.connect(ctx.destination);
            const body = ctx.createOscillator(); body.type = 'sine';
            body.frequency.setValueAtTime(pocket ? 145 : rail ? 190 : 920, now);
            body.frequency.exponentialRampToValueAtTime(pocket ? 65 : rail ? 95 : 540, now + duration);
            const bodyGain = ctx.createGain(); bodyGain.gain.setValueAtTime(strength * .13, now);
            bodyGain.gain.exponentialRampToValueAtTime(.0001, now + duration);
            body.connect(bodyGain); bodyGain.connect(pan);
            noise.start(now); noise.stop(now + duration); body.start(now); body.stop(now + duration);
            noise.onended = () => { noise.disconnect(); filter.disconnect(); gain.disconnect(); };
            body.onended = () => { body.disconnect(); bodyGain.disconnect(); pan.disconnect(); };
        } catch (e) {}
    }

    toggleSound() {
        this.soundOn = !this.soundOn;
        localStorage.setItem('pool_sound', this.soundOn ? 'on' : 'off');
        this.updateSoundButton();
        if (this.soundOn) this.playPoolSound('ui');
    }

    initPockets() {
        const m = this.cushionMargin - 6;
        this.pockets = [
            { x: m, y: m },
            { x: this.tableWidth / 2, y: m },
            { x: this.tableWidth - m, y: m },
            { x: m, y: this.tableHeight - m },
            { x: this.tableWidth / 2, y: this.tableHeight - m },
            { x: this.tableWidth - m, y: this.tableHeight - m }
        ];
    }

    initBalls() {
        this.balls = [];

        this.cueBall = new Ball(this.tableWidth * 0.22, this.tableHeight / 2, this.ballRadius, '#ffffff', 0);
        this.balls.push(this.cueBall);

        const colors = this.ballColors();

        const startX = this.tableWidth * 0.66;
        const startY = this.tableHeight / 2;
        const spacing = this.ballRadius * 2.02;

        let ballIndex = 0;
        outer:
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col <= row; col++) {
                if (ballIndex >= 15) break outer;

                const x = startX + row * spacing * 0.866;
                const y = startY + (col - row / 2) * spacing;

                // Eight in the center; opposite groups in the two back corners.
                const ballNumber = [1, 10, 2, 3, 8, 11, 12, 4, 13, 5, 6, 14, 7, 15, 9][ballIndex];
                // Stripes are 9-15 inclusive. This read `< 15`, which left
                // ball 15 classified as a SOLID — so solids had 8 balls and
                // stripes only 6. That skewed the whole rule set: the solids
                // player could never clear their group on 7 pots, so
                // getPlayerBallsRemaining() never hit 0 and the 8-ball
                // win/loss verdict was wrong, and potting the 15 as the
                // stripes player counted as potting the opponent's ball.
                // (makeBallDot already used the correct `< 16`, so the two
                // disagreed about the same ball.)
                const isStripe = ballNumber > 8 && ballNumber <= 15;

                const ball = new Ball(x, y, this.ballRadius, colors[ballNumber - 1], ballNumber, isStripe);
                this.balls.push(ball);

                ballIndex++;
            }
        }
    }

    setupEventListeners() {
        const stop = (e) => e.preventDefault();

        // Mouse: move to aim, hold and pull back to shoot, click to hold the aim.
        // Touch: drag to turn the cue, tap to point it. Power is on the meter.
        this.canvas.addEventListener('pointerdown', e => {
            if (!e.isPrimary || e.button !== 0) return;
            e.preventDefault(); this.canvas.setPointerCapture(e.pointerId);
            this._aimPointer = e.pointerId;
            if (this.hasBallInHandControl()) { this._placing = true; this.placementPos = this.getMousePos(e); return; }
            const start = { x: e.clientX, y: e.clientY, pos: this.getMousePos(e) };
            if (e.pointerType === 'mouse') { if (!this._aimHold) this.handleMouseMove(e); this._pull = start; }
            else this._drag = start;
        });
        this.canvas.addEventListener('pointermove', e => {
            if (this.hasBallInHandControl()) { if (e.pointerType === 'mouse' || e.pointerId === this._aimPointer) this.handleMouseMove(e); return; }
            if (this._pull && e.pointerId === this._aimPointer) return this.pullShot(e);
            if (this._drag && e.pointerId === this._aimPointer) return this.dragAim(e);
            if (e.pointerType !== 'mouse') return;
            if (this._aimHold && (this._aimHold.locked || Math.hypot(e.clientX - this._aimHold.x, e.clientY - this._aimHold.y) < 16)) return;
            this._aimHold = null; this.handleMouseMove(e);
        });
        this.canvas.addEventListener('pointerup', e => {
            if (e.pointerId !== this._aimPointer) return;
            this._aimPointer = null;
            const pull = this._pull, drag = this._drag; this._pull = this._drag = null;
            if (this._placing) { this._placing = false; if (this.hasBallInHandControl()) this.placeCueBallAt(this.getMousePos(e)); return; }
            if (pull) {
                if (this.charging) { this.charging = false; this.stopChargeSound(); if (this.canAim() && !this.ballInHand && this.aimPower >= 4) this.shoot(); else this.cancelPowerStroke(); }
                else if (this.canAim()) this._aimHold = this._aimHold && this._aimHold.locked ? null : { locked: true };
            } else if (drag && !drag.moved) this.handleMouseMove(e);
        });
        this.canvas.addEventListener('pointercancel', () => { this._placing = false; this._aimPointer = this._drag = null; if (this._pull) this.cancelPowerStroke(); });
        this.canvas.addEventListener('contextmenu', e => { stop(e); if (this._pull) this.cancelPowerStroke(); });
        this.canvas.addEventListener('wheel', e => {
            e.preventDefault(); if (!this.canAim() || this.charging || this.ballInHand) return;
            this.nudgeAim(Math.max(-1, Math.min(1, e.deltaY / 100)) * (e.shiftKey ? .0015 : .006), e);
        }, { passive: false });
        document.addEventListener('keydown', e => this.shotKeys(e));
        this.setupShotControls();
        window.addEventListener('blur', () => this.cancelPowerStroke());
        document.addEventListener('visibilitychange', () => {
            this.cancelPowerStroke(); this.lastFrame = null; this._physicsAccumulator = 0;
            if (document.hidden && this.audioCtx) this.audioCtx.suspend().catch(() => {});
        });

        document.getElementById('resetBtn')?.addEventListener('click', () => { this.playPoolSound('ui'); this.resetGame(); });
        document.getElementById('quitBtn')?.addEventListener('click', () => { this.playPoolSound('ui'); this.quitGame(); });
        const soundBtn = document.getElementById('poolSoundBtn');
        if (soundBtn) soundBtn.addEventListener('click', () => this.toggleSound());

        // Orientation prompt for portrait mobile
        this.updateOrientation();
        window.addEventListener('resize', () => this.updateOrientation());
        window.addEventListener('orientationchange', () => this.updateOrientation());
    }

    cancelPowerStroke() {
        this.charging = false; this._powerPointer = this._pull = null; this.aimPower = 0;
        this.stopChargeSound(); this.updatePowerBar();
    }

    // Turn the cue a hair and keep it there until the mouse really moves again.
    nudgeAim(angle, at) {
        this.aimAngle += angle;
        if (!(this._aimHold && this._aimHold.locked)) this._aimHold = at && at.clientX !== undefined ? { x: at.clientX, y: at.clientY } : { locked: true };
    }

    // Mouse: the aim is fixed while the button is down; pulling back sets the power.
    pullShot(e) {
        const p = this._pull; if (!p || !this.canAim() || this.ballInHand || !this.gameStarted) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y, len = Math.hypot(dx, dy);
        if (!this.charging) { if (len < 7) return; this.charging = true; this.startChargeSound(); }
        const forward = dx * Math.cos(this.aimAngle) + dy * Math.sin(this.aimAngle);
        this.aimPower = forward > len * .5 ? 0 : Math.max(0, Math.min(100, (len - 7) / 1.7));
        this.updatePowerBar(); this.updateChargeSound();
    }

    // Touch: the cue turns with the finger around the cue ball. Slow moves turn it finely.
    dragAim(e) {
        const d = this._drag; if (!this.canAim() || this.charging) return;
        const pos = this.getMousePos(e);
        if (!d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; d.moved = true; d.pos = pos; return; }
        const mx = pos.x - d.pos.x, my = pos.y - d.pos.y, rx = d.pos.x - this.cueBall.x, ry = d.pos.y - this.cueBall.y, r = Math.hypot(rx, ry) || 1;
        d.pos = pos;
        this.aimAngle += (rx * my - ry * mx) / r / Math.max(150, r) * Math.min(1, .3 + Math.hypot(mx, my) / 9);
    }

    shotKeys(e) {
        if (!this.gameStarted || e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.key === 'Escape' && this.charging) { this.cancelPowerStroke(); return; }
        if (e.target.closest && e.target.closest('input,select,textarea,button,a,#powerBarContainer,#spinPad')) return;
        if (document.querySelector('.gx-overlay.show,.gx-menu-panel.open') || !this.canAim() || this.ballInHand || this.charging) return;
        const k = e.key, fine = e.shiftKey ? .0008 : .004;
        if (k === 'ArrowLeft') this.nudgeAim(-fine);
        else if (k === 'ArrowRight') this.nudgeAim(fine);
        else if (k === 'ArrowUp' || k === 'ArrowDown') { this.aimPower = Math.max(0, Math.min(100, this.aimPower + (k === 'ArrowUp' ? 4 : -4))); this.updatePowerBar(); }
        else if ((k === ' ' || k === 'Enter') && this.aimPower >= 4) { if (!e.repeat) this.shoot(); }
        else if (k !== ' ') return;
        e.preventDefault();
    }

    setupShotControls() {
        const power = document.getElementById('powerBarContainer');
        if (power) {
            power.addEventListener('pointerdown', e => {
                if (!e.isPrimary || e.button !== 0 || !this.canAim() || this.ballInHand || !this.gameStarted) return;
                e.preventDefault(); power.setPointerCapture(e.pointerId);
                this._powerPointer = e.pointerId; this._powerStart = e.clientY;
                this.charging = true; this.aimPower = 0; this.startChargeSound();
            });
            power.addEventListener('pointermove', e => {
                if (this._powerPointer !== e.pointerId) return;
                const travel = Math.max(60, power.getBoundingClientRect().height * .65);
                this.aimPower = Math.max(0, Math.min(100, (e.clientY - this._powerStart) / travel * 100));
                this.updatePowerBar();
            });
            power.addEventListener('pointerup', e => {
                if (this._powerPointer !== e.pointerId) return;
                this._powerPointer = null; this.charging = false;
                if (this.canAim() && !this.ballInHand) this.shoot(); else this.cancelPowerStroke();
            });
            power.addEventListener('pointercancel', () => this.cancelPowerStroke());
            power.addEventListener('lostpointercapture', () => { if (this._powerPointer != null) this.cancelPowerStroke(); });
            power.addEventListener('keydown', e => {
                if (!this.canAim() || this.ballInHand || !this.gameStarted) return;
                if (['ArrowUp','ArrowDown','Enter',' ','Escape'].includes(e.key)) e.preventDefault();
                if (e.key === 'ArrowUp') this.aimPower = Math.min(100, this.aimPower + 5);
                if (e.key === 'ArrowDown') this.aimPower = Math.max(0, this.aimPower - 5);
                if (e.key === 'Enter' || e.key === ' ') this.shoot();
                if (e.key === 'Escape') this.cancelPowerStroke();
                this.updatePowerBar();
            });
        }
        const spinButton = document.getElementById('spinButton'), panel = document.getElementById('spinPanel');
        const pad = document.getElementById('spinPad');
        if (spinButton && panel && pad) {
            const close = () => { panel.classList.add('hidden'); spinButton.setAttribute('aria-expanded','false'); };
            spinButton.addEventListener('click', () => {
                if (!this.canAim() || this.charging) return;
                const open = panel.classList.toggle('hidden') === false;
                spinButton.setAttribute('aria-expanded', String(open));
            });
            document.getElementById('spinDone').addEventListener('click', close);
            document.getElementById('spinReset').addEventListener('click', () => { this.spinX = this.spinY = 0; this.updateSpinUI(); });
            const select = e => {
                if (!this.canAim() || this.charging) return;
                const r = pad.getBoundingClientRect();
                const x = (e.clientX-r.left-r.width/2)/(r.width*.42), y = -(e.clientY-r.top-r.height/2)/(r.height*.42);
                const length = Math.max(1,Math.hypot(x,y));
                this.spinX = x/length; this.spinY = y/length; this.updateSpinUI();
            };
            pad.addEventListener('pointerdown', e => { if (!e.isPrimary) return; pad.setPointerCapture(e.pointerId); select(e); });
            pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) select(e); });
            pad.addEventListener('keydown', e => {
                if (!this.canAim() || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
                e.preventDefault();
                this.spinX += e.key === 'ArrowLeft' ? -.1 : e.key === 'ArrowRight' ? .1 : 0;
                this.spinY += e.key === 'ArrowDown' ? -.1 : e.key === 'ArrowUp' ? .1 : 0;
                const length = Math.max(1,Math.hypot(this.spinX,this.spinY));
                this.spinX /= length; this.spinY /= length; this.updateSpinUI();
            });
            panel.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); spinButton.focus(); } });
        }
    }

    // With values: shows the opponent's spin without changing ours.
    updateSpinUI(sx = this.spinX, sy = this.spinY) {
        for (const id of ['spinMarker','spinPreview']) {
            const marker = document.getElementById(id);
            if (marker) { marker.style.left = (50+sx*38)+'%'; marker.style.top = (50-sy*38)+'%'; }
        }
        const readout = document.getElementById('spinReadout');
        if (readout) readout.textContent = Math.hypot(sx,sy) < .05 ? 'Center ball' :
            `${sy > .1 ? 'Topspin' : sy < -.1 ? 'Backspin' : ''} ${sx > .1 ? '· Right' : sx < -.1 ? '· Left' : ''}`.trim();
    }

    updateOrientation() {
        const overlay = document.getElementById('rotateOverlay');
        if (!overlay) return;
        const portrait = window.innerHeight > window.innerWidth;
        const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
        const touchDevice = (navigator.maxTouchPoints > 0) || ('ontouchstart' in window) || coarse;
        const small = window.innerWidth < 1024;
        overlay.classList.toggle('show', portrait && touchDevice && small);
    }

    // Shared ball colour palette (index 0 = 1-ball ... index 14 = 8-ball)
    ballColors() {
        return [
            // 1-7 solids
            '#FFC107', '#3B82F6', '#E31837', '#8B5CF6', '#F26522', '#22C55E', '#B45309',
            // 8-ball (black)
            '#111111',
            // 9-15 stripes
            '#FFC107', '#3B82F6', '#E31837', '#8B5CF6', '#F26522', '#22C55E', '#B45309'
        ];
    }

    getBallColor(number) {
        if (number <= 0) return '#ffffff';
        return this.ballColors()[number - 1] || '#ffffff';
    }

    // ========== Mouse Controls ==========

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.tableWidth / rect.width;
        const scaleY = this.tableHeight / rect.height;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }

    handleMouseMove(e) {
        const pos = this.getMousePos(e);

        // Ball in hand: ghost cue ball follows the cursor
        if (this.hasBallInHandControl()) {
            this.placementPos = pos;
            return;
        }

        if (!this.canAim() || this.cueBall.isPocketed || this.charging) return;

        const dx = pos.x - this.cueBall.x;
        const dy = pos.y - this.cueBall.y;

        if (Math.abs(dx) + Math.abs(dy) > 3) {
            this.aimAngle = Math.atan2(dy, dx);
        }
    }

    updatePowerBar(shown = this.aimPower) {
        const power = Math.max(0, Math.min(100, shown));   // hard clamp 0-100
        const fill = document.getElementById('powerFill');
        const pct = document.getElementById('powerPercentage');
        if (fill) fill.style.height = power + '%';    // vertical meter
        document.getElementById('powerBarContainer')?.style.setProperty('--shot-power', String(power/100));
        if (pct) pct.textContent = Math.round(power) + '%';
        document.getElementById('powerBarContainer')?.setAttribute('aria-valuenow', String(Math.round(power)));
    }

    shoot() {
        if (!this.canAim() || this.ballInHand) return;
        const power = (this.aimPower / 100) * this.maxPower;
        if (power < 1.5) { this.aimPower = 0; this.stopChargeSound(); return; }

        this._pendingShot = { angle: this.aimAngle, power: power, spinX: this.spinX, spinY: this.spinY };
        this.cueStriking = true;
        this.cueStrike = 0;
        this._shotFired = false;
        this.aimPower = 0;
        this.updatePowerBar();
    }

    fireShot() {
        if (!this._pendingShot) return;
        const s = this._pendingShot;
        this._pendingShot = null;
        this.cueStriking = false;
        this.cueStrike = 1;
        this.isShooting = true; this._aimHold = null;
        this.lastShooter = this.currentPlayer;
        this.playPoolSound('shot', Math.max(0.4, s.power / this.maxPower));

        // Begin shot-tracking for rule evaluation
        this.shotActive = true;
        this.shotPocketed = [];
        this.firstHitBall = null; this.firstHits = [];
        this.anyCushion = false;
        this.cushionHitBalls.clear();

        this.cueBall.vx = Math.cos(s.angle) * s.power;
        this.cueBall.vy = Math.sin(s.angle) * s.power;
        this.cueBall.sideSpin = (s.spinX || 0) * s.power * .18;
        this.cueBall.followSpin = (s.spinY || 0) * s.power * .28;
        this.cueBall.shotDirection = {x: Math.cos(s.angle), y: Math.sin(s.angle)};
        this.spinX = this.spinY = 0; this.updateSpinUI();
        document.getElementById('spinPanel')?.classList.add('hidden');
        document.getElementById('spinButton')?.setAttribute('aria-expanded','false');

        // Online: this is our own shot (isRemoteShot is only ever true while
        // rendering the opponent's), so tell PoolOnline to start streaming
        // ball positions until the table settles.
        if (this.online && !this.isRemoteShot && window.onlineMode_8ballpool) {
            // Mark this shot as ours so only we can resolve its outcome.
            this.myShotInFlight = true;
            window.onlineMode_8ballpool.startStreamingShot({ angle: s.angle, power: s.power });
        }
    }

    // ========== Input Guards ==========

    canAim() {
        if (this.gameOver) return false;
        if (this.cueBall.isPocketed) return false;
        if (this.isShooting) return false;
        if (this.cueStriking) return false;
        if (this.awaitingAITurn) return false;
        if (this.isRemoteShot) return false; // opponent's shot is animating

        for (let ball of this.balls) {
            if (ball.isMoving()) return false;
        }

        if (this.gameMode === 'ai' && this.currentPlayer === 2) return false;
        if (this.online && this.currentPlayer !== this.myPlayerNumber) return false;

        return true;
    }

    // ========== Physics ==========

    update(dt) {
        // Online + not my turn: don't run local physics at all. This must not
        // depend solely on isRemoteShot — that flag is only set once the
        // 'shot_started' broadcast arrives, and raw Realtime broadcasts can
        // be dropped/delayed. If that happens, this client would otherwise
        // run its own physics on top of positions being overwritten by
        // incoming 'sync' snapshots, independently (and prematurely) detect
        // the table "settling", and call handleTurnEnd() for a shot it never
        // took — corrupting turn state for both players. Gating directly on
        // currentPlayer (kept in sync via the reliable REST+Realtime path,
        // not the raw broadcast channel) closes that race regardless of
        // whether isRemoteShot ever got set.
        if (this.online && (this.isRemoteShot || this.currentPlayer !== this.myPlayerNumber)) {
            this.glideRemoteBalls(dt);
            return;
        }

        // Fixed 120 Hz simulation. Velocities use px per 60-Hz frame.
        // Three microsteps prevent tunnelling at maximum shot speed.
        const tick = 1000 / 120;
        // Fast balls play in gentle slow motion so the eye can follow them. Only the
        // clock changes: every ball still takes the same path and stops in the same place.
        this._physicsAccumulator += Math.min(100, Math.max(0, dt)) * this.eyeSpeed();
        while (this._physicsAccumulator + .00001 >= tick) {
            this._physicsAccumulator -= tick;
            const step = 1 / 6;
            for (let s = 0; s < 3; s++) {
                for (const ball of this.balls) {
                    if (ball.isPocketed || (this.ballInHand && ball === this.cueBall)) continue;
                    ball.x += ball.vx * step; ball.y += ball.vy * step;
                    const speed = Math.hypot(ball.vx, ball.vy);
                    const next = Math.max(0, speed * Math.pow(ball.friction, step) - .04 * step);
                    const scale = next <= ball.STOP_SPEED ? 0 : next / (speed || 1);
                    ball.vx *= scale; ball.vy *= scale;
                    ball.sideSpin = (ball.sideSpin || 0) * Math.pow(.982, step);
                    ball.followSpin = (ball.followSpin || 0) * Math.pow(.986, step);
                }
                this.checkCollisions(); this.checkCushions(); this.checkPockets();
            }
            this.checkSettleState();
        }
        this.manageAITurn();
    }

    eyeSpeed() {
        let v = 0;
        for (const b of this.balls) if (!b.isPocketed) v = Math.max(v, Math.hypot(b.vx, b.vy));
        const want = .9 / (1 + Math.max(0, v - 4) * .034);
        // Ease back up after a hit so the speed never seems to jump.
        this._eye = want < (this._eye || 1) ? want : Math.min(want, (this._eye || 1) + .006);
        return this._eye;
    }

    // ---- Online: watching the opponent aim ----
    // What this player is doing, for the other phone (about 15 times a second).
    liveView() {
        if (!this.gameStarted || this.gameOver || this.currentPlayer !== this.myPlayerNumber || !this.canAim()) return null;
        const r = (v, d) => Math.round(v * d) / d;
        const l = { a: r(this.aimAngle, 1e4), p: r(this.aimPower, 1), sx: r(this.spinX, 100), sy: r(this.spinY, 100) };
        if (this.ballInHand) l.b = [r(this.cueBall.x, 10), r(this.cueBall.y, 10)];
        return l;
    }

    setOpponentLive(l) {
        if (!this.online || this.gameOver || this.isRemoteShot || this.currentPlayer === this.myPlayerNumber) return;
        const num = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;
        const to = { a: num(l.a, -1e4, 1e4), p: num(l.p, 0, 100), sx: num(l.sx, -1, 1), sy: num(l.sy, -1, 1), b: null };
        if (Array.isArray(l.b) && this.ballInHand) {
            const pad = this.cushionMargin + this.ballRadius;
            to.b = { x: num(l.b[0], pad, this.tableWidth - pad), y: num(l.b[1], pad, this.tableHeight - pad) };
        }
        const first = !this.opp;
        if (first) this.opp = { a: to.a, p: to.p };
        this.opp.to = to;
        if (to.b && this.cueBall.isPocketed) { this.cueBall.isPocketed = false; this.cueBall.x = to.b.x; this.cueBall.y = to.b.y; }
        this.updateSpinUI(to.sx, to.sy);
    }

    clearOpponentLive() {
        if (!this.opp) return;
        this.opp = null; this.updatePowerBar(); this.updateSpinUI();
    }

    // The opponent let go of the cue: show it hit the ball.
    opponentStrikes(angle, power) {
        this.opp = null; this.updatePowerBar(); this.updateSpinUI();
        this.oppStrike = { a: Number.isFinite(angle) ? angle : null, t: performance.now() };
        if (this.oppStrike.a === null) this.oppStrike = null;
        this.playPoolSound('shot', Math.max(.4, Math.min(1, (power || 0) / this.maxPower)));
    }

    stepOpponent(dt) {
        const o = this.opp; if (!o) return;
        if (this.currentPlayer === this.myPlayerNumber || this.gameOver) { this.clearOpponentLive(); return; }
        const k = 1 - Math.exp(-dt / 40), turn = Math.atan2(Math.sin(o.to.a - o.a), Math.cos(o.to.a - o.a));
        o.a += turn * k; o.p += (o.to.p - o.p) * k;
        if (o.to.b) { this.cueBall.x += (o.to.b.x - this.cueBall.x) * k; this.cueBall.y += (o.to.b.y - this.cueBall.y) * k; }
        this.updatePowerBar(o.p);
    }

    drawOpponent() {
        if (this.oppStrike && performance.now() - this.oppStrike.t > 110) this.oppStrike = null;
        const o = this.opp, s = this.oppStrike, t = s ? (performance.now() - s.t) / 80 : 0;
        if (!s && (!o || this.isRemoteShot)) return;
        if (o && o.to.b) { this.drawBallInHandRing(); return; }
        const keep = [this.aimAngle, this.aimPower, this.cueStriking, this.cueStrike];
        if (s) { this.aimAngle = s.a; this.aimPower = 0; this.cueStriking = true; this.cueStrike = Math.min(1, t); }
        else { this.aimAngle = o.a; this.aimPower = o.p; this.cueStriking = false; this.drawAimLine(); }
        this.drawCueStick();
        [this.aimAngle, this.aimPower, this.cueStriking, this.cueStrike] = keep;
    }

    // The watching phone gets 20 positions a second; slide between them.
    glideRemoteBalls(dt) {
        const k = 1 - Math.pow(.72, Math.max(1, dt) / 16.7);
        for (const b of this.balls) if (b._to) { b.x += (b._to.x - b.x) * k; b.y += (b._to.y - b.y) * k; }
    }

    checkCollisions() {
        this._contactPass = (this._contactPass || 0) + 1;
        for (let i = 0; i < this.balls.length; i++) {
            for (let j = i + 1; j < this.balls.length; j++) {
                const b1 = this.balls[i];
                const b2 = this.balls[j];
                if (b1.isPocketed || b2.isPocketed) continue;
                // Ball in hand: ghost cue ball must not knock balls around
                if (this.ballInHand && (b1 === this.cueBall || b2 === this.cueBall)) continue;

                const dx = b2.x - b1.x;
                const dy = b2.y - b1.y;
                const distSq = dx * dx + dy * dy;
                const minDist = b1.radius + b2.radius;

                if (distSq < minDist * minDist && distSq > 0) {
                    this.resolveBallCollision(b1, b2, Math.sqrt(distSq));
                }
            }
        }
    }

    resolveBallCollision(b1, b2, distance) {
        const dx = b2.x - b1.x;
        const dy = b2.y - b1.y;
        const nx = dx / distance;
        const ny = dy / distance;

        const overlap = (b1.radius + b2.radius) - distance;
        b1.x -= nx * overlap * 0.5;
        b1.y -= ny * overlap * 0.5;
        b2.x += nx * overlap * 0.5;
        b2.y += ny * overlap * 0.5;

        // Track the first ball the cue ball contacts (for foul rules)
        if (this.shotActive && (b1 === this.cueBall || b2 === this.cueBall)) {
            const other = b1 === this.cueBall ? b2 : b1;
            if (!this.firstHitBall) { this.firstHitBall = other; this.firstHits = [other]; this._firstPass = this._contactPass; }
            else if (this._contactPass - this._firstPass <= 1 && !this.firstHits.includes(other)) this.firstHits.push(other);
        }

        const rvx = b2.vx - b1.vx;
        const rvy = b2.vy - b1.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal > 0) return;

        const restitution = 0.96;
        const impulse = (-(1 + restitution) * velAlongNormal) / (1 / b1.mass + 1 / b2.mass);

        b1.vx -= impulse * nx / b1.mass;
        b1.vy -= impulse * ny / b1.mass;
        b2.vx += impulse * nx / b2.mass;
        b2.vy += impulse * ny / b2.mass;

        const cue = b1 === this.cueBall ? b1 : b2 === this.cueBall ? b2 : null;
        if (cue && cue.followSpin && cue.shotDirection) {
            const transfer = Math.min(1, Math.abs(velAlongNormal) / 5);
            cue.vx += cue.shotDirection.x * cue.followSpin * transfer;
            cue.vy += cue.shotDirection.y * cue.followSpin * transfer;
            cue.followSpin = 0;
        }
        const hitPower = Math.abs(velAlongNormal);
        const now = performance.now();
        if (hitPower > 1.2 && now - this.lastCollisionSoundAt > 35) {
            this.lastCollisionSoundAt = now;
            this.playPoolSound('ballHit', hitPower / 12, (b1.x + b2.x) / 2);
            if (hitPower > 3) this.hitFx((b1.x + b2.x) / 2, (b1.y + b2.y) / 2, hitPower);
        }
    }

    // Cushion segments end at real openings; their rounded ends act as jaws.
    cushionSegments() {
        if (this._rails) return this._rails;
        const m = this.cushionMargin, w = this.tableWidth, h = this.tableHeight;
        const corner = 29, middle = 27;
        return this._rails = [
            [m+corner,m,w/2-middle,m], [w/2+middle,m,w-m-corner,m],
            [m+corner,h-m,w/2-middle,h-m], [w/2+middle,h-m,w-m-corner,h-m],
            [m,m+corner,m,h-m-corner], [w-m,m+corner,w-m,h-m-corner]
        ];
    }

    checkCushions() {
        for (const ball of this.balls) {
            if (ball.isPocketed || (this.ballInHand && ball === this.cueBall)) continue;
            for (const [x1,y1,x2,y2] of this.cushionSegments()) {
                const dx = x2-x1, dy = y2-y1;
                const t = Math.max(0, Math.min(1, ((ball.x-x1)*dx+(ball.y-y1)*dy)/(dx*dx+dy*dy)));
                const px = x1+dx*t, py = y1+dy*t;
                const distance = Math.hypot(ball.x-px,ball.y-py);
                if (distance >= ball.radius || distance < .0001) continue;
                const nx = (ball.x-px)/distance, ny = (ball.y-py)/distance;
                ball.x += nx*(ball.radius-distance); ball.y += ny*(ball.radius-distance);
                const normal = ball.vx*nx+ball.vy*ny;
                if (normal >= 0) continue;
                ball.vx -= (1+this.cushionBounce)*normal*nx;
                ball.vy -= (1+this.cushionBounce)*normal*ny;
                const english = Math.max(-Math.abs(normal)*.3, Math.min(Math.abs(normal)*.3, ball.sideSpin || 0));
                ball.vx += -ny*english; ball.vy += nx*english; ball.sideSpin *= .55;
                this.anyCushion = true; this.cushionHitBalls.add(ball.number);
                const now = performance.now();
                if (-normal > .7 && now-this.lastCushionSoundAt > 35) {
                    this.lastCushionSoundAt = now; this.playPoolSound('cushion', -normal/12, ball.x);
                    if (-normal > 4) this.hitFx(px, py, -normal * .6, '#7fd4ff');
                }
            }
        }
    }

    checkPockets() {
        for (const ball of this.balls) {
            if (ball.isPocketed || (this.ballInHand && ball === this.cueBall)) continue;
            for (const pocket of this.pockets) {
                if (Math.hypot(pocket.x-ball.x,pocket.y-ball.y) < this.pocketRadius) {
                    this.pocketBall(ball); break;
                }
            }
            if (!ball.isPocketed && (ball.x < 0 || ball.y < 0 || ball.x > this.tableWidth || ball.y > this.tableHeight)) this.pocketBall(ball);
        }
    }

    pocketBall(ball) {
        if (ball.isPocketed) return;
        const pocket = this.pockets.reduce((a,b) => Math.hypot(a.x-ball.x,a.y-ball.y) < Math.hypot(b.x-ball.x,b.y-ball.y) ? a : b);
        this.pocketAnimations.push({ball, x:ball.x, y:ball.y, pocket, started:performance.now()});
        ball.isPocketed = true;
        ball.vx = 0;
        ball.vy = 0;

        if (this.shotActive) this.shotPocketed.push(ball);

        if (ball === this.cueBall) {
            this.playPoolSound('scratch', 1, ball.x);
            this.showMessage('Scratch! Cue ball pocketed');
        } else {
            this.playPoolSound('pocket', 1, ball.x);
        }
    }

    anyBallMoving() {
        return this.balls.some(b => b.isMoving());
    }

    // ========== Turn Management ==========

    checkSettleState() {
        if (this.gameOver) return;
        if (!this.gameStarted) return;

        const moving = this.anyBallMoving();
        const settling = this.tableSettling;

        if (!moving && settling) {
            // Just settled
            this.tableSettling = false;
            this.isShooting = false;

            // Online: ONLY the client that actually fired this shot may
            // resolve it. Without this guard the watching client could
            // resolve a shot it never took: the 'shot_result' arrives over
            // REST->DB->Realtime (~850ms) while ball-position 'sync' packets
            // arrive over the raw broadcast channel (~50ms), and those two
            // transports have no ordering guarantee between them. Roughly a
            // dozen syncs carrying still-MOVING velocities therefore land
            // AFTER the shot_result has already zeroed the table and handed
            // the turn over — so the watcher would see balls moving on its
            // own turn, run physics, watch them "settle", and then run full
            // foul detection with an empty shotPocketed/firstHitBall/
            // anyCushion record. That fabricated verdict (usually a bogus
            // foul or turn-pass) got POSTed back as an authoritative
            // shot_result, corrupting turn state for BOTH players
            // immediately after the first shot.
            if (this.online && !this.myShotInFlight) {
                return;
            }

            this.turnResolved = false;
            this.handleTurnEnd();
        } else if (moving && !settling) {
            this.tableSettling = true;
        }
    }

    handleTurnEnd() {
        if (this.gameOver || this.turnResolved) return;

        // Online: only the shooter's own client is authoritative for this
        // shot's outcome. The opponent's client never ran real physics for
        // it (see update()'s early-return), so its shotPocketed/firstHitBall/
        // anyCushion tracking is empty — running foul detection there would
        // always see "nothing happened". It instead waits for
        // PoolOnline.applyRemoteTurnResult() to apply the shooter's verdict.
        // Note: this is now redundant with update()'s own currentPlayer gate
        // (kept as defense-in-depth) — it deliberately checks currentPlayer
        // directly rather than the old `lastShooter || currentPlayer`
        // fallback, since lastShooter is a sticky value set only by the
        // 'shot_started' broadcast and goes stale if that message is dropped.
        if (this.online && this.currentPlayer !== this.myPlayerNumber) return;

        // This shot is now resolved; a late-arriving sync must never cause a
        // second (phantom) resolution.
        this.myShotInFlight = false;

        this.turnResolved = true;
        this.shotActive = false;
        const wasBreakShot = this.breakShot;
        this.breakShot = false;

        const shooter = this.online ? this.myPlayerNumber : (this.lastShooter || this.currentPlayer);
        this.currentPlayer = shooter;
        const opp = this.opponentOf(shooter);
        const cuePocketed = this.cueBall.isPocketed;
        const pocketed = this.shotPocketed.filter(b => b.number !== 0 && b.number !== 8);
        const typeBeforeShot = shooter === 1 ? this.player1Type : this.player2Type;
        // Balls potted by THIS shot were still on the table when it was played. Without
        // this, potting your last ball was called a foul for not hitting the 8 first.
        const clearedBeforeShot = !!typeBeforeShot && this.getPlayerBallsRemaining(shooter) === 0
            && !pocketed.some(b => this.isMatching(b, typeBeforeShot));
        const firsts = this.firstHits && this.firstHits.length ? this.firstHits : (this.firstHitBall ? [this.firstHitBall] : []);
        const eightDown = this.shotPocketed.some(b => b.number === 8);

        // Validate every shot before assigning groups or deciding the 8-ball.
        let foul = false;
        let foulMsg = '';
        if (cuePocketed) { foul = true; foulMsg = 'cue ball potted'; }
        else if (!this.firstHitBall) { foul = true; foulMsg = 'no ball was hit'; }
        else if (wasBreakShot && pocketed.length === 0 && !eightDown && [...this.cushionHitBalls].filter(n => n !== 0).length < 4) {
            foul = true; foulMsg = 'weak break, four balls must reach a rail';
        }
        else if (wasBreakShot) { /* any ball may be hit first on the break */ }
        else if (typeBeforeShot && !clearedBeforeShot && !firsts.some(b => this.isMatching(b, typeBeforeShot))) { foul = true; foulMsg = firsts[0].number === 8 ? 'the 8-ball was hit first' : typeBeforeShot === 'solids' ? 'a stripe was hit first' : 'a solid was hit first'; }
        else if (typeBeforeShot && clearedBeforeShot && !firsts.some(b => b.number === 8)) { foul = true; foulMsg = 'the 8-ball must be hit first now'; }
        else if (!typeBeforeShot && firsts.every(b => b.number === 8)) { foul = true; foulMsg = 'the 8-ball was hit first'; }
        else if (this.shotPocketed.length === 0 && !this.anyCushion) { foul = true; foulMsg = 'no ball reached a rail'; }

        // ---- 8-ball pocketed this shot -> win/loss ----
        const eight = this.shotPocketed.find(b => b.number === 8);
        if (eight && wasBreakShot && !this.gameOver) {
            this.spotBall(eight); // on the break the 8 goes back on its spot, nobody loses
            if (!foul) this.showMessage('8-ball on the break — it goes back on its spot.', 3000);
        } else if (eight) {
            const cleared = clearedBeforeShot;
            let winner;
            if (cleared && !foul) {
                this.showMessage('8-ball sunk! You win! 🎉');
                winner = shooter;
            } else {
                this.showMessage(cleared ? 'Scratch on the 8-ball — you lose!' : '8-ball pocketed too early — you lose!');
                winner = opp;
            }
            if (this.online && window.onlineMode_8ballpool) {
                window.onlineMode_8ballpool.reportShotResult({ winner });
            }
            this.endGame(winner);
            this.updatePlayerBalls();
            this.renderPocketedBalls();
            return;
        }

        // ---- group assignment on the first legal pocket ----
        const assigningFirstType = !wasBreakShot && !foul && this.firstBallType === null && pocketed.length > 0;
        if (assigningFirstType) {
            this.assignBallType(pocketed[0]);
        }

        const type = shooter === 1 ? this.player1Type : this.player2Type;

        // Did this shot earn another turn?
        //  - assigningFirstType: the shooter just claimed a group by potting it.
        //  - pottedOnBreak: potting on the break keeps the table AND leaves it
        //    open (no group assigned yet). Without this the breaker lost their
        //    turn for a legal pot, because the group is still null on the break
        //    so isMatching() below returns false for every potted ball.
        //  - otherwise: potted at least one ball of their own group.
        const pottedOnBreak = wasBreakShot && (pocketed.length > 0 || eightDown);
        let pocketedOwn = assigningFirstType || pottedOnBreak;

        for (const b of pocketed) if (this.isMatching(b, type)) pocketedOwn = true;

        if (foul) {
            this.playPoolSound('foul');
            this.showFoul(foulMsg, opp);
        } else if (pocketed.length && !pocketedOwn) {
            // Say why the turn passes: this used to look like a bug.
            const mine = this.playerLabel(shooter) === 'You', solids = type === 'solids';
            this.showMessage(mine ? (solids ? 'That was a stripe. You play solids, so the turn passes.' : 'That was a solid. You play stripes, so the turn passes.')
                : (solids ? 'Stripe potted by the solids player. Turn passes.' : 'Solid potted by the stripes player. Turn passes.'), 3600);
        }

        // ---- ball in hand for the opponent on ANY foul (not just a scratch) ----
        if (foul || cuePocketed) {
            this.setBallInHandFor(opp);
        } else {
            this.cueBall.isPocketed = false;
        }

        // ---- continuation: keep the turn if a legal shot pocketed own ball.
        // After the first scoring shot, `pocketedOwn` is forced true for that shooter,
        // so AI and player both correctly retain the table.
        const keepTurn = !foul && pocketedOwn;
        if (!keepTurn) {
            this.currentPlayer = opp;
            this.updatePlayerCards();
        }

        this.currentPlayer = keepTurn ? shooter : opp;
        this.updatePlayerCards();
        if (!foul && !keepTurn) this.playPoolSound('turn');
        this.startTurnTimer();
        this.updatePlayerBalls();
        this.renderPocketedBalls();

        if (this.online) {
            if (window.onlineMode_8ballpool) {
                console.log('[Pool] reporting shot result — nextTurn:', this.currentPlayer, 'keepTurn:', keepTurn);
                window.onlineMode_8ballpool.reportShotResult({
                    nextTurn: this.currentPlayer,
                    keepTurn, // tells the server not to flip current_turn_user_id
                    ballInHand: this.ballInHand, foul: foul ? 'rule' : null, foulMsg,
                    assignedType: assigningFirstType ? { player: shooter, type: this.firstBallType } : null,
                    finalBalls: this.balls.map(b => ({ number: b.number, x: b.x, y: b.y, isPocketed: b.isPocketed }))
                });
            } else {
                console.error('[Pool] online but window.onlineMode_8ballpool is missing — shot result was never reported to the opponent!');
            }
        }
    }

    opponentOf(player) {
        return player === 1 ? 2 : 1;
    }

    playerLabel(player) {
        if (this.online) return player === this.myPlayerNumber ? 'You' : 'Opponent';
        if (this.gameMode === 'ai') return player === 1 ? 'You' : 'AI';
        return player === 1 ? 'Player 1' : 'Player 2';
    }

    isMatching(ball, group) {
        if (!group) return false;
        if (ball.number === 0 || ball.number === 8) return false;
        if (group === 'solids') return !ball.isStripe;
        if (group === 'stripes') return ball.isStripe;
        return false;
    }

    // Ball-in-hand: place the cue ball after a foul/scratch
    setBallInHandFor(player) {
        this.cancelPowerStroke();
        this.ballInHand = true;
        this.ballInHandPlayer = player;
        this.cueBall.isPocketed = false;
        this.cueBall.vx = 0;
        this.cueBall.vy = 0;
        this.cueBall.sideSpin = this.cueBall.followSpin = 0;
        this.placementPos = null;
        this.isShooting = false;

        if (this.gameMode === 'ai' && player === 2) {
            this.placeCueBallAt(this.randomFreeSpot());
        } else if (!this.online || player === this.myPlayerNumber) {
            // After a foul message, so the reason is read first.
            const tip = 'Ball in hand — drag the cue ball, release to place';
            if (this._msgKeep > performance.now()) { clearTimeout(this._tipTimer); this._tipTimer = setTimeout(() => { if (this.ballInHand && !this.gameOver) this.showMessage(tip, 2600); }, this._msgKeep - performance.now()); }
            else this.showMessage(tip);
        }
    }

    hasBallInHandControl() {
        return this.ballInHand && (!this.online || this.ballInHandPlayer === this.myPlayerNumber);
    }

    randomFreeSpot() {
        // Prefer the kitchen/baulk side so AI never places the cue ball near pockets.
        const pad = this.cushionMargin + this.ballRadius;
        const kitchenMinX = pad;
        const kitchenMaxX = this.tableWidth * 0.38;
        const kitchenMinY = pad + this.ballRadius;
        const kitchenMaxY = this.tableHeight - pad - this.ballRadius;
        const pocketSafe = this.pocketRadius + this.ballRadius + 40;

        for (let tries = 0; tries < 120; tries++) {
            const x = kitchenMinX + Math.random() * Math.max(10, (kitchenMaxX - kitchenMinX));
            const y = kitchenMinY + Math.random() * Math.max(10, (kitchenMaxY - kitchenMinY));
            if (this.pockets.some(p => Math.hypot(p.x - x, p.y - y) < pocketSafe)) continue;
            let free = true;
            for (const b of this.balls) {
                if (b === this.cueBall || b.isPocketed) continue;
                if (Math.hypot(b.x - x, b.y - y) < this.ballRadius * 2 + 8) { free = false; break; }
            }
            if (free) return { x, y };
        }

        return { x: this.tableWidth * 0.22, y: this.tableHeight / 2 };
    }

    // Puts a ball back on the foot spot, or as near behind it as there is room.
    spotBall(ball) {
        const y = this.tableHeight / 2, edge = this.tableWidth - this.cushionMargin - this.ballRadius;
        const free = x => !this.balls.some(b => b !== ball && !b.isPocketed && Math.hypot(b.x - x, b.y - y) < this.ballRadius * 2 + 1);
        let x = this.tableWidth * 0.66;
        while (x < edge && !free(x)) x += 3;
        if (!free(x)) { x = this.tableWidth * 0.66; while (x > this.tableWidth * .3 && !free(x)) x -= 3; }
        ball.x = x; ball.y = y; ball.vx = ball.vy = ball.sideSpin = ball.followSpin = 0; ball.isPocketed = false;
        this.pocketAnimations = this.pocketAnimations.filter(a => a.ball !== ball);
    }

    placeCueBallAt(pos) {
        if (!pos || !this.hasBallInHandControl()) return;
        const pad = this.cushionMargin + this.ballRadius;
        const x = Math.max(pad, Math.min(this.tableWidth - pad, pos.x));
        const y = Math.max(pad, Math.min(this.tableHeight - pad, pos.y));
        for (const b of this.balls) {
            if (b === this.cueBall || b.isPocketed) continue;
            if (Math.hypot(b.x - x, b.y - y) < this.ballRadius * 2) return;
        }
        this.cueBall.x = x;
        this.cueBall.y = y;
        this.cueBall.isPocketed = false;
        this.ballInHand = false;
        this.ballInHandPlayer = null;
        this.isShooting = false;
        this.playPoolSound('place');
        if (this.online && window.onlineMode_8ballpool) {
            window.onlineMode_8ballpool.reportCueBallPlacement({ x, y });
        }
    }

    endTurn() {
        this.currentPlayer = this.opponentOf(this.currentPlayer);
        this.updatePlayerCards();
    }

    manageAITurn() {
        if (!this.gameStarted) return;
        if (this.gameOver) return;
        if (this.gameMode !== 'ai') return;
        if (this.currentPlayer !== 2) return;
        if (this.awaitingAITurn) return;
        if (this.aiShotScheduled) return;
        if (this.isShooting) return;
        if (this.anyBallMoving()) return;
        if (this.cueBall.isPocketed) return;

        // Small delay so it feels natural
        this.awaitingAITurn = true;
        setTimeout(() => {
            this.awaitingAITurn = false;
            if (!this.gameStarted || this.gameMode !== 'ai' || this.currentPlayer !== 2) return;
            this.aiShoot();
        }, 700);
    }

    placeCueBall() {
        this.cueBall.isPocketed = false;
        this.cueBall.x = this.tableWidth * 0.22;
        this.cueBall.y = this.tableHeight / 2;
        this.cueBall.vx = 0;
        this.cueBall.vy = 0;
        this.isShooting = false;
        this.ballInHand = false;
        this.ballInHandPlayer = null;
        this.endTurn();
    }

    // ========== Rules ==========

    // Single source of truth for group assignment. Potting one group
    // implicitly assigns the OTHER group to the opponent — both players get a
    // type from one event, always. The local rules path (assignBallType) and
    // the online remote-apply path (PoolOnline.applyRemoteTurnResult) both go
    // through here so the two clients can never disagree about who owns which
    // group. They used to duplicate this logic, and the remote copy set only
    // the shooter's type — leaving the other player permanently on
    // "Yet to decide" on the watching client. That was not just cosmetic:
    // getPlayerBallsRemaining() returns 7 for a null type, which corrupted
    // 8-ball win/loss detection and the foul checks that client then applied
    // to its OWN next shot and reported back as authoritative.
    setGroups(player, type) {
        if (type !== 'solids' && type !== 'stripes') return;
        const other = type === 'solids' ? 'stripes' : 'solids';

        this.firstBallType = type;
        if (player === 1) {
            this.player1Type = type;
            this.player2Type = other;
        } else {
            this.player2Type = type;
            this.player1Type = other;
        }

        this.refreshGroupLabels();
    }

    groupLabel(type) {
        if (!type) return 'Open table';
        return type === 'solids' ? 'Solids' : 'Stripes';
    }

    refreshGroupLabels() {
        const p1 = document.getElementById('player1Type');
        const p2 = document.getElementById('player2Type');
        if (p1) p1.textContent = this.groupLabel(this.player1Type);
        if (p2) p2.textContent = this.groupLabel(this.player2Type);
    }

    assignBallType(ball) {
        if (this.firstBallType !== null || ball.number === 8) return;

        this.setGroups(this.currentPlayer, ball.isStripe ? 'stripes' : 'solids');

        this.playPoolSound('assign');
        this.showMessage(`Groups decided — ${this.playerLabel(1)}: ${this.groupLabel(this.player1Type)}, ${this.playerLabel(2)}: ${this.groupLabel(this.player2Type)}`);
        this.updatePlayerBalls();
        this.renderPocketedBalls();
    }

    getPlayerBallsRemaining(player) {
        const type = player === 1 ? this.player1Type : this.player2Type;
        if (!type) return 7;

        let count = 0;
        for (let ball of this.balls) {
            if (ball.number === 0 || ball.number === 8) continue;
            const ballType = ball.isStripe ? 'stripes' : 'solids';
            if (ballType === type && !ball.isPocketed) count++;
        }
        return count;
    }

    // The seven balls of each player's group; a potted one leaves an empty place.
    updatePlayerBalls() {
        for (const player of [1, 2]) {
            const wrap = document.getElementById(`player${player}Balls`);
            if (!wrap) continue;
            const type = player === 1 ? this.player1Type : this.player2Type;
            const down = n => { const b = this.balls.find(b => b.number === n); return !b || b.isPocketed; };
            let nums = type === 'solids' ? [1,2,3,4,5,6,7] : type === 'stripes' ? [9,10,11,12,13,14,15] : [0,0,0,0,0,0,0];
            if (type && nums.every(down)) nums = [8];   // only the black is left
            wrap.replaceChildren(...nums.map(n => this.makeBall(n, !n || (n !== 8 && down(n)))));
            wrap.classList.toggle('last', nums.length === 1);
        }
    }

    // Potted balls roll into the glass tube in the order they went down.
    renderPocketedBalls() {
        const tube = document.getElementById('ballTube');
        if (!tube) return;
        const down = this.balls.filter(b => b.number > 0 && b.isPocketed).map(b => b.number);
        const shown = [...tube.children].map(el => +el.dataset.n), fresh = down.filter(n => !shown.includes(n));
        for (const el of [...tube.children]) if (!down.includes(+el.dataset.n)) el.remove();
        fresh.forEach((n, i) => {
            const el = this.makeBall(n); tube.appendChild(el);
            const upright = tube.clientHeight > tube.clientWidth;
            const run = upright ? el.offsetTop : tube.clientWidth - el.offsetLeft - el.offsetWidth;
            el.style.setProperty(upright ? '--ry' : '--rx', (upright ? -run : run) + 'px');
            el.style.setProperty('--turn', (upright ? -1 : 1) * run / (Math.PI * (el.offsetWidth || 20)) + 'turn');
            el.style.animationDuration = Math.max(.35, run / 620) + 's'; el.style.animationDelay = i * .14 + 's';
            el.classList.add('rolling');
        });
        tube.parentElement.classList.toggle('has', down.length > 0);
    }

    makeBall(number, empty) {
        const d = document.createElement('div');
        d.className = 'pb' + (empty ? ' off' : number > 8 ? ' stripe' : '');
        d.dataset.n = number;
        if (!empty) { d.style.setProperty('--c', this.getBallColor(number)); d.innerHTML = `<span><b>${number}</b></span>`; }
        return d;
    }

    updatePot() {
        const el = document.getElementById('poolPot'); if (!el) return;
        const wager = window.gameCommon && window.gameCommon.getWager ? window.gameCommon.getWager() : 0;
        el.classList.toggle('free', !wager);
        el.querySelector('b').textContent = wager ? (wager * 2).toLocaleString('en-US') : 'VS';
    }

    handleEightBall() {
        const currentType = this.currentPlayer === 1 ? this.player1Type : this.player2Type;
        const remaining = this.getPlayerBallsRemaining(this.currentPlayer);
        const winner = remaining === 0 ? this.currentPlayer : (this.currentPlayer === 1 ? 2 : 1);
        this.endGame(winner);
    }

    updatePlayerCards() {
        const p1Card = document.getElementById('player1Card');
        const p2Card = document.getElementById('player2Card');
        p1Card.classList.toggle('active', this.currentPlayer === 1);
        p2Card.classList.toggle('active', this.currentPlayer === 2);
        this.updatePot();

        // The turn-indicator text is only ever visible on the active card
        // (CSS hides it at opacity:0 on the inactive one), but it was hardcoded
        // "Your Turn" / "Waiting..." in the HTML regardless of who's actually
        // active — meaning player 2's card showed "Waiting..." at the exact
        // moment it became their turn. Set the right label per game mode.
        const p1Indicator = p1Card.querySelector('.turn-indicator');
        const p2Indicator = p2Card.querySelector('.turn-indicator');
        if (this.online) {
            if (p1Indicator) p1Indicator.textContent = this.myPlayerNumber === 1 ? 'Your Turn' : "Opponent's Turn";
            if (p2Indicator) p2Indicator.textContent = this.myPlayerNumber === 2 ? 'Your Turn' : "Opponent's Turn";
        } else if (this.gameMode === 'ai') {
            if (p1Indicator) p1Indicator.textContent = 'Your Turn';
            if (p2Indicator) p2Indicator.textContent = "AI's Turn";
        } else {
            if (p1Indicator) p1Indicator.textContent = 'Your Turn';
            if (p2Indicator) p2Indicator.textContent = 'Your Turn';
        }
    }

    startTurnTimer() {
        this.turnTimeLeft = this.turnTimeLimit;
        this.turnTimerRunning = true;
        this.lastTurnTick = performance.now();
        this.updateTurnTimerUI();
    }

    stopTurnTimer() {
        this.turnTimerRunning = false;
        this.updateTurnTimerUI();
    }

    updateTurnTimerUI() {
        const p1 = document.getElementById('player1Timer');
        const p2 = document.getElementById('player2Timer');
        if (!p1 || !p2) return;

        if (window.AxTurnRing) {
            const card = document.getElementById(this.currentPlayer === 1 ? 'player1Card' : 'player2Card');
            const av = card && card.querySelector('.player-avatar');
            const showRing = this.turnTimerRunning && this.gameStarted && !this.gameOver && !this.isShooting && !(this.gameMode === 'ai' && this.currentPlayer === 2 && !this.online);
            if (av && showRing) window.AxTurnRing.set(av, Date.now() + this.turnTimeLeft * 1000, this.turnTimeLimit * 1000);
            else window.AxTurnRing.clearAll();
        }
        p1.textContent = this.currentPlayer === 1 ? `${Math.ceil(this.turnTimeLeft)}s` : '30s';
        p2.textContent = this.currentPlayer === 2 ? `${Math.ceil(this.turnTimeLeft)}s` : '30s';
        p1.classList.toggle('low', this.currentPlayer === 1 && this.turnTimeLeft <= 8);
        p2.classList.toggle('low', this.currentPlayer === 2 && this.turnTimeLeft <= 8);
    }

    // ========== AI ==========

    aiShoot() {
        if (this.gameOver) return;
        if (this.cueBall.isPocketed) return;

        const targets = this.getAITargetBalls();
        if (targets.length === 0) return;

        // Pick the best clear shot to a pocket
        const shot = this.findBestShot(targets);
        const target = shot.target;
        const pocket = shot.pocket;

        // Aim: cue ball should hit the GHOST-BALL CENTRE (2 radii from the target,
        // on the side opposite the pocket) so the target travels straight toward it.
        const tdx = (pocket.x - target.x) / (Math.hypot(pocket.x - target.x, pocket.y - target.y) || 1);
        const tdy = (pocket.y - target.y) / (Math.hypot(pocket.x - target.x, pocket.y - target.y) || 1);
        const contactR = target.radius + this.cueBall.radius;
        const ghostX = target.x - tdx * contactR;
        const ghostY = target.y - tdy * contactR;

        let aimAngle = Math.atan2(ghostY - this.cueBall.y, ghostX - this.cueBall.x);

        const targetPotChance = { easy: 0.30, medium: 0.70, hard: 0.90 }[this.aiDifficulty] || 0.70;
        const aiWillPot = Math.random() < targetPotChance;

        const accuracyErr = {
            easy: 0.34, medium: 0.09, hard: 0.01
        }[this.aiDifficulty] || 0.09;
        aimAngle += (Math.random() - 0.5) * 2 * accuracyErr;

        // Power scaled by shot length, with difficulty-aware consistency.
        const shootDist = Math.hypot(ghostX - this.cueBall.x, ghostY - this.cueBall.y);
        const targetDist = Math.hypot(pocket.x - target.x, pocket.y - target.y);
        const powerPct = Math.min(0.95, Math.max(0.25, 0.18 + (shootDist + targetDist) / 2200));
        let finalPower = Math.min(this.MAX_SPEED, powerPct * this.maxPower * this.aiPowerScale);
        const displayPower = Math.max(28, Math.min(100, Math.round((finalPower / this.maxPower) * 100)));

        // Show AI aiming briefly (draw cue) then shoot
        if (!aiWillPot) {
            aimAngle += (Math.random() - 0.5) * 0.45;
            finalPower *= 0.9 + Math.random() * 0.18;
        } else if (this.aiDifficulty === 'hard') {
            finalPower *= 0.98;
        }

        this.aimAngle = aimAngle;
        this.aimPower = 0;
        this.aiAiming = {
            angle: aimAngle,
            until: performance.now() + 1400,
            power: displayPower,
            startedAt: performance.now()
        };
        this.aiShotScheduled = true;

        setTimeout(() => {
            if (this.gameOver || !this.gameStarted || this.gameMode !== 'ai' || this.currentPlayer !== 2) return;
            this.aiShotScheduled = false;
            this.isShooting = true;
            this.stopTurnTimer();
            this.lastShooter = this.currentPlayer;
            this.shotActive = true;
            this.shotPocketed = [];
            this.firstHitBall = null; this.firstHits = [];
            this.anyCushion = false;
            this.cushionHitBalls.clear();
            this.cueBall.vx = Math.cos(aimAngle) * finalPower;
            this.cueBall.vy = Math.sin(aimAngle) * finalPower;
            this.cueBall.sideSpin = this.cueBall.followSpin = 0;
            this.playPoolSound('shot', finalPower / this.maxPower, this.cueBall.x);
            this.aimPower = 0;
            this.updatePowerBar();
        }, 1400);
    }

    // Evaluate every (target, pocket) pair and return the best clear shot.
    findBestShot(targets) {
        let best = null;
        let bestScore = -Infinity;

        for (const target of targets) {
            for (const pocket of this.pockets) {
                const score = this.evaluateShot(target, pocket);
                if (score > bestScore) {
                    bestScore = score;
                    best = { target, pocket };
                }
            }
        }

        // Fallback: no perfectly clear shot — difficulty affects how stubbornly
        // the AI insists on a good line versus settling for a rough attempt.
        if (!best && this.aiDifficulty === 'hard') {
            best = this.findStrategicShot(targets);
        }

        // Fallback: no perfectly clear shot — pick the LEAST-BAD shot (best
        // alignment + shortest distance, penalised for blockers) so the AI at
        // least plays its best available option instead of a blind shot.
        if (!best) {
            let best2 = null;
            let bestScore2 = -Infinity;
            for (const target of targets) {
                for (const pocket of this.pockets) {
                    const score = this.evaluateShotRelaxed(target, pocket);
                    if (score > bestScore2) {
                        bestScore2 = score;
                        best2 = { target, pocket };
                    }
                }
            }
            if (best2) return best2;

            // Absolute fallback: nearest target toward its nearest pocket
            let nearest = targets[0];
            let nd = Infinity;
            for (const t of targets) {
                const d = Math.hypot(t.x - this.cueBall.x, t.y - this.cueBall.y);
                if (d < nd) { nd = d; nearest = t; }
            }
            let np = this.pockets[0];
            let pd = Infinity;
            for (const p of this.pockets) {
                const d = Math.hypot(p.x - nearest.x, p.y - nearest.y);
                if (d < pd) { pd = d; np = p; }
            }
            return { target: nearest, pocket: np };
        }

        return best;
    }

    findStrategicShot(targets) {
        let best = null;
        let bestScore = -Infinity;
        for (const target of targets) {
            for (const pocket of this.pockets) {
                const score = this.evaluateShotRelaxed(target, pocket) + 12;
                if (score > bestScore) {
                    bestScore = score;
                    best = { target, pocket };
                }
            }
        }
        return best;
    }

    // Score how good it is to pot `target` into `pocket`.
    // Rewards shots that are CLEAR, CLOSE, and ALIGNED (near head-on), because
    // steep cut shots graze the ball and rarely pot. Returns -Infinity if blocked.
    evaluateShot(target, pocket) {
        const tdx = pocket.x - target.x;
        const tdy = pocket.y - target.y;
        const tl = Math.hypot(tdx, tdy) || 1;
        const nx = tdx / tl;
        const ny = tdy / tl;

        // Ghost-ball centre: where the cue ball must be at impact
        const contactR = target.radius + this.cueBall.radius;
        const ghostX = target.x - nx * contactR;
        const ghostY = target.y - ny * contactR;

        // Target-to-pocket line must be truly clear (2 radii of room, or the
        // target clips a ball and deflects off the pocket mouth)
        if (this.segmentBlocked(target.x, target.y, pocket.x, pocket.y, [target], 2.1)) return -Infinity;
        // Cue-to-ghost line must be truly clear
        if (this.segmentBlocked(this.cueBall.x, this.cueBall.y, ghostX, ghostY, [this.cueBall, target], 2.1)) return -Infinity;

        // Alignment: how closely the cue-ball path matches the contact direction.
        // 1 = dead-on hit (full energy transfer), 0 = full cut (grazing, weak).
        let cueDx = ghostX - this.cueBall.x;
        let cueDy = ghostY - this.cueBall.y;
        const cueLen = Math.hypot(cueDx, cueDy) || 1;
        cueDx /= cueLen;
        cueDy /= cueLen;
        const align = Math.abs(cueDx * nx + cueDy * ny);

        // Reject shots that are too much of a cut (they almost never pot)
        if (align < 0.45) return -Infinity;

        const targetDist = Math.hypot(pocket.x - target.x, pocket.y - target.y);
        const shootDist = Math.hypot(ghostX - this.cueBall.x, ghostY - this.cueBall.y);

        // Prefer highly-aligned, close shots
        return align * 300 - targetDist - 0.5 * shootDist;
    }

    // Looser scoring used only when no clean shot exists — penalises blockers
    // instead of rejecting them, so the AI plays its least-bad option.
    evaluateShotRelaxed(target, pocket) {
        const tdx = pocket.x - target.x;
        const tdy = pocket.y - target.y;
        const tl = Math.hypot(tdx, tdy) || 1;
        const nx = tdx / tl;
        const ny = tdy / tl;
        const contactR = target.radius + this.cueBall.radius;
        const ghostX = target.x - nx * contactR;
        const ghostY = target.y - ny * contactR;

        let cueDx = ghostX - this.cueBall.x;
        let cueDy = ghostY - this.cueBall.y;
        const cueLen = Math.hypot(cueDx, cueDy) || 1;
        cueDx /= cueLen;
        cueDy /= cueLen;
        const align = Math.abs(cueDx * nx + cueDy * ny);

        let score = align * 200 - Math.hypot(pocket.x - target.x, pocket.y - target.y);
        if (this.segmentBlocked(target.x, target.y, pocket.x, pocket.y, [target], 1.0)) score -= 300;
        if (this.segmentBlocked(this.cueBall.x, this.cueBall.y, ghostX, ghostY, [this.cueBall, target], 1.0)) score -= 300;
        return score;
    }

    distanceToSegment(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        let t = len2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = x1 + t * dx;
        const cy = y1 + t * dy;
        return Math.hypot(px - cx, py - cy);
    }

    segmentBlocked(x1, y1, x2, y2, ignores, tolerance = 1.7) {
        for (const b of this.balls) {
            if (b.isPocketed) continue;
            if (ignores && ignores.includes(b)) continue;
            const d = this.distanceToSegment(b.x, b.y, x1, y1, x2, y2);
            if (d < b.radius * tolerance) return true;
        }
        return false;
    }

    getAITargetBalls() {
        const type = this.player2Type;
        if (!type) {
            return this.balls.filter(b => b.number > 0 && b.number < 8 && !b.isPocketed);
        }
        // If the AI has cleared its group, go for the 8-ball
        if (this.getPlayerBallsRemaining(2) === 0) {
            const eight = this.balls.find(b => b.number === 8 && !b.isPocketed);
            return eight ? [eight] : [];
        }
        return this.balls.filter(ball => {
            if (ball.number === 0 || ball.number === 8 || ball.isPocketed) return false;
            const ballType = ball.isStripe ? 'stripes' : 'solids';
            return ballType === type;
        });
    }

    // ========== Drawing ==========

    draw() {
        this.ctx.clearRect(0, 0, this.tableWidth, this.tableHeight);

        if (!this.tableSurface) this.buildTableSurface();
        this.ctx.drawImage(this.tableSurface, 0, 0, this.tableWidth, this.tableHeight);
        this.drawPocketAnimations();
        this.drawStreak();
        this.drawBalls();
        this.tableFx();

        // Ball in hand: show a placement ring instead of the aim line / cue
        if (this.hasBallInHandControl()) {
            this.drawBallInHandRing();
            return;
        }

        if (this.canAim()) {
            this.drawAimLine();
        }

        if (this.online) this.drawOpponent();

        if (this.aiAiming && performance.now() < this.aiAiming.until) {
            const prev = this.aimAngle;
            this.aimAngle = this.aiAiming.angle;
            this.drawAimLine();
            this.drawCueStick();
            this.aimAngle = prev;
        }

        // Show the cue stick while aiming AND while striking (so it visibly hits the ball)
        if (this.canAim() || this.cueStriking) {
            this.drawCueStick();
        }
    }

    // Is the shot on the table being played by the person holding this device?
    isMyShot() {
        return this.online ? this.currentPlayer === this.myPlayerNumber : (this.gameMode !== 'ai' || this.currentPlayer === 1);
    }

    fxAt(x, y) { return AxFx.at(this.canvas, x, y, this.tableWidth, this.tableHeight); }

    // A soft streak behind the cue ball and a small glow at the pocket, nothing more.
    // Works only from what the balls just did, so both phones of an online match show it.
    tableFx() {
        if (!this.balls) return;
        const potted = [];
        let moving = false;
        for (const ball of this.balls) {
            const s = ball._fx || (ball._fx = { x: ball.x, y: ball.y, down: ball.isPocketed });
            const d = Math.hypot(ball.x - s.x, ball.y - s.y);
            if (ball.isPocketed && !s.down) potted.push([ball, s.x, s.y]);
            else if (!ball.isPocketed && !s.down && d > .1 && d < 120) {
                moving = true;
            }
            s.x = ball.x; s.y = ball.y; s.down = ball.isPocketed;
        }
        if (potted.length) this.renderPocketedBalls();
        if (!moving && !potted.length) { this._fxRun = 0; return; }
        if (!window.AxFx || !this.gameStarted || potted.length > 4) return; // a saved table was just restored
        const group = this.currentPlayer === 1 ? this.player1Type : this.player2Type;
        for (const [ball, x, y] of potted) {
            const hole = this.pockets.reduce((a, b) => Math.hypot(a.x - x, a.y - y) < Math.hypot(b.x - x, b.y - y) ? a : b);
            const p = this.fxAt(hole.x, hole.y), cue = ball === this.cueBall;
            AxFx.ring(p.x, p.y, { color: cue ? '#ff7d8a' : '#f3dfae', size: 34, width: 2.5, life: .5 });
            AxFx.buzz(cue ? 40 : 14);
            if (cue) { AxFx.text('SCRATCH!', p.x, p.y - 8, { color: '#ff8a96', size: 20 }); continue; }
            const good = ball.number !== 8 && (!group || this.isMatching(ball, group));
            if (!good || !this.isMyShot()) continue;
            this._fxRun = (this._fxRun || 0) + 1;
            const word = ['', 'DOUBLE!', 'TRIPLE!', 'UNREAL!'][Math.min(4, this._fxRun) - 1];
            if (word) AxFx.text(word, p.x, p.y - 8, { size: 22 });
        }
    }

    hitFx(x, y, power) {
        if (!window.AxFx || power < 9) return;
        const p = this.fxAt(x, y);
        AxFx.burst(p.x, p.y, { shape: 'spark', colors: ['#ffffff', '#f3dfae'], count: 4, speed: 70 + power * 5, size: 1.5, life: .22, gravity: 0 });
    }

    drawBallInHandRing() {
        if (!this.cueBall) return;
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(232,252,255,0.9)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([6, 6]);
        this.ctx.beginPath();
        this.ctx.arc(this.cueBall.x, this.cueBall.y, this.ballRadius + 5, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        this.ctx.fillStyle = 'rgba(255,215,130,0.25)';
        this.ctx.beginPath();
        this.ctx.arc(this.cueBall.x, this.cueBall.y, this.ballRadius + 12, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
    }

    buildTableSurface() {
        const surface = this.tableSurface = document.createElement('canvas');
        surface.width = this.canvas.width; surface.height = this.canvas.height;
        const c = surface.getContext('2d'); c.scale(this.pixelRatio, this.pixelRatio);
        const w = this.tableWidth, h = this.tableHeight, m = this.cushionMargin;
        const rect = (x,y,width,height,r,fill) => {
            c.beginPath(); c.roundRect(x,y,width,height,r); c.fillStyle = fill; c.fill();
        };
        const wood = c.createLinearGradient(0,0,0,h);
        wood.addColorStop(0,'#493b32'); wood.addColorStop(.08,'#201e22');
        wood.addColorStop(.5,'#17181e'); wood.addColorStop(.94,'#3b2c26'); wood.addColorStop(1,'#100f14');
        rect(0,0,w,h,22,wood);
        c.strokeStyle = '#ad9170'; c.lineWidth = 1.5;
        c.beginPath(); c.roundRect(3,3,w-6,h-6,20); c.stroke();
        c.strokeStyle = 'rgba(195,149,100,.08)'; c.lineWidth = .7;
        for (let y=7; y<h; y+=4) {
            c.beginPath(); c.moveTo(9,y); c.bezierCurveTo(w*.3,y-3,w*.8,y+3,w-9,y); c.stroke();
        }
        const felt = c.createRadialGradient(w*.42,h*.38,10,w*.5,h*.5,w*.65);
        felt.addColorStop(0,'#208eaa'); felt.addColorStop(.45,'#14778e'); felt.addColorStop(1,'#0a455e');
        rect(m-12,m-12,w-2*m+24,h-2*m+24,12,felt);
        // One deterministic texture, cached instead of flickering random dots per frame.
        let seed = 71;
        for (let i=0; i<32000; i++) {
            seed = (seed*1664525+1013904223)>>>0; const x = m + seed/4294967296*(w-2*m);
            seed = (seed*1664525+1013904223)>>>0; const y = m + seed/4294967296*(h-2*m);
            c.fillStyle = i%2 ? 'rgba(255,255,255,.035)' : 'rgba(0,20,35,.045)';
            c.fillRect(x,y,.6,1.1);
        }
        c.save();
        c.shadowColor = 'rgba(0,9,20,.65)'; c.shadowBlur = 14; c.lineWidth = 13;
        c.strokeStyle = '#0a4256'; c.strokeRect(m-7,m-7,w-2*m+14,h-2*m+14); c.restore();
        // The rendered cushion noses use the same segments as the physics.
        for (const [x1,y1,x2,y2] of this.cushionSegments()) {
            const horizontal = y1 === y2;
            const outward = horizontal ? (y1<h/2 ? -1 : 1) : (x1<w/2 ? -1 : 1);
            c.save(); c.lineCap = 'round';
            c.strokeStyle = '#062e40'; c.lineWidth = 15;
            c.beginPath(); c.moveTo(x1+(horizontal?0:outward*6), y1+(horizontal?outward*6:0));
            c.lineTo(x2+(horizontal?0:outward*6), y2+(horizontal?outward*6:0)); c.stroke();
            c.strokeStyle = '#2590a2'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); c.restore();
        }
        for (const pocket of this.pockets) {
            c.beginPath(); c.arc(pocket.x,pocket.y,this.pocketRadius+4,0,Math.PI*2);
            c.fillStyle = '#15151b'; c.fill(); c.strokeStyle = '#8c7560'; c.lineWidth = 2; c.stroke();
            const well = c.createRadialGradient(pocket.x,pocket.y+4,2,pocket.x,pocket.y,this.pocketRadius);
            well.addColorStop(0,'#010409'); well.addColorStop(.8,'#03070c'); well.addColorStop(1,'#172733');
            c.beginPath(); c.arc(pocket.x,pocket.y,this.pocketRadius,0,Math.PI*2); c.fillStyle=well; c.fill();
            c.strokeStyle='rgba(255,255,255,.09)'; c.lineWidth=1;
            c.beginPath(); c.arc(pocket.x,pocket.y+3,this.pocketRadius-4,.2,Math.PI-.2); c.stroke();
        }
        c.fillStyle = '#d8c8a5';
        for (const x of [145,265,382,618,735,855]) for (const y of [11,h-11]) {
            c.beginPath(); c.moveTo(x,y-3); c.lineTo(x+5,y); c.lineTo(x,y+3); c.lineTo(x-5,y); c.fill();
        }
        for (const x of [11,w-11]) for (const y of [140,250,360]) {
            c.beginPath(); c.moveTo(x,y-5); c.lineTo(x+3,y); c.lineTo(x,y+5); c.lineTo(x-3,y); c.fill();
        }
        c.strokeStyle='rgba(207,245,248,.14)'; c.lineWidth=1;
        c.beginPath(); c.moveTo(w*.25,m+10); c.lineTo(w*.25,h-m-10); c.stroke();
        c.fillStyle='rgba(209,244,247,.3)';
        for (const x of [w*.25,w*.66]) { c.beginPath(); c.arc(x,h/2,2.5,0,Math.PI*2); c.fill(); }
        c.textAlign='center'; c.fillStyle='rgba(208,244,250,.12)'; c.font='600 24px Inter, Arial';
        c.fillText('A R E N A X',w/2,h/2+9);
        c.fillStyle='rgba(208,244,250,.2)'; c.font='8px Inter, Arial'; c.fillText('B I L L I A R D S   C L U B',w/2,h/2+26);
    }

    // One soft tapering streak behind a fast cue ball.
    drawStreak() {
        const b = this.cueBall, t = this._tail || (this._tail = []);
        if (!b || b.isPocketed || this.ballInHand) { t.length = 0; return; }
        const last = t[t.length - 1], d = last ? Math.hypot(b.x - last.x, b.y - last.y) : 0;
        if (d > 120) t.length = 0;
        t.push({ x: b.x, y: b.y }); if (t.length > 9 || d < 5) t.shift();
        if (d < 5 && t.length) t.shift();
        const c = this.ctx; c.save(); c.lineCap = 'round';
        for (let i = 1; i < t.length; i++) {
            const k = i / t.length;
            c.strokeStyle = `rgba(214,240,247,${.16 * k})`; c.lineWidth = b.radius * 1.5 * k;
            c.beginPath(); c.moveTo(t[i - 1].x, t[i - 1].y); c.lineTo(t[i].x, t[i].y); c.stroke();
        }
        c.restore();
    }

    drawPocketAnimations() {
        const now = performance.now();
        this.pocketAnimations = this.pocketAnimations.filter(a => now-a.started<260);
        for (const a of this.pocketAnimations) {
            const t = (now-a.started)/260, c = this.ctx;
            c.save(); c.globalAlpha = 1-t;
            c.translate(a.x+(a.pocket.x-a.x)*t,a.y+(a.pocket.y-a.y)*t);
            c.scale(1-t*.8,1-t*.8);
            c.beginPath(); c.arc(0,0,a.ball.radius,0,Math.PI*2); c.fillStyle=a.ball.color; c.fill();
            c.restore();
        }
    }

    drawBalls() {
        const visible = this.balls.filter(b => !b.isPocketed && (b !== this.cueBall || !this.ballInHand || this.hasBallInHandControl() || (this.opp && this.opp.to.b)));
        const c = this.ctx;
        for (const ball of visible) {
            const shadow = c.createRadialGradient(ball.x+2,ball.y+4,2,ball.x+2,ball.y+4,ball.radius*1.5);
            shadow.addColorStop(0,'rgba(0,8,18,.65)'); shadow.addColorStop(.55,'rgba(0,8,18,.32)'); shadow.addColorStop(1,'rgba(0,8,18,0)');
            c.fillStyle=shadow; c.beginPath(); c.ellipse(ball.x+2,ball.y+4,ball.radius*1.5,ball.radius*1.3,0,0,Math.PI*2); c.fill();
        }
        if (!this.ballRenderer || !this.ballRenderer.draw(c,visible,this.tableWidth,this.tableHeight)) {
            for (const ball of visible) ball.draw(c);
        }
    }

    drawAimLine() {
        if (!this.cueBall || this.cueBall.isPocketed) return;

        const cx = this.cueBall.x;
        const cy = this.cueBall.y;
        const dirX = Math.cos(this.aimAngle);
        const dirY = Math.sin(this.aimAngle);

        this.ctx.save();

        this.ctx.beginPath();
        this.ctx.rect(this.cushionMargin, this.cushionMargin, this.tableWidth-2*this.cushionMargin, this.tableHeight-2*this.cushionMargin);
        this.ctx.clip();
        // ---- Raycast: find the first ball the cue ball would hit ----
        let hit = null;
        let hitT = Infinity;
        for (let b of this.balls) {
            if (b === this.cueBall || b.isPocketed) continue;

            const ox = b.x - cx;
            const oy = b.y - cy;
            const proj = ox * dirX + oy * dirY;
            if (proj <= 0) continue;                 // behind the cue ball

            const perp2 = ox * ox + oy * oy - proj * proj;
            const R = this.ballRadius + b.radius;    // center-to-center distance at contact
            if (perp2 > R * R) continue;             // won't reach this ball

            let t = proj - Math.sqrt(R * R - perp2);
            if (t < 0) t = 0;
            if (t < hitT) { hitT = t; hit = b; }
        }

        // ---- Cue ball straight path (always drawn) ----
        const startX = cx + dirX * this.ballRadius;
        const startY = cy + dirY * this.ballRadius;

        // ---- Wrong-target detection: turns the guide red when aiming at a ball
        //      that is not yours to shoot (opponent's ball / 8-ball too early) ----
        const shooterType = this.currentPlayer === 1 ? this.player1Type : this.player2Type;
        let wrongTarget = false;
        if (hit) {
            if (hit.number === 8) {
                wrongTarget = !shooterType || this.getPlayerBallsRemaining(this.currentPlayer) > 0;
            } else {
                wrongTarget = !!shooterType && !this.isMatching(hit, shooterType);
            }
        }

        const C_PATH = wrongTarget ? 'rgba(239,68,68,0.8)'  : 'rgba(232,252,255,0.65)';
        const C_GHOST = wrongTarget ? 'rgba(255,110,110,0.95)' : 'rgba(232,252,255,0.9)';
        const C_TARGET = wrongTarget ? 'rgba(255,80,80,0.95)' : 'rgba(255,255,255,0.85)';
        const C_DEFLECT = wrongTarget ? 'rgba(255,110,110,0.5)' : 'rgba(255,200,120,0.45)';

        let pathEndX, pathEndY;

        if (hit) {
            // Impact point = where the cue ball's centre lands at contact (ghost ball)
            const ghostX = cx + dirX * hitT;
            const ghostY = cy + dirY * hitT;

            // 1) Straight cue path up to the ghost ball
            this.ctx.strokeStyle = C_PATH;
            this.ctx.lineWidth = 1.6;
            this.ctx.setLineDash([]);
            this.ctx.beginPath();
            this.ctx.moveTo(startX, startY);
            this.ctx.lineTo(ghostX, ghostY);
            this.ctx.stroke();

            // 2) Ghost-ball outline at the impact point
            this.ctx.setLineDash([]);
            this.ctx.strokeStyle = C_GHOST;
            this.ctx.lineWidth = 1.5;
            this.ctx.beginPath();
            this.ctx.arc(ghostX, ghostY, this.ballRadius, 0, Math.PI * 2);
            this.ctx.stroke();

            // 3) Target direction: the target ball travels away along the line of centres
            let nx = hit.x - ghostX;
            let ny = hit.y - ghostY;
            const nl = Math.hypot(nx, ny) || 1;
            nx /= nl; ny /= nl;

            const tStartX = hit.x + nx * hit.radius;
            const tStartY = hit.y + ny * hit.radius;
            const tLen = 120;
            const tEndX = tStartX + nx * tLen;
            const tEndY = tStartY + ny * tLen;

            // Target path — bends away from the cue line (this creates the "curve")
            this.ctx.strokeStyle = C_TARGET;
            this.ctx.lineWidth = 1.8;
            this.ctx.setLineDash([]);
            this.ctx.beginPath();
            this.ctx.moveTo(tStartX, tStartY);
            this.ctx.lineTo(tEndX, tEndY);
            this.ctx.stroke();

            // Small arrowhead on the target path
            this.ctx.setLineDash([]);
            this.ctx.fillStyle = C_TARGET;
            this.ctx.beginPath();
            this.ctx.arc(tEndX, tEndY, 3, 0, Math.PI * 2);
            this.ctx.fill();

            // 4) Cue-ball deflection: perpendicular to the contact line, dimmer/shorter
            const sign = dirX*(-ny)+dirY*nx >= 0 ? 1 : -1;
            const px = -ny*sign;
            const py = nx*sign;
            const pLen = 70 * Math.abs(dirX * px + dirY * py);
            this.ctx.strokeStyle = C_DEFLECT;
            this.ctx.lineWidth = 1.5;
            this.ctx.setLineDash([6, 6]);
            this.ctx.beginPath();
            this.ctx.moveTo(ghostX, ghostY);
            this.ctx.lineTo(ghostX + px * pLen, ghostY + py * pLen);
            this.ctx.stroke();

            pathEndX = ghostX;
            pathEndY = ghostY;
        } else {
            // No ball ahead: straight line out across the table with a target ring
            const len = 460;
            const ex = startX + dirX * len;
            const ey = startY + dirY * len;

            this.ctx.strokeStyle = 'rgba(255,215,130,0.6)';
            this.ctx.lineWidth = 1.6;
            this.ctx.setLineDash([]);
            this.ctx.beginPath();
            this.ctx.moveTo(startX, startY);
            this.ctx.lineTo(ex, ey);
            this.ctx.stroke();

            this.ctx.setLineDash([]);
            this.ctx.strokeStyle = 'rgba(255,215,130,0.75)';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(ex, ey, 6, 0, Math.PI * 2);
            this.ctx.stroke();

            pathEndX = ex;
            pathEndY = ey;
        }

        // A short solid core at the ball for a crisp starting read
        this.ctx.setLineDash([]);
        this.ctx.strokeStyle = 'rgba(255,240,190,0.9)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy);
        this.ctx.lineTo(cx + dirX * (this.ballRadius * 3), cy + dirY * (this.ballRadius * 3));
        this.ctx.stroke();

        // Power ring around the cue ball while pulling; a fine gold ring when the aim is held.
        const power = Math.min(1, this.aimPower / 100);
        if ((this.isMyShot() && (power > .02 || (this._aimHold && this._aimHold.locked))) || (this.opp && power > .02)) {
            this.ctx.lineWidth = power > .02 ? 3 : 1.4; this.ctx.lineCap = 'round';
            this.ctx.strokeStyle = power > .02 ? `hsl(${150 - power * 140} 78% 62%)` : 'rgba(243,214,140,.9)';
            this.ctx.beginPath(); this.ctx.arc(cx, cy, this.ballRadius + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (power > .02 ? power : 1)); this.ctx.stroke();
        }

        this.ctx.restore();
    }

    drawCueStick() {
        if (!this.cueBall || this.cueBall.isPocketed) return;

        // Compute pull-back based on power
        const pullBack = (this.aimPower / 100) * 90;
        const baseGap = this.cueStriking
            ? Math.max(-2, 26 - this.cueStrike * 28)
            : 22 + pullBack;

        const tipX = this.cueBall.x - Math.cos(this.aimAngle) * (this.ballRadius + baseGap);
        const tipY = this.cueBall.y - Math.sin(this.aimAngle) * (this.ballRadius + baseGap);

        const stickLength = 260;
        const buttX = tipX - Math.cos(this.aimAngle) * stickLength;
        const buttY = tipY - Math.sin(this.aimAngle) * stickLength;

        // Shadow
        this.ctx.save();
        this.ctx.shadowColor = 'rgba(0,0,0,0.4)';
        this.ctx.shadowBlur = 6;
        this.ctx.shadowOffsetX = 3;
        this.ctx.shadowOffsetY = 3;

        this.ctx.save();
        this.ctx.translate(this.cueBall.x, this.cueBall.y);
        this.ctx.rotate(this.aimAngle);
        // The stick extends backwards from the tip
        this.ctx.translate(-baseGap - this.ballRadius, 0);

        // Shaft (front, lighter wood)
        const shaftGrad = this.ctx.createLinearGradient(0, -4, 0, 4);
        shaftGrad.addColorStop(0, '#e8c98a');
        shaftGrad.addColorStop(0.5, '#d9b06a');
        shaftGrad.addColorStop(1, '#c49a58');
        this.ctx.fillStyle = shaftGrad;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -3);
        this.ctx.lineTo(-130, -4.5);
        this.ctx.lineTo(-130, 4.5);
        this.ctx.lineTo(0, 3);
        this.ctx.closePath();
        this.ctx.fill();

        // Butt (back, dark)
        const buttGrad = this.ctx.createLinearGradient(0, -5, 0, 5);
        buttGrad.addColorStop(0, '#3a2410');
        buttGrad.addColorStop(0.5, '#4a2f18');
        buttGrad.addColorStop(1, '#2a1a0c');
        this.ctx.fillStyle = buttGrad;
        this.ctx.beginPath();
        this.ctx.moveTo(-130, -4.5);
        this.ctx.lineTo(-255, -5);
        this.ctx.lineTo(-255, 5);
        this.ctx.lineTo(-130, 4.5);
        this.ctx.closePath();
        this.ctx.fill();

        // Brass ferrule
        this.ctx.fillStyle = '#d8a530';
        this.ctx.fillRect(-2, -3.5, 6, 7);

        // Blue leather tip
        this.ctx.fillStyle = '#2a6db5';
        this.ctx.fillRect(-6, -3, 6, 6);

        // Wrap on butt
        this.ctx.strokeStyle = '#5a4a3a';
        this.ctx.lineWidth = 0.5;
        for (let i = 0; i < 8; i++) {
            const wx = -145 - i * 11;
            this.ctx.beginPath();
            this.ctx.moveTo(wx, -5);
            this.ctx.lineTo(wx, 5);
            this.ctx.stroke();
        }

        this.ctx.restore();
        this.ctx.restore();
    }

    showControlsHint() {
        if (!window.matchMedia || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
        this.showMessage('Hold the mouse and pull back to shoot. Wheel for fine aim.', 5200);
    }

    // One clear line: what went wrong and who plays next.
    showFoul(reason, next) {
        const who = this.playerLabel(next);
        this.showMessage(`Foul: ${reason}. ${who === 'You' ? 'You get' : who + ' gets'} ball in hand.`, 3800, true);
    }

    showMessage(text, ms = 1800, foul = false) {
        const el = document.getElementById('gameMessage');
        if (foul) this._msgKeep = performance.now() + ms;
        else if (this._msgKeep > performance.now() && /^Scratch/.test(text)) return;
        el.classList.toggle('foul', foul);
        el.textContent = text;
        el.classList.add('show');
        clearTimeout(this._msgTimer);
        this._msgTimer = setTimeout(() => el.classList.remove('show'), ms);
    }

    async endGame(winner) {
        this.gameOver = true;

        // Offline/AI: the local human is always seated as player 1.
        // Online: the local human is whichever seat matchmaking assigned
        // (myPlayerNumber), since either side can be player 1 or 2.
        const won = this.online ? winner === this.myPlayerNumber : winner === 1;

        // When GameCommon is active it handles payout + result screen
        if (window.gameCommon && window.gameCommon.started) {
            this.playPoolSound(won ? 'win' : 'lose');
            window.gameCommon.showResult(won, won
                ? 'You cleared the table — victory!'
                : (this.gameMode === 'ai' ? 'The AI won this round.' : (this.online ? 'Opponent wins the match.' : 'Player 2 wins the match.')));
            return;
        }

        const modal = document.getElementById('gameOverModal');
        const modalTitle = document.getElementById('modalTitle');
        const modalMessage = document.getElementById('modalMessage');
        const modalIcon = document.getElementById('modalIcon');
        const modalStats = document.getElementById('modalStats');
        let statsHTML = '';

        if (winner === 1) {
            this.playPoolSound('win');
            modalIcon.textContent = '🏆';
            modalTitle.textContent = 'Victory!';
            modalMessage.textContent = 'Congratulations! You won the game!';

            if (this.gameStartedWithBet && arenaX.isLoggedIn()) {
                const result = await arenaX.endGame('8 Ball Pool', true, this.winAmount, {
                    mode: this.gameMode, difficulty: this.aiDifficulty
                });
                if (result.success) {
                    statsHTML = `
                        <div style="margin: 20px 0;">
                            <div style="color: #4ade80; font-size: 28px; font-weight: 700; margin-bottom: 10px;">+${this.winAmount} Coins Won! 🎉</div>
                            <div style="color: var(--light-gray);">New Balance: <span style="color: var(--gold); font-weight: 700;">${result.balance} coins</span></div>
                        </div>`;
                    arenaX.updateBalanceDisplay();
                } else {
                    statsHTML = `<div style="color: #ef4444;">Error updating balance.</div>`;
                }
            }
        } else {
            this.playPoolSound('lose');
            modalIcon.textContent = '😔';
            modalTitle.textContent = 'Game Over';
            modalMessage.textContent = this.gameMode === 'ai' ? 'AI won this round!' : 'Player 2 wins!';

            if (this.gameStartedWithBet && arenaX.isLoggedIn()) {
                const result = await arenaX.endGame('8 Ball Pool', false, 0, {
                    mode: this.gameMode, difficulty: this.aiDifficulty
                });
                statsHTML = `
                    <div style="margin: 20px 0; color: var(--light-gray);">
                        <div style="font-size: 18px; margin-bottom: 10px;">Better luck next time!</div>
                        <div>Entry fee: <span style="color: #ef4444;">-${this.entryFee} coin</span></div>
                    </div>`;
            }
        }

        modalStats.innerHTML = statsHTML;
        modal.classList.remove('hidden');
    }

    resetGame() {
        this.gameOver = false;
        this.firstBallType = null;
        this.player1Type = null;
        this.player2Type = null;
        this.currentPlayer = 1;
        this.gameStarted = false;
        this.gameStartedWithBet = false;
        this.isShooting = false;
        this.tableSettling = false;
        this.turnResolved = false;
        this.awaitingAITurn = false;
        this.aiShotScheduled = false;
        this.charging = false;
        this.cueStriking = false;
        this._pendingShot = null;
        this._shotFired = false;
        this.aimPower = 0;
        this.aimAngle = 0;
        this.spinX = this.spinY = 0; this.updateSpinUI();
        this._physicsAccumulator = 0; this.pocketAnimations = [];
        this.cancelPowerStroke(); this.stopTurnTimer();

        // Reset rule state
        this.breakShot = true;
        this.shotActive = false;
        this.shotPocketed = [];
        this.firstHitBall = null; this.firstHits = [];
        this.anyCushion = false;
        this.cushionHitBalls.clear();
        this.player1Pocketed = [];
        this.player2Pocketed = [];
        this.ballInHand = false;
        this.ballInHandPlayer = null;
        this.placementPos = null;
        this.myShotInFlight = false;
        this.stopChargeSound();

        this.initBalls();
        this.updatePlayerCards();
        this.refreshGroupLabels();
        this.updatePlayerBalls();
        this.renderPocketedBalls();

        document.getElementById('gameBoard').classList.add('hidden');
        document.getElementById('modeSelection').classList.remove('hidden');
    }

    quitGame() {
        window.location.href = '../index.html';
    }

    gameLoop() {
        const now = performance.now();
        const dt = this.lastFrame ? Math.min(50, now - this.lastFrame) : 16.6;
        this.lastFrame = now;

        if (this.aiAiming && now < this.aiAiming.until) {
            const total = Math.max(1, this.aiAiming.until - this.aiAiming.startedAt);
            const progress = Math.min(1, Math.max(0, (now - this.aiAiming.startedAt) / total));
            this.aimPower = (this.aiAiming.power || 0) * progress;
            this.updatePowerBar();
        }

        // Online: skip the local turn timer entirely. It has no server-side
        // authority — both clients would independently "decide" a timeout and
        // could disagree — so a stalled online match only resolves when a
        // player leaves, same limitation as chess's online mode.
        if (this.turnTimerRunning && !this.gameOver && this.gameStarted && !this.isShooting && !this.cueStriking && !this.aiShotScheduled && !this.isRemoteShot) {
            const elapsed = (now - (this.lastTurnTick || now)) / 1000;
            this.lastTurnTick = now;
            this.turnTimeLeft = Math.max(0, this.turnTimeLeft - elapsed);
            this.updateTurnTimerUI();
            if (this.turnTimeLeft <= 0 && this.online && this.currentPlayer !== this.myPlayerNumber) {
                // The opponent's clock: their phone decides their timeout.
                this.turnTimerRunning = false;
                this.updateTurnTimerUI();
            } else if (this.turnTimeLeft <= 0) {
                this.turnTimerRunning = false;
                this.playPoolSound('foul');
                this.showMessage(`Time foul! ${this.currentPlayer === 1 ? 'Player 1' : 'Player 2'} ran out of time.`);
                const shooter = this.currentPlayer;
                const opp = this.opponentOf(shooter);
                this.currentPlayer = opp;
                this.setBallInHandFor(opp);
                this.updatePlayerCards();
                this.startTurnTimer();
                if (this.online && window.onlineMode_8ballpool) {
                    window.onlineMode_8ballpool.reportShotResult({
                        nextTurn: opp, keepTurn: false, ballInHand: true, assignedType: null, foul: 'time',
                        finalBalls: this.balls.map(b => ({ number: b.number, x: b.x, y: b.y, isPocketed: b.isPocketed }))
                    });
                }
            }
        }

        // Cue strike animation: pull the stick forward until it hits the ball
        if (this.cueStriking) {
            this.cueStrike = Math.min(1, this.cueStrike + dt / 80);
            if (this.cueStrike >= 0.92 && !this._shotFired) {
                this._shotFired = true;
                this.fireShot();
            }
        }

        // Ball in hand: ghost cue ball follows the cursor
        if (this.hasBallInHandControl() && this.placementPos) {
            const pad = this.cushionMargin + this.ballRadius;
            this.cueBall.x = Math.max(pad, Math.min(this.tableWidth - pad, this.placementPos.x));
            this.cueBall.y = Math.max(pad, Math.min(this.tableHeight - pad, this.placementPos.y));
        }

        if (this.online) {
            this.stepOpponent(dt);
            const om = window.onlineMode_8ballpool, live = om && om.sendLive && this.liveView();
            if (live) om.sendLive(live);
        }

        this.update(dt);
        // Cap rendering at 60 Hz and avoid drawing a hidden table on the lobby.
        if (!document.getElementById('gameBoard').classList.contains('hidden') && now-(this._lastDraw || 0) >= 15) {
            this.draw(); this._lastDraw = now;
        }
        requestAnimationFrame(() => this.gameLoop());
    }

    // Pictures on both cards, whichever button started the match: your own
    // picture (from this device, else from the server), and a robot for the AI.
    // Online matches paint both players in pool-online.js.
    async paintFaces(mode) {
        const [a1, a2] = ['#player1Card', '#player2Card'].map(c => document.querySelector(c + ' .player-avatar'));
        const put = (el, html) => { delete el.dataset.gxFallback; el.classList.remove('gx-has-face'); el.innerHTML = html; };
        const P = window.AxPlayers, me = P && P.me(), real = me && me.id;
        put(a1, 'P1');
        if (real) a1.textContent = me.name.charAt(0).toUpperCase();
        put(a2, mode === 'ai' ? '<svg class="ph-bot" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="AI"><path d="M12 3v4M7 7h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3zM9 16h6M2 12v3M22 12v3"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/></svg>' : 'P2');
        document.getElementById('player1Name').textContent = mode === 'ai' && real ? me.name : 'Player 1';
        if (!real) return;
        P.paint(a1, 'me');
        if (me.avatar) return;
        const found = await P.fetchAvatars([me.id]);
        if (!found[me.id]) return;
        P.myAvatar = found[me.id];
        if (!this.online) P.paint(a1, 'me');
    }

    async startGame(mode, difficulty = 'medium') {
        this.gameMode = mode;
        this.aiDifficulty = difficulty;

        this.playPoolSound('ui');
        if (window.gameCommon && window.gameCommon.getWager && window.gameCommon.getWager() > 0) {
            // GameCommon already locked the wager before the mode screen opened —
            // it owns the wallet transaction and the payout.
            this.entryFee = window.gameCommon.getWager();
            this.winAmount = this.entryFee * 2;
            this.gameStartedWithBet = false;
        } else if (window.gameCommon) {
            this.gameStartedWithBet = false; // free table: two players on one phone
        } else if (arenaX.isLoggedIn()) {
            const result = await arenaX.startGame('8 Ball Pool');
            if (!result.success) {
                arenaX.showNotification(result.message, 'error');
                return;
            }
            this.gameStartedWithBet = true;
            arenaX.showNotification(`Game started! Entry fee: ${this.entryFee} coin`, 'success');
            arenaX.updateBalanceDisplay();
        } else {
            this.gameStartedWithBet = false;
            arenaX.showNotification('Playing in practice mode. Login to win coins!', 'error');
        }

        this.gameStarted = true;
        this.updateOrientation();
        this.paintFaces(mode);
        this.startTurnTimer();
        if (window.gameCommon && window.gameCommon.startGamePlay) window.gameCommon.startGamePlay();

        document.getElementById('modeSelection').classList.add('hidden');
        document.getElementById('gameBoard').classList.remove('hidden');

        document.getElementById('player2Name').textContent =
            mode === 'ai' ? { easy: 'Easy AI', medium: 'Pro AI', hard: 'Expert AI' }[difficulty] || 'AI' : 'Player 2';

        this.updatePlayerCards(); this.updatePlayerBalls(); this.showControlsHint();
    }
}

let game;

document.addEventListener('DOMContentLoaded', () => {
    game = new PoolGame('poolCanvas');
    // Top-level `let` does not attach to `window` the way `var` would, but
    // pool-online.js (and this file's own inline-script neighbors) need
    // window.game to reach the instance from outside this script's scope.
    window.game = game;

    const difficultySelect = document.getElementById('aiDifficulty');
    document.querySelectorAll('.difficulty-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            game.playPoolSound('ui');
            document.querySelectorAll('.difficulty-pill').forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            difficultySelect.value = btn.dataset.difficulty;
        });
    });
    difficultySelect.addEventListener('change', () => {
        game.playPoolSound('ui');
        document.querySelectorAll('.difficulty-pill').forEach(p => p.classList.toggle('active', p.dataset.difficulty === difficultySelect.value));
    });

    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            game.playPoolSound('ui');
            const mode = btn.dataset.mode;
            const difficulty = document.getElementById('aiDifficulty').value;
            game.startGame(mode, difficulty);
        });
    });

    document.getElementById('playAgainBtn').addEventListener('click', () => {
        game.playPoolSound('ui');
        document.getElementById('gameOverModal').classList.add('hidden');
        game.resetGame();
    });

    document.getElementById('backToMenuBtn').addEventListener('click', () => {
        window.location.href = '../index.html';
    });

    if (arenaX.isLoggedIn()) arenaX.updateBalanceDisplay();
});
