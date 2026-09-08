// Offline browser regression suite. Set PLAYWRIGHT_MODULE if Playwright is bundled elsewhere.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '..');

(async () => {
    const server = http.createServer(async (req, res) => {
        const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        try {
            const body = await fs.readFile(file);
            res.setHeader('Content-Type', ({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(file)] || 'application/octet-stream');
            res.end(body);
        } catch { res.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({headless:true, channel:'chrome'});
    try {
        const context = await browser.newContext({viewport:{width:844,height:390}, deviceScaleFactor:2, hasTouch:true, isMobile:true});
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', route => {
            const url = route.request().url();
            if (!url.startsWith('http://127.0.0.1:')) return route.abort();
            if (url.includes('/api/')) return route.fulfill({json:{success:false,error:'Offline test'}});
            return route.continue();
        });
        await page.goto(`http://127.0.0.1:${server.address().port}/games/8ball-pool.html`);
        await page.waitForFunction(() => !!window.game);
        const result = await page.evaluate(() => {
            const g = window.game;
            g.soundOn = false; g.stopTurnTimer();
            const setup = () => {
                g.initBalls(); g.online=false; g.gameStarted=false; g.gameOver=false; g.gameMode='player';
                g.ballInHand=false; g.isShooting=false; g.cueStriking=false; g.awaitingAITurn=false;
                g.currentPlayer=1; g.shotActive=false; g.firstHitBall=null; g._physicsAccumulator=0;
                g.checkSettleState = () => {};
                g.balls.forEach(b => { b.isPocketed=b.number!==0; });
                g.cueBall.x=250; g.cueBall.y=250;
            };
            const paths = [30,60,120].map(fps => {
                setup(); g.cueBall.vx=3; g.cueBall.vy=.7;
                const samples = [];
                for(let i=0;i<fps*2;i++) {
                    g.update(1000/fps);
                    if ((i+1)%(fps/2)===0) samples.push({x:g.cueBall.x,y:g.cueBall.y,vx:g.cueBall.vx,vy:g.cueBall.vy});
                }
                return samples;
            });
            setup(); const rack = (() => { g.initBalls(); return {eight:g.balls.find(b=>b.number===8), back:g.balls.filter(b=>b.x>740).map(b=>b.isStripe), count:new Set(g.balls.map(b=>b.number)).size}; })();
            setup(); g.cueBall.x=530; g.cueBall.y=48; g.checkPockets();
            const noMagnet = g.cueBall.x===530 && g.cueBall.y===48 && g.cueBall.vx===0;
            setup(); g.cueBall.x=500; g.cueBall.y=80; g.cueBall.vy=-3;
            for(let i=0;i<120;i++) g.update(1000/120);
            const pocket = g.cueBall.isPocketed;
            setup(); g.cueBall.x=542; g.cueBall.y=80; g.cueBall.vy=-3;
            for(let i=0;i<120;i++) g.update(1000/120);
            const jaw = !g.cueBall.isPocketed && g.cueBall.y>42;
            const spin = [-1,0,1].map(value => {
                setup(); const target=g.balls.find(b=>b.number===1); target.isPocketed=false; target.x=274; target.y=250;
                g.cueBall.vx=8; g.cueBall.followSpin=value*2; g.cueBall.shotDirection={x:1,y:0};
                g.resolveBallCollision(g.cueBall,target,24);
                return g.cueBall.vx;
            });
            setup(); g.initBalls(); g.cueBall.vx=32;
            for(let i=0;i<120*12;i++) g.update(1000/120);
            const broken = g.balls.filter(b=>b.number && (b.x<600 || b.x>800 || b.y<180 || b.y>320)).length;
            const settled = !g.anyBallMoving();
            const finite = g.balls.every(b=>[b.x,b.y,b.vx,b.vy].every(Number.isFinite));
            let renderError = '';
            try { if (!g.ballRenderer) new PoolBallRenderer(1000,500); } catch(e) { renderError=e.message; }
            const renderer = !!g.ballRenderer && !g.ballRenderer.lost;
            return {paths,rack,noMagnet,pocket,jaw,spin,broken,settled,finite,renderer,renderError};
        });
        assert.deepEqual(result.paths[0],result.paths[1], '30 and 60 Hz trajectories');
        assert.deepEqual(result.paths[1],result.paths[2], '60 and 120 Hz trajectories');
        assert.equal(result.rack.count,16); assert.equal(result.rack.eight.y,250);
        assert(result.noMagnet,'Stationary near-pocket ball stays still');
        assert(result.pocket,'A centered side-pocket shot drops');
        assert(result.jaw,'Near miss rebounds from jaw');
        assert(result.spin[0]<0 && result.spin[1]>0 && result.spin[2]>result.spin[1],'Backspin and follow change cue response');
        assert(result.broken>5 && result.settled && result.finite,'Full break spreads and settles safely');
        assert(result.renderer,'3D ball renderer initializes');
        console.log('PASS physics: frame rates, pockets, jaws, spin, break, settling, 3D renderer');

        // Reload restores the actual turn-resolution method for input checks.
        await page.reload(); await page.waitForFunction(()=>!!window.game);
        await page.evaluate(()=>{
            const g=window.game; g.soundOn=false; g.gameMode='player'; g.gameStarted=true; g.stopTurnTimer();
            document.getElementById('modeSelection').classList.add('hidden');
            document.getElementById('gameBoard').classList.remove('hidden');
            g.updatePlayerCards(); g.updateOrientation();
        });
        const canvas = await page.locator('#poolCanvas').boundingBox();
        await page.touchscreen.tap(canvas.x+canvas.width*.65,canvas.y+canvas.height*.5);
        assert(await page.evaluate(()=>!game.charging&&!game.isShooting&&!game.cueStriking),'Aim tap does not shoot');
        const meter = await page.locator('#powerBarContainer').boundingBox();
        const session = await context.newCDPSession(page);
        const touch = (type,x,y) => session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id:1}]});
        await touch('touchStart',meter.x+25,meter.y+22);
        await touch('touchMove',meter.x+25,meter.y+95);
        assert(await page.evaluate(()=>game.aimPower>20),'Pull sets power');
        const locked = await page.evaluate(()=>game.aimAngle);
        await page.evaluate(()=>game.handleMouseMove({clientX:200,clientY:100}));
        assert.equal(await page.evaluate(()=>game.aimAngle),locked,'Power stroke locks aim');
        await touch('touchCancel');
        assert(await page.evaluate(()=>game.aimPower===0&&!game.isShooting),'Cancelled touch never shoots');
        await touch('touchStart',meter.x+25,meter.y+22);
        await touch('touchMove',meter.x+25,meter.y+125);
        await touch('touchEnd');
        await page.waitForFunction(()=>game.isShooting||game.tableSettling);
        assert(await page.evaluate(()=>game.shotActive),'Releasing pull fires shot');
        console.log('PASS touch: aim, pull, aim lock, cancel, release shot');

        await page.evaluate(()=>{
            game.initBalls(); game.isShooting=false; game.tableSettling=false; game.shotActive=false;
            game.cueStriking=false; game.aimAngle=0; game.aimPower=0;
        });
        await page.locator('#spinButton').click();
        assert(await page.locator('#spinPad').isVisible());
        const pad=await page.locator('#spinPad').boundingBox();
        await page.touchscreen.tap(pad.x+pad.width*.5,pad.y+pad.height*.8);
        assert(await page.evaluate(()=>game.spinY<-.5),'Spin selector sets backspin');
        await page.locator('#spinDone').click();
        const aimBefore = await page.evaluate(()=>game.aimAngle);
        await page.locator('#fineAim').focus(); await page.keyboard.press('ArrowRight');
        assert(await page.evaluate(()=>game.aimAngle)>aimBefore,'Precision control adjusts aim');
        await page.evaluate(()=>{ game.setBallInHandFor(1); game.stopTurnTimer(); });
        await page.touchscreen.tap(canvas.x+canvas.width*.3,canvas.y+canvas.height*.65);
        assert(await page.evaluate(()=>!game.ballInHand),'Touch release places cue ball');
        await page.evaluate(()=>{game.initBalls();game.aimAngle=0;game.aimPower=0;game.updatePowerBar();});

        const audio = await page.evaluate(async()=>{
            const original=game.audioCtx; game.soundOn=true;
            const levels=[];
            for (const kind of ['shot','ballHit','cushion','pocket']) {
                const offline = new OfflineAudioContext(2,24000,48000); game.audioCtx=offline;
                game.playImpactSound(kind,.7,250);
                const rendered=await offline.startRendering();
                let energy=0,peak=0;
                for (const sample of rendered.getChannelData(0)) { energy+=sample*sample; peak=Math.max(peak,Math.abs(sample)); }
                levels.push({kind,energy,peak});
            }
            game.audioCtx=original; game.soundOn=false;
            return levels;
        });
        assert(audio.every(a=>a.energy>0 && a.peak<1),'Every impact produces non-clipping audio');
        await page.evaluate(()=>{window.poolTestContextLoss=game.ballRenderer.gl.getExtension('WEBGL_lose_context');window.poolTestContextLoss.loseContext();});
        await page.waitForFunction(()=>game.ballRenderer.lost);
        await page.evaluate(()=>game.draw());
        await page.evaluate(()=>window.poolTestContextLoss.restoreContext());
        await page.waitForFunction(()=>!game.ballRenderer.lost);
        console.log('PASS precision, ball placement, impact audio, graphics loss and recovery');
        await fs.mkdir(path.join(root,'artifacts','pool'),{recursive:true});
        for (const viewport of [{width:844,height:390},{width:667,height:375},{width:1280,height:800}]) {
            await page.setViewportSize(viewport);
            await page.waitForTimeout(100);
            const bounds = await page.evaluate(()=>{
                const ids=['poolCanvas','powerBarContainer','spinButton','fineAim'];
                return ids.map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,x:r.x,y:r.y,right:r.right,bottom:r.bottom};});
            });
            for (const b of bounds) assert(b.x>=0 && b.y>=0 && b.right<=viewport.width+1 && b.bottom<=viewport.height+1,`${b.id} fits ${viewport.width}x${viewport.height}: ${JSON.stringify(b)}`);
            await page.screenshot({path:path.join(root,'artifacts','pool',`table-${viewport.width}.png`)});
        }
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>game.resetGame());
        await page.screenshot({path:path.join(root,'artifacts','pool','lobby-mobile.png')});
        assert(await page.locator('[data-mode="ai"]').isVisible());
        assert.deepEqual(errors,[], 'No uncaught browser errors');
        console.log('PASS layouts: mobile landscape, small phone, desktop, portrait lobby; no browser errors');
    } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
