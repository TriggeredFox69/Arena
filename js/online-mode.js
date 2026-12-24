// ==========================================
// ArenaX Online Mode — Shared 1v1 PvP logic
// Handles room creation, joining, socket events
// Extend this class for each game
// ==========================================

(function () {
  'use strict';

  // Action types that never pass the turn (mirror of backend NON_TURN_ACTIONS)
  const NON_TURN_TYPES = ['striker_place', 'ball_in_hand', 'mallet_move', 'sync', 'paddle', 'puck', 'goal', 'roll'];

  // Position streams: only the newest one matters.
  const STREAM_TYPES = ['sync', 'mallet', 'puck'];
  const LIVE_MS = 66; // live view: about 15 updates a second

  class OnlineMode {
    // Some pages create their online mode before their GameCommon (Ludo):
    // fall back to the page's GameCommon so the wager and result still work.
    get gameCommon() { return this._gameCommon || window.gameCommon || null; }
    set gameCommon(v) { this._gameCommon = v || null; }

    constructor(gameKey, options = {}) {
      this.gameKey = gameKey;
      // Modal onclick="..." strings are parsed as JavaScript, so a gameKey
      // like '8ball-pool' would generate `window.onlineMode_8ball-pool`,
      // which JS reads as `8ball MINUS pool` (a SyntaxError, silently eaten
      // by the inline handler — the button does nothing). instanceKey strips
      // anything that isn't a valid identifier character so every gameKey is
      // safe to interpolate into onclick="". DOM id="..." attributes don't
      // have this problem (hyphens are valid in HTML ids), so those still use
      // the raw gameKey.
      this.instanceKey = String(gameKey).replace(/[^a-zA-Z0-9_]/g, '');
      // Auto-register so `window.onlineMode_<instanceKey>` always resolves,
      // even if the game's own HTML doesn't (or can't, if it guessed wrong)
      // assign this instance to that name itself.
      window['onlineMode_' + this.instanceKey] = this;
      this.gameName = options.gameName || gameKey;
      this.gameCommon = options.gameCommon || null;
      this.roomCode = null;
      this.role = null; // 'host' | 'guest'
      this.opponent = null; // { userId, username }
      this.myTurn = false;
      this.gameStarted = false;
      this.wager = 0;
      this.matchId = null;
      this.turnDeadline = null;
      this.turnTimerInterval = null;
      this.realtime = options.realtime || false; // real-time games skip turn gating
      this._startData = null;  // cached game:start payload (for state replay)
      this._restoring = false; // true while replaying state after reconnect
      this._pendingRematchCode = null;
      this._hostReady = false;
      this._guestReady = false;
      // Dual-transport action de-duplication (see sendReliableAction).
      this._actionSeq = 0;
      this._appliedActionIds = new Set();

      // Callbacks to override in subclass
      this.onGameStart = options.onGameStart || (() => {});
      this.onOpponentAction = options.onOpponentAction || (() => {});
      this.onGameEnd = options.onGameEnd || (() => {});
      this.onTurnChange = options.onTurnChange || (() => {});
      this.onOpponentLive = options.onOpponentLive || (() => {});
      this._resetLive();

      if (this.gameCommon) {
        this.gameCommon.onRematch = () => this.showRematchOverlay();
      }

      this.setupSocketHandlers();

      // Closing or leaving the page mid-match counts as quitting: the
      // opponent wins straight away instead of waiting.
      window.addEventListener('pagehide', () => {
        if (this.gameStarted && this.roomCode) this.forfeit();
      });
    }

    // Setup socket event handlers
    setupSocketHandlers() {
      if (!window.socketClient) {
        console.error('[OnlineMode] socketClient not found');
        return;
      }

      socketClient.onGameJoined((data) => this.handleGameJoined(data));
      socketClient.onGameStart((data) => this.handleGameStart(data));
      socketClient.onGameAction((data) => this.handleGameAction(data));
      if (socketClient.onGameLive) socketClient.onGameLive((data) => this.handleGameLive(data));
      socketClient.onGameTurn((data) => this.handleGameTurn(data));
      socketClient.onGameEnd((data) => this.handleGameEnd(data));
      socketClient.onPeerJoined((data) => this.handlePeerJoined(data));
      socketClient.onPeerReady((data) => this.handlePeerReady(data));
      socketClient.onPeerLeft((data) => this.handlePeerLeft(data));
      socketClient.onGameError((data) => this.handleGameError(data));
      socketClient.onTurnTimeout((data) => this.handleTurnTimeout(data));
      socketClient.onActionAck((data) => this.handleActionAck(data));
      socketClient.onGameSync((data) => this.handleGameSync(data));
      socketClient.onPeerDisconnected((data) => this.handlePeerDisconnected(data));
      socketClient.onPeerReconnected((data) => this.handlePeerReconnected(data));
      socketClient.onRematchCreated((data) => this.handleRematchCreated(data));
      socketClient.onRematchOffer((data) => this.handleRematchOffer(data));

      // After a socket reconnect, socketClient auto-rejoins the room;
      // request a fresh authoritative state snapshot as well.
      socketClient.onConnected(() => {
        if (this.gameStarted && this.roomCode) {
          setTimeout(() => socketClient.requestSync(this.roomCode), 300);
        }
      });
    }

    // Open online play: choose a city, then search for an opponent.
    showModal() {
      // Already chose a city on the dashboard? Go straight to that table once.
      const fromUrl = parseInt(new URLSearchParams(location.search).get('wager'), 10);
      if (fromUrl > 0 && !this._urlTableUsed && fromUrl <= this._balance()) {
        this._urlTableUsed = true;
        this.startQuickMatch(fromUrl);
        return;
      }
      this.showQuickMatch();
    }

    _balance() { return window.arenaX ? window.arenaX.getBalance() : 0; }

    // ── City picker ────────────────────────────────────────────────────
    showQuickMatch() {
      this.hideModal();
      window.AxCities.open({
        game: this.gameKey, mode: 'online', allowFree: true,
        balance: this._balance(), selected: this._lastTable,
        loadCounts: async () => {
          const r = await this.apiCall(`/matchmaking/tables?gameKey=${encodeURIComponent(this.gameKey)}`, 'GET');
          return r && r.success ? r.tables : null;
        },
        onPick: (fee) => this.startQuickMatch(fee),
        onCancel: () => this._backToGameMenu(),
        onGetAx: () => { window.location.href = '../index.html?go=marketplace'; }
      });
    }

    _backToGameMenu() { if (typeof window.backToMenu === 'function') window.backToMenu(); }

    // ── Search ─────────────────────────────────────────────────────────
    async startQuickMatch(wager) {
      wager = parseInt(wager, 10) || 0;
      this._lastTable = wager;
      this.wager = wager;
      this.opponent = null;
      this._hostReady = this._guestReady = false;
      this._openScreen('search');
      this._animateQueue();
      const run = this._searchRun = (this._searchRun || 0) + 1;

      try {
        // Call API first — socket connection only needed after match
        const response = await this.apiCall('/matchmaking/join', 'POST', { gameKey: this.gameKey, wager });
        if (run !== this._searchRun || !this._searching) return; // cancelled meanwhile
        if (!response.success) { this._searchFailed(response.error || 'Matchmaking failed'); return; }
        if (response.matched) await this._onMatched(response);
        else this._pollMatchmaking();
      } catch (err) {
        console.error('[OnlineMode] quickMatch error:', err);
        if (run === this._searchRun) this._searchFailed('Could not reach the server. Check your connection and try again.');
      }
    }

    async _onMatched(resp) {
      this._stopSearch();
      this.wager = resp.room.wager;
      this.gameCommon?.setOnlineWager(this.wager);
      this.roomCode = resp.roomCode;
      this.role = resp.role || 'host';
      const name = (resp.opponent && resp.opponent.username) || (/^Matched with (.+)!$/.exec(resp.message || '') || [])[1];
      const room = resp.room || {};
      const oppId = (resp.opponent && resp.opponent.userId) || (this.role === 'host' ? room.playerTwoId : room.creatorId) || null;
      if (name || oppId) this.opponent = { username: name || 'Opponent', userId: oppId };
      this._loadPlayers();

      // No Ready button: both players go straight into the game.
      this.showWaitingRoom();

      // Now connect the socket. REST polling covers for it if it cannot connect.
      try { await this.ensureConnected(); } catch (e) { /* socket optional */ }
      if (window.socketClient && socketClient.joinGame) {
        socketClient.currentRoom = {
          roomCode: this.roomCode, gameKey: this.gameKey,
          roomId: resp.room?.id, role: this.role
        };
        socketClient.joinGame(this.roomCode, this.gameKey, resp.room?.id);
      }
      this.sendReady();
    }

    // Pictures for both players (the opponent's from the server, ours saved
    // on this device or from the server). Games repaint on 'ax:players'.
    async _loadPlayers() {
      if (!window.AxPlayers) return;
      const oppId = this.opponent && this.opponent.userId;
      const me = AxPlayers.me();
      const want = [oppId, me.avatar ? null : me.id].filter(Boolean);
      AxPlayers.opp = { id: oppId, name: (this.opponent && this.opponent.username) || 'Opponent', avatar: (AxPlayers.opp && AxPlayers.opp.id === oppId && AxPlayers.opp.avatar) || '' };
      if (!want.length || this._loadedFor === want.join()) { this._paintPlayers(); return; }
      this._loadedFor = want.join();
      const map = await AxPlayers.fetchAvatars(want);
      if (oppId && map[oppId] && AxPlayers.opp && AxPlayers.opp.id === oppId) AxPlayers.opp.avatar = map[oppId];
      if (me.id && map[me.id] && !me.avatar) AxPlayers.myAvatar = map[me.id];
      this._paintPlayers();
    }

    _paintPlayers() {
      const root = document.getElementById('onlineModal');
      if (root && window.AxPlayers) {
        const face = root.querySelector('.axo-found');
        if (face && AxPlayers.opp && AxPlayers.opp.avatar) AxPlayers.paint(face, 'opp');
        const mine = root.querySelector('.axo-me .axo-face');
        if (mine && AxPlayers.me().avatar && !mine.querySelector('img')) AxPlayers.paint(mine, 'me');
      }
      window.dispatchEvent(new CustomEvent('ax:players'));
    }

    // Opponent left mid-match (closed the page / tapped Leave): the server
    // records it as a forfeit and the other player wins.
    forfeit() {
      if (!this.roomCode || !this.gameStarted) return Promise.resolve(false);
      const code = this.roomCode;
      this.gameStarted = false;
      return socketClient.leaveGame(code, true);
    }

    _animateQueue() {
      this._searching = true;
      this._queueStartTime = Date.now();
      clearInterval(this._queueAnimInterval);
      const tick = () => {
        const s = Math.floor((Date.now() - this._queueStartTime) / 1000);
        const timer = document.getElementById(`queueTimer_${this.gameKey}`);
        if (timer) timer.textContent = `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
        if (s === 20) this._setHint('Nobody here yet. Keep waiting, or try a city that shows players waiting.');
      };
      tick();
      this._queueAnimInterval = setInterval(tick, 1000);
      if (!this._leaveOnExit) {
        // Closing the page mid-search must not leave a ghost player in the queue.
        this._leaveOnExit = () => { if (this._searching) this._leaveQueue(true); };
        window.addEventListener('pagehide', this._leaveOnExit);
      }
    }

    _stopSearch() {
      this._searching = false;
      clearInterval(this._queueAnimInterval);
      clearInterval(this._matchmakingPoll);
      this._queueAnimInterval = this._matchmakingPoll = null;
    }

    _searchFailed(message) {
      this._stopSearch();
      this._openScreen('error');
      this._setStatus(message);
    }

    _leaveQueue(keepalive) {
      return this.apiCall('/matchmaking/leave', 'POST', { gameKey: this.gameKey }, keepalive).catch(() => {});
    }

    _pollMatchmaking() {
      clearInterval(this._matchmakingPoll);
      let busy = false, misses = 0;
      const poll = this._matchmakingPoll = setInterval(async () => {
        if (busy) return;
        busy = true;
        try {
          const resp = await this.apiCall(`/matchmaking/status?gameKey=${this.gameKey}`, 'GET');
          if (this._matchmakingPoll !== poll) return; // cancelled while the request was out
          if (resp.success && resp.matched && resp.roomCode) { await this._onMatched(resp); return; }
          // The queue row goes a moment before the match record appears, so
          // only give up after a few empty answers in a row.
          misses = resp.success && resp.inQueue ? 0 : misses + 1;
          if (misses >= 5) this._searchFailed('The search stopped. Please try again.');
        } catch (e) { /* retry on the next tick */ }
        finally { busy = false; }
      }, 1000);
    }

    cancelMatchmaking() {
      const wasSearching = this._searching;
      this._stopSearch();
      if (wasSearching) this._leaveQueue();
      this.showQuickMatch();
    }

    // Top-left button: leave the search or the table and go back to the game.
    closeScreen() {
      if (this._searching) { this._stopSearch(); this._leaveQueue(); this.hideModal(); this._backToGameMenu(); return; }
      this.cancelRoom();
      this._backToGameMenu();
    }

    // ── The versus screen (search, lobby and errors) ───────────────────
    hideModal() {
      document.getElementById('onlineModal')?.remove();
    }

    _openScreen(state) {
      this.createModalIfNeeded();
      const root = document.getElementById('onlineModal');
      const city = window.AxCities.find(this.gameKey, this.wager);
      root.dataset.state = state;
      root.classList.remove('loading');
      root.querySelector('.axo-art').src = window.AxCities.art(this.gameKey, city);
      root.querySelector('.axo-city').textContent = city.name;
      root.querySelector('.axo-prize').textContent = this.wager ? `Winner gets ${(this.wager * 2).toLocaleString()} AX` : 'Friendly match';
      this._setStatus(state === 'search' ? 'Finding your opponent' : '');
      this._setHint('');
      this._showReady(false);
      this.clearError();
      const alt = document.getElementById(`changeCity_${this.gameKey}`);
      alt.textContent = state === 'error' ? 'Choose a city' : 'Change city';
      alt.onclick = () => this.cancelMatchmaking();
      alt.style.display = state === 'room' ? 'none' : '';
      this._updateWaitingPlayers();
    }

    _setStatus(text) { const n = document.getElementById(`waitingStatus_${this.gameKey}`); if (n) n.textContent = text; }
    _setHint(text) { const n = document.getElementById(`onlineHint_${this.gameKey}`); if (n) n.textContent = text; }
    // Ready is sent automatically now: the button never shows.
    _showReady() { const n = document.getElementById(`readyBtn_${this.gameKey}`); if (n) n.style.display = 'none'; }

    // Picture saved by the dashboard for this account, if there is one.
    _myPicture() {
      try {
        const id = String(JSON.parse(localStorage.getItem('arenax_user') || '{}').id || '');
        return localStorage.getItem('arenax_pfp_AX' + id.replace(/-/g, '').slice(0, 6).toUpperCase()) || '';
      } catch (e) { return ''; }
    }

    createModalIfNeeded() {
      if (document.getElementById('onlineModal')) return;
      this._injectStyles();
      const me = `window.onlineMode_${this.instanceKey}`;
      const person = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><circle cx="128" cy="92" r="52"/><path d="M28 228c8-50 48-76 100-76s92 26 100 76Z"/></svg>';
      const reel = ['#e8b84a', '#5c8df6', '#e45d6a', '#33b57c', '#9b6cf0', '#e58a3c'];
      const modal = document.createElement('div');
      modal.id = 'onlineModal';
      modal.className = 'axo-overlay';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Online match');
      modal.innerHTML = `
        <img class="axo-art" alt="">
        <div class="axo-shade"></div>
        <button class="axo-close" type="button" aria-label="Leave" onclick="${me}.closeScreen()"><svg viewBox="0 0 256 256" fill="currentColor"><path d="M205.700 194.300a8 8 0 0 1-11.400 11.400L128 139.300l-66.300 66.400a8 8 0 0 1-11.400-11.400L116.700 128 50.300 61.700a8 8 0 0 1 11.400-11.400L128 116.700l66.300-66.400a8 8 0 0 1 11.400 11.400L139.300 128Z"/></svg></button>
        <div class="axo-top"><small>${this.gameName}</small><h2 class="axo-city"></h2><span class="axo-prize"></span></div>
        <div class="axo-vs">
          <div class="axo-p axo-me"><div class="axo-face"></div><b></b><span></span></div>
          <div class="axo-mid" aria-hidden="true"><i class="axo-beam"></i><em>VS</em></div>
          <div class="axo-p axo-op"><div class="axo-rings" aria-hidden="true"><i></i><i></i></div>
            <div class="axo-face"><div class="axo-reel" aria-hidden="true">${reel.concat(reel).map(c => `<i style="color:${c}">${person}</i>`).join('')}</div><div class="axo-found"></div></div><b></b><span></span></div>
        </div>
        <div class="axo-foot">
          <div class="axo-status" id="waitingStatus_${this.gameKey}" role="status"></div>
          <div class="axo-load" aria-hidden="true"><i></i></div>
          <div class="axo-timer" id="queueTimer_${this.gameKey}">0:00</div>
          <div class="axo-hint" id="onlineHint_${this.gameKey}"></div>
          <div class="axo-error" id="onlineError_${this.gameKey}" role="alert"></div>
          <div class="axo-actions">
            <button class="axo-btn ghost" type="button" id="changeCity_${this.gameKey}" onclick="${me}.cancelMatchmaking()">Change city</button>
            <button class="axo-btn" type="button" id="readyBtn_${this.gameKey}" style="display:none" onclick="${me}.sendReady()">I'm ready</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
      this._createRematchOverlay();
    }

    _injectStyles() {
      if (document.getElementById('ax-online-styles')) return;
      const style = document.createElement('style');
      style.id = 'ax-online-styles';
      // Every class starts with axo- on purpose. This screen used to be a
      // ".modal", and the pool page's own .modal rule turned it into columns.
      style.textContent = `
        .axo-overlay{position:fixed;inset:0;z-index:100035;display:flex;flex-direction:column;overflow:hidden;background:#08080b;color:#f6f1e6;font-family:Inter,system-ui,sans-serif;text-align:center;-webkit-tap-highlight-color:transparent;animation:axoIn .2s ease both}
        .axo-overlay *{box-sizing:border-box}
        .axo-art{position:absolute;top:0;left:0;width:100%;height:52%;object-fit:cover;object-position:center 60%;opacity:.8}
        .axo-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,8,11,.5),rgba(8,8,11,.25) 20%,#08080b 52%)}
        .axo-close{position:absolute;z-index:3;top:calc(14px + env(safe-area-inset-top));left:calc(16px + env(safe-area-inset-left));width:42px;height:42px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.16);border-radius:13px;background:rgba(12,12,16,.66);color:#fff;cursor:pointer}
        .axo-close svg{width:19px;height:19px}
        .axo-top{position:relative;flex:none;padding:calc(22px + env(safe-area-inset-top)) 66px 0}
        .axo-top small{display:block;font-size:13px;font-weight:700;color:#ffe7a6}
        .axo-city{margin:4px 0 10px;font:800 34px/1.05 Orbitron,Inter,sans-serif;color:#fff;text-shadow:0 3px 20px rgba(0,0,0,.6)}
        .axo-prize{display:inline-block;padding:7px 14px;border-radius:10px;background:rgba(12,10,5,.78);color:#ffd56b;font-size:14px;font-weight:800;font-variant-numeric:tabular-nums}
        .axo-vs{position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;gap:12px;padding:14px 18px}
        .axo-p{position:relative;flex:0 1 136px;min-width:0}
        .axo-face{position:relative;width:min(100%,118px);aspect-ratio:1;margin:0 auto;border-radius:32px;overflow:hidden;display:grid;place-items:center;background:#1b1a20;box-shadow:0 0 0 3px #f0c35c,0 18px 44px -14px rgba(240,195,92,.6);font:800 46px/1 Orbitron,Inter,sans-serif;color:#1a1206}
        .axo-me .axo-face{background:linear-gradient(150deg,#ffe9a8,#d59a2c);animation:axoLeft .42s cubic-bezier(.2,.9,.3,1.15) both}
        .axo-face img{width:100%;height:100%;object-fit:cover;display:block}
        .axo-p b{display:block;margin-top:14px;font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .axo-p span{display:block;margin-top:4px;min-height:18px;font-size:13px;font-weight:600;color:#9d9687}
        .axo-p span.ready{color:#3be08c}
        .axo-op .axo-face{box-shadow:0 0 0 3px rgba(255,255,255,.2)}
        .axo-reel{position:absolute;left:0;right:0;top:0;animation:axoReel 1.500s linear infinite;will-change:transform}
        .axo-reel i{display:grid;place-items:center;width:100%;aspect-ratio:1}
        .axo-reel svg{width:58%;height:58%}
        .axo-op .axo-face::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#141318 2%,transparent 34%,transparent 66%,#141318 98%)}
        .axo-found{position:absolute;inset:0;display:none;place-items:center;background:linear-gradient(150deg,#a9c6ff,#4a78e8);color:#071230}
        .axo-rings{position:absolute;left:50%;top:0;width:118px;height:118px;margin-left:-59px;pointer-events:none}
        .axo-rings i{position:absolute;inset:0;border-radius:34px;border:2px solid #f0c35c;opacity:0;animation:axoRing 2.200s ease-out infinite}
        .axo-rings i+i{animation-delay:1.100s}
        .axo-mid{position:relative;flex:none;width:58px;height:58px;margin-bottom:54px;display:grid;place-items:center}
        .axo-mid em{position:relative;font:italic 900 27px/1 Orbitron,Inter,sans-serif;color:#ffd56b;text-shadow:0 0 18px rgba(240,180,60,.75)}
        .axo-beam{position:absolute;left:-26px;right:-26px;top:50%;height:2px;overflow:hidden;background:rgba(240,195,92,.18)}
        .axo-beam::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,#ffe7a6,transparent);animation:axoBeam 1.100s ease-in-out infinite}
        .axo-foot{position:relative;flex:none;width:100%;max-width:440px;margin:0 auto;padding:0 18px calc(22px + env(safe-area-inset-bottom))}
        .axo-status{font-size:19px;font-weight:800;line-height:1.35;text-wrap:balance}
        .axo-timer{margin-top:6px;font-size:15px;font-weight:700;color:#ffd56b;font-variant-numeric:tabular-nums}
        .axo-hint,.axo-error{margin-top:8px;font-size:14px;line-height:1.45;color:#a9a293;text-wrap:balance}
        .axo-hint:empty,.axo-error:empty{display:none}
        .axo-error{color:#ff8b8b}
        .axo-actions{display:flex;gap:10px;margin-top:20px}
        .axo-btn{flex:1;min-height:54px;padding:0 18px;border:0;border-radius:16px;font:800 16px Inter,system-ui,sans-serif;cursor:pointer;color:#1a1206;background:linear-gradient(180deg,#ffe08a,#e9ae3c);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 14px 34px -14px rgba(240,180,60,.9);touch-action:manipulation;transition:transform .12s ease}
        .axo-btn:active{transform:scale(.975)}
        .axo-btn:disabled{opacity:.6}
        .axo-btn.ghost{color:#f6f1e6;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
        .axo-overlay button:focus-visible{outline:2px solid #fff;outline-offset:2px}
        /* opponent found */
        .axo-overlay.found .axo-reel,.axo-overlay.found .axo-rings,.axo-overlay.found .axo-face::after{display:none}
        .axo-overlay.found .axo-found{display:grid;animation:axoPop .5s cubic-bezier(.2,.9,.3,1.3) both}
        .axo-overlay.found .axo-op .axo-face{box-shadow:0 0 0 3px #7ea6ff,0 18px 44px -14px rgba(92,141,246,.8)}
        .axo-overlay.found .axo-mid em{animation:axoSlam .5s cubic-bezier(.2,.9,.3,1.2) both}
        .axo-overlay[data-state=error] .axo-timer{visibility:hidden}
        .axo-load{display:none;height:6px;margin:12px auto 0;max-width:260px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden}
        .axo-load i{display:block;height:100%;width:8%;border-radius:inherit;background:linear-gradient(90deg,#e9ae3c,#ffe08a,#e9ae3c);background-size:200% 100%;box-shadow:0 0 14px rgba(240,180,60,.7);transition:width .25s linear;animation:axoBar 1s linear infinite}
        .axo-overlay.loading .axo-load{display:block}
        .axo-overlay.loading .axo-actions{display:none}
        .axo-overlay.loading .axo-op .axo-face{animation:axoGlowOp 1.2s ease-in-out infinite alternate}
        @keyframes axoBar{to{background-position:-200% 0}}
        @keyframes axoGlowOp{to{box-shadow:0 0 0 3px #7ea6ff,0 0 38px rgba(126,166,255,.85)}}.axo-overlay:not([data-state=search]) .axo-beam::after{display:none}
        .axo-overlay[data-state=error] .axo-reel,.axo-overlay[data-state=error] .axo-rings i{animation-play-state:paused}
        /* phones held sideways, and any short window */
        @media(max-height:480px){
          .axo-art{height:100%;opacity:.42}.axo-shade{background:linear-gradient(180deg,rgba(8,8,11,.35),rgba(8,8,11,.9) 78%)}
          .axo-close{top:calc(8px + env(safe-area-inset-top));width:38px;height:38px}
          .axo-top{padding-top:calc(8px + env(safe-area-inset-top))}.axo-top small{display:none}.axo-city{display:inline-block;margin:0 10px 0 0;font-size:20px;vertical-align:middle}.axo-prize{padding:4px 10px;font-size:13px;vertical-align:middle}
          .axo-vs{padding:6px 18px;gap:20px}.axo-face{width:84px;border-radius:24px;font-size:32px}.axo-rings{width:84px;height:84px;margin-left:-42px}.axo-rings i{border-radius:26px}.axo-p b{margin-top:8px;font-size:14px}.axo-p span{margin-top:1px;font-size:12px;min-height:16px}.axo-mid{margin-bottom:34px}
          .axo-foot{max-width:560px;padding-bottom:calc(10px + env(safe-area-inset-bottom))}.axo-status{display:inline;font-size:15px}.axo-timer{display:inline-block;margin:0 0 0 10px}.axo-hint,.axo-error{margin-top:2px;font-size:12.500px}.axo-actions{margin-top:8px;justify-content:center}.axo-btn{min-height:42px;font-size:14px;border-radius:13px;max-width:260px}
        }
        .ax-rematch-overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:100036;padding:20px;background:rgba(6,6,8,.88);font-family:Inter,system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .25s}
        .ax-rematch-overlay.show{opacity:1;pointer-events:auto}
        .ax-rematch-card{width:100%;max-width:360px;padding:26px 22px 22px;border-radius:24px;background:#141318;box-shadow:inset 0 0 0 1px rgba(240,195,92,.3),0 30px 80px rgba(0,0,0,.7);text-align:center}
        .ax-rematch-title{font:800 23px Orbitron,Inter,sans-serif;color:#fff}
        .ax-rematch-sub{margin:8px 0 20px;font-size:14px;line-height:1.5;color:#a9a293}
        .ax-rematch-actions{display:flex;gap:10px}
        @keyframes axoIn{from{opacity:0}}
        @keyframes axoLeft{from{opacity:0;transform:translateX(-40px)}}
        @keyframes axoReel{to{transform:translateY(-50%)}}
        @keyframes axoRing{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(1.500)}}
        @keyframes axoBeam{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
        @keyframes axoPop{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}
        @keyframes axoSlam{0%{transform:scale(2.600);opacity:0}100%{transform:none;opacity:1}}
        @media(prefers-reduced-motion:reduce){.axo-overlay *,.axo-overlay *::after{animation:none!important}}
      `;
      document.head.appendChild(style);
    }

    _createRematchOverlay() {
      if (document.getElementById(`rematchOverlay_${this.gameKey}`)) return;
      const overlay = document.createElement('div');
      overlay.id = `rematchOverlay_${this.gameKey}`;
      overlay.className = 'ax-rematch-overlay';
      overlay.innerHTML = `
        <div class="ax-rematch-card">
          <div class="ax-rematch-title">Rematch?</div>
          <div class="ax-rematch-sub" id="rematchStatus_${this.gameKey}">Want to play again?</div>
          <div class="ax-rematch-actions">
            <button class="axo-btn ghost" onclick="window.onlineMode_${this.instanceKey}.hideRematchOverlay()">No thanks</button>
            <button class="axo-btn" id="rematchBtn_${this.gameKey}" onclick="window.onlineMode_${this.instanceKey}.requestRematch()">Rematch</button>
            <button class="axo-btn" id="rematchJoinBtn_${this.gameKey}" style="display:none;" onclick="window.onlineMode_${this.instanceKey}.acceptRematch()">Join rematch</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
    }

    // Lobby: both players are at the table, waiting for each other to be ready.
    // Opponent found: no Ready step. A short loading bar runs while both
    // phones join, and the timer keeps showing how long the player has waited.
    showWaitingRoom() {
      this._stopSearch();
      this._openScreen('room');
      const name = this.opponent && this.opponent.username;
      this._setStatus(name && name !== 'Opponent' ? `Match found! Playing ${name}` : 'Match found!');
      this._setHint('Loading the table…');
      const root = document.getElementById('onlineModal');
      if (root) root.classList.add('loading');
      if (!this._queueStartTime) this._queueStartTime = Date.now();
      const matchedAt = Date.now();
      clearInterval(this._loadTick);
      const tick = () => {
        if (this.gameStarted || !document.getElementById('onlineModal')) { clearInterval(this._loadTick); return; }
        const s = Math.floor((Date.now() - this._queueStartTime) / 1000);
        const timer = document.getElementById(`queueTimer_${this.gameKey}`);
        if (timer) timer.textContent = `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
        const waited = Date.now() - matchedAt;
        const bar = root && root.querySelector('.axo-load i');
        if (bar) bar.style.width = Math.min(92, 8 + waited / 120) + '%';
        if (waited > 25000) {
          clearInterval(this._loadTick);
          if (root) root.classList.remove('loading');
          this._setStatus(`${name || 'Your opponent'} did not connect`);
          this._setHint('No AX was taken. Find another opponent.');
          const alt = document.getElementById(`changeCity_${this.gameKey}`);
          if (alt) { alt.style.display = ''; alt.textContent = 'Find another opponent'; alt.onclick = () => { this.cancelRoom(); this.showQuickMatch(); }; }
        }
      };
      tick();
      this._loadTick = setInterval(tick, 250);
      this._startReadyPolling();
    }

    // Cancel room (leave)
    cancelRoom() {
      if (this.roomCode) {
        socketClient.leaveGame(this.roomCode);
        this.roomCode = null;
      }
      this.hideModal();
      this.reset();
    }

    // Send ready signal
    // Sent automatically as soon as the match is found.
    async sendReady() {
      if (!this.roomCode || this.gameStarted) return;
      this._readySentAt = Date.now();
      const sent = await socketClient.sendReady(this.roomCode);
      if (!sent) return;
      // The second Ready response can start the game synchronously and remove
      // the lobby before this promise resumes.
      if (this.gameStarted) return;
      this._showReady(false);
      if (this.role === 'host') { this._hostReady = true; } else { this._guestReady = true; }
      this._updateWaitingPlayers();
      // Fallback: poll room status in case the realtime start event never arrives
      this._startReadyPolling();
    }

    _startReadyPolling() {
      if (!this.roomCode || this.gameStarted) return;
      if (this._readyPoll) clearInterval(this._readyPoll);
      this._readyPoll = setInterval(async () => {
        if (this.gameStarted) { clearInterval(this._readyPoll); this._readyPoll = null; return; }
        try {
          const resp = await this.apiCall(`/rooms/sync?code=${this.roomCode}`, 'GET');
          if (resp && resp.success && Array.isArray(resp.players)) {
            const host = resp.players.find(p => p.role === 'host');
            const guest = resp.players.find(p => p.role === 'guest');
            this._hostReady = !!host?.ready;
            this._guestReady = !!guest?.ready;
            const opponent = resp.players.find(p => p.userId !== socketClient.userId);
            if (opponent) {
              const had = this.opponent && this.opponent.userId;
              this.opponent = { userId: opponent.userId, username: opponent.username };
              if (had !== opponent.userId) this._loadPlayers();
            }
            this._updateWaitingPlayers();
            // Our ready mark was lost, or both are ready but nobody started
            // the match yet: ask again (the server ignores repeats).
            const mineReady = this.role === 'host' ? this._hostReady : this._guestReady;
            const stale = Date.now() - (this._readySentAt || 0) > 3000;
            if (stale && resp.room && resp.room.status !== 'in_progress' && (!mineReady || (this._hostReady && this._guestReady))) this.sendReady();
          }
          if (resp && resp.success && resp.room && resp.room.status === 'in_progress') {
            // Room started - extract start payload from events
            const startEvent = (resp.events || []).find(e => e.type === 'start');
            if (startEvent && startEvent.payload) {
              clearInterval(this._readyPoll); this._readyPoll = null;
              this.handleGameStart(startEvent.payload);
            }
          }
        } catch (e) { /* keep polling */ }
      }, 1500);
    }

    // Ensure socket is connected
    async ensureConnected() {
      if (socketClient.isConnected()) return;

      // Get token from storage
      const user = JSON.parse(localStorage.getItem('arenax_user') || 'null');
      const token = user?.token || localStorage.getItem('arenax_token');

      if (!token) {
        throw new Error('Please log in to play online');
      }

      await socketClient.connect(token);
    }

    // API call helper
    async apiCall(endpoint, method, data, keepalive) {
      const apiBase = window.ARENAX_CONFIG && window.ARENAX_CONFIG.getApiBase
        ? window.ARENAX_CONFIG.getApiBase()
        : '/api';
      const user = JSON.parse(localStorage.getItem('arenax_user') || 'null');
      const token = user?.token || localStorage.getItem('arenax_token');

      const response = await fetch(`${apiBase}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: data ? JSON.stringify(data) : undefined,
        keepalive: !!keepalive
      });

      return await response.json();
    }

    // Show error message
    showError(message) {
      const el = document.getElementById(`onlineError_${this.gameKey}`);
      if (el) el.textContent = message;
    }

    // Clear error
    clearError() {
      const el = document.getElementById(`onlineError_${this.gameKey}`);
      if (el) el.textContent = '';
    }

    // ==================== SOCKET EVENT HANDLERS ====================

    handleGameJoined(data) {
      console.log('[OnlineMode] Joined room:', data);
      // This can arrive after the match has started (Ready is automatic):
      // never wipe the role, match id or the opponent's id.
      if (data.role) this.role = data.role;
      if (data.matchId) this.matchId = data.matchId;

      if (data.opponent) {
        const name = typeof data.opponent === 'string' ? data.opponent : data.opponent.username;
        this.opponent = Object.assign({}, this.opponent || {}, name ? { username: name } : {});
        if (!this.gameStarted) this._updateWaitingPlayers();
      }

      // If we have state (reconnection), restore it
      if (data.state) {
        this.gameStarted = true;
        this.restoreState(data.state, data.currentTurn);
        // Resume the turn timer from the server deadline
        if (data.turnDeadline) {
          const remain = Math.ceil((data.turnDeadline - Date.now()) / 1000);
          if (remain > 0) this.startTurnTimer(remain);
        }
        // Show a banner if the opponent is the one currently disconnected
        if (data.opponentDisconnected) {
          this._peerStatusBanner('Opponent is disconnected — waiting…');
        }
      }
    }

    handlePeerJoined(data) {
      console.log('[OnlineMode] Peer joined:', data);
      this.opponent = Object.assign({}, this.opponent || {}, data.username ? { username: data.username } : {}, data.userId ? { userId: data.userId } : {});
      if (!this.gameStarted) this._updateWaitingPlayers();
    }

    handlePeerReady(data) {
      console.log('[OnlineMode] Peer ready:', data);
      if (this.role === 'host') { this._guestReady = true; } else { this._hostReady = true; }
      this._updateWaitingPlayers();
    }

    handleGameStart(data) {
      console.log('[OnlineMode] Game started:', data);
      // The player who taps Ready second hears "started" twice: once in the
      // ready reply and again from the saved start event. A second copy must
      // not restart the board, or moves already made are lost.
      const startKey = (data && data.roomCode) || this.roomCode
        || (window.socketClient && socketClient.currentRoom && socketClient.currentRoom.roomCode) || null;
      if (this.gameStarted && startKey && this._startKey === startKey) return;
      this._startKey = startKey || null;
      this._resetLive();
      this.gameStarted = true;
      this._hostReady = false;
      this._guestReady = false;
      this._startData = data; // cached for state replay after reconnect
      // Remove the online screen so it doesn't cover the game
      this._stopSearch();
      this.hideModal();

      // Resolve my role, opponent identity, and match id from the start payload
      if (Array.isArray(data.players)) {
        const me = data.players.find(p => p.userId === socketClient.userId);
        if (me) this.role = me.role || this.role;
        const opp = data.players.find(p => p.userId !== socketClient.userId);
        if (opp) this.opponent = { userId: opp.userId, username: opp.username };
      }
      clearInterval(this._loadTick);
      this._loadPlayers();
      this.matchId = this.role === 'guest'
        ? (data.guestMatchId || data.matchId)
        : (data.creatorMatchId || data.matchId);

      // Determine if it's my turn
      this.myTurn = data.firstTurn === socketClient.userId;

      // Update the shared toolbar with the online wager and start timers.
      if (this.gameCommon) {
        this.gameCommon.setOnlineWager(this.wager);
        this.gameCommon.startGamePlay();
      }
      // The server took the entry; show it in the balance pill too, so the
      // win screen counts up from the real figure.
      if (window.arenaX && this.wager > 0) {
        try { window.arenaX.deductCoins(this.wager, 'online_entry'); window.arenaX.updateBalanceDisplay(); } catch (_) {}
      }

      // Call game-specific handler
      this.onGameStart(data);

      // Update turn indicator
      this.onTurnChange(this.myTurn);
    }

    // ---- Live view -------------------------------------------------------
    // Shows the opponent what this player is doing before the move is made.
    // Call it as often as you like: it sends only changes, about 15 a second,
    // and always ends on the newest one.
    sendLive(data) {
      if (!this.gameStarted || this._restoring || !window.socketClient || !socketClient.broadcastLive) return;
      const key = JSON.stringify(data), now = performance.now();
      clearTimeout(this._liveTimer);
      if (key === this._liveKey && now - this._liveAt < 1000) return;
      const wait = LIVE_MS - (now - this._liveAt);
      if (wait > 0) { this._liveTimer = setTimeout(() => this.sendLive(data), wait + 1); return; }
      if (socketClient.broadcastLive(data)) { this._liveKey = key; this._liveAt = now; }
    }

    // The move was made: nothing older may be sent after it, and the next
    // aim is sent even if it looks the same as the last one.
    endLive() { clearTimeout(this._liveTimer); this._liveKey = ''; }

    _resetLive() {
      this.endLive();
      this._liveAt = -1e6;
      this._liveSeen = this._liveFloor = this._streamSeen = 0;
    }

    handleGameLive(p) {
      if (!this.gameStarted || !p || !p.data || typeof p.data !== 'object') return;
      if (this.opponent && this.opponent.userId && p.by !== this.opponent.userId) return;
      // Older than what is already on screen, or from before the last move.
      const last = Math.max(this._liveSeen, this._liveFloor);
      if (!(p.t >= last || last - p.t > 5000)) return;
      this._liveSeen = p.t;
      try { this.onOpponentLive(p.data); } catch (e) { console.error('[OnlineMode] live view:', e); }
    }

    handleGameAction(data) {
      const type = data.action && data.action.type;
      if (STREAM_TYPES.includes(type)) {
        if (data.timestamp < this._streamSeen && this._streamSeen - data.timestamp < 5000) return;
        this._streamSeen = data.timestamp || 0;
      } else {
        if (data.timestamp) { this._liveFloor = data.timestamp; this._liveSeen = 0; }
        console.log('[OnlineMode] Opponent action:', data);
      }
      // Server includes the authoritative nextTurn on every relayed action
      if (data.nextTurn !== undefined && socketClient.userId) {
        this.myTurn = data.nextTurn === socketClient.userId;
      } else if (!this.realtime) {
        this.myTurn = !(data.action && data.action.keepTurn); // the opponent acted: my turn, unless they go again
        this._ackDue = false;
      }
      this.onOpponentAction(data.action, data.by);
      if (!this.realtime) this.onTurnChange(this.myTurn);
    }

    // Server acknowledgement of our own action (authoritative turn state)
    handleActionAck(data) {
      if (this.realtime || !data || data.nextTurn === undefined) return;
      // The opponent already answered: this late reply is about an older move.
      if (!this._ackDue) return;
      this.myTurn = data.nextTurn === socketClient.userId;
      this.onTurnChange(this.myTurn);
    }

    // Full state response to game:sync_request (has players array; physics
    // broadcasts only carry state+timestamp and are ignored here)
    handleGameSync(data) {
      if (!data || !data.players) return;
      console.log('[OnlineMode] State sync received:', data);
      if (data.state) {
        this.restoreState(data.state, data.currentTurn);
      }
      if (data.turnDeadline) {
        const remain = Math.ceil((data.turnDeadline - Date.now()) / 1000);
        if (remain > 0) this.startTurnTimer(remain);
      }
      if (data.opponentDisconnected) {
        this._peerStatusBanner('Opponent is disconnected — waiting…');
      } else {
        this._peerStatusBanner(null);
      }
    }

    // Opponent's phone went offline mid-match. If they are not back within
    // the grace time, this player wins the match.
    handlePeerDisconnected(data) {
      console.log('[OnlineMode] Peer disconnected:', data);
      if (!this.gameStarted) return;
      const grace = (data && data.graceSeconds) || 30;
      const until = Date.now() + grace * 1000;
      const name = (this.opponent && this.opponent.username) || 'Opponent';
      clearInterval(this._dcTimer);
      const tick = () => {
        if (!this.gameStarted) { clearInterval(this._dcTimer); this._peerStatusBanner(null); return; }
        const left = Math.ceil((until - Date.now()) / 1000);
        if (left > 0) { this._peerStatusBanner(`${name} disconnected. You win in ${left}s if they don't return.`); return; }
        clearInterval(this._dcTimer);
        this._peerStatusBanner(null);
        if (navigator.onLine === false) return; // it is our own connection that dropped
        this.sendGameEnd('forfeit', socketClient.userId, { reason: 'opponent_disconnected' });
      };
      tick();
      this._dcTimer = setInterval(tick, 1000);
    }

    handlePeerReconnected(data) {
      console.log('[OnlineMode] Peer reconnected:', data);
      clearInterval(this._dcTimer);
      this._peerStatusBanner(null);
    }

    // Small fixed banner for peer connectivity status
    _peerStatusBanner(text) {
      let el = document.getElementById('onlinePeerStatus');
      if (!text) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = document.createElement('div');
        el.id = 'onlinePeerStatus';
        el.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);' +
          'background:rgba(20,20,30,.92);color:#e8bc4f;padding:8px 18px;border-radius:10px;' +
          'font-weight:700;z-index:9999;border:1px solid rgba(232,188,79,.4);font-size:14px;';
        document.body.appendChild(el);
      }
      el.textContent = text;
    }

    handleGameTurn(data) {
      console.log('[OnlineMode] Turn change:', data);
      this.myTurn = data.turn === socketClient.userId;
      this.turnDeadline = data.deadline;
      this.startTurnTimer(data.timeoutSeconds);
      this.onTurnChange(this.myTurn);
    }

    handleGameEnd(data) {
      console.log('[OnlineMode] Game ended:', data);
      this.stopTurnTimer();

      const iWon = data.winnerId === socketClient.userId;
      const isDraw = data.result === 'draw';

      // Show result via GameCommon
      if (this.gameCommon) {
        const details = isDraw ? 'Match ended in a draw.' :
          (iWon ? 'You won the match!' : `${this.opponent?.username || 'Opponent'} wins.`);
        this.gameCommon.showResult(iWon, `<b>${details}</b>`, isDraw);
      }

      this.onGameEnd(data, iWon);
      this.gameStarted = false;
      this.myTurn = false;
      this.stopTurnTimer();
      clearInterval(this._dcTimer);
      this._peerStatusBanner(null);
    }

    handlePeerLeft(data) {
      console.log('[OnlineMode] Peer left:', data);
      if (data.forfeit) {
        // Opponent quit - we win. (The server already gave us the pot.)
        this.stopTurnTimer();
        clearInterval(this._dcTimer);
        this._peerStatusBanner(null);
        const name = (this.opponent && this.opponent.username) || 'Your opponent';
        if (this.gameCommon && data.winnerId !== undefined && data.winnerId !== socketClient.userId) return; // we are the one who left
        if (this.gameCommon) {
          this.gameCommon.showResult(true, `<b>${name} left the match. You win!</b>`);
        }
        this.gameStarted = false;
      } else {
        // Opponent left before game started
        this.showError('Opponent left the room');
        this._setStatus('Your opponent left the table');
      }
    }

    handleGameError(data) {
      console.error('[OnlineMode] Error:', data);
      this.showError(data.message || 'An error occurred');
    }

    handleTurnTimeout(data) {
      console.log('[OnlineMode] Turn timeout:', data);
      this.showError(`${data.loserName} ran out of time!`);
    }

    // ==================== GAME ACTIONS ====================

    // ---- Reliable action transport (the 8-ball-pool pattern, shared) -------
    //
    // Send a game action over BOTH transports at once:
    //
    //   1. Raw Realtime broadcast — ~50ms, and ordered with respect to every
    //      other broadcast this client sends (same channel), so a fast
    //      position/state stream can never overtake the action that concludes
    //      it. This is the responsiveness path.
    //   2. REST POST /rooms/action — ~850ms, but durable: it writes a
    //      room_events row, which advances the server's authoritative
    //      current_turn_user_id and lets a refresh/reconnect (or the REST
    //      fallback poll in socket-client.js) replay the match.
    //
    // Using only REST made every move wait ~850ms; using only broadcast lost
    // the match on refresh and skipped server-side turn validation. Doing both
    // requires de-duplication, because the broadcast copy is NOT a room_events
    // row and so carries no row id for socket-client's row-level dedupe to
    // catch — hence the explicit actionId here, which subclasses check via
    // shouldApplyAction() before applying.
    //
    // The receive side is deliberately split: the base still runs turn
    // bookkeeping for BOTH copies (so the slower REST copy can correct turn
    // state authoritatively), while the subclass applies the action once.
    sendReliableAction(action) {
      if (this._restoring) return false;
      if (!this.gameStarted) {
        console.warn('[OnlineMode] Cannot send action - game not started');
        return false;
      }
      if (!this.realtime && !this.myTurn) {
        console.warn('[OnlineMode] Cannot send action - not your turn');
        return false;
      }

      this.endLive();
      const myId = (window.socketClient && socketClient.userId) || 'me';
      const payload = Object.assign({}, action, {
        actionId: `${myId}:${++this._actionSeq}`
      });

      // Guard against our own action echoing back and being re-applied.
      this._appliedActionIds.add(payload.actionId);

      if (window.socketClient && socketClient.broadcastAction) {
        socketClient.broadcastAction(payload);
      }
      return this.sendAction(payload);
    }

    // Subclasses call this at the top of their onOpponentAction handler. It
    // returns true at most once per distinct action, so an action arriving over
    // both transports (or replayed by the REST fallback poll) is applied once.
    shouldApplyAction(action) {
      if (!action) return false;
      const id = action.actionId;
      if (!id) return true; // no id (legacy/plain broadcast): cannot dedupe
      if (this._appliedActionIds.has(id)) return false;
      this._appliedActionIds.add(id);
      return true;
    }

    // Send an action to the opponent
    sendAction(action) {
      if (this._restoring) return false; // never echo replayed moves
      if (!this.gameStarted) {
        console.warn('[OnlineMode] Cannot send action - game not started');
        return false;
      }
      if (!this.realtime && !this.myTurn) {
        console.warn('[OnlineMode] Cannot send action - not your turn');
        return false;
      }

      this._ackDue = true;
      socketClient.sendAction(action, this.roomCode);

      // Mirror the server's turn rules locally (authoritative ack follows)
      if (!this.realtime && action) {
        let passTurn;
        if (action.type === 'turn_end') {
          passTurn = !action.keepTurn;
        } else {
          passTurn = !NON_TURN_TYPES.includes(action.type) && !action.keepTurn;
        }
        if (passTurn) {
          this.myTurn = false;
          this.onTurnChange(false);
        }
      }
      return true;
    }

    // Send game end result
    sendGameEnd(result, winnerId, finalState) {
      socketClient.sendGameEnd(result, winnerId, finalState, this.roomCode);
    }

    // Start turn timer display
    startTurnTimer(seconds) {
      this.stopTurnTimer();
      if (!seconds || seconds <= 0) return;

      let remaining = seconds;
      this.turnTimerInterval = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
          this.stopTurnTimer();
        }
        // Update UI if needed (game-specific)
        this.updateTurnTimerDisplay?.(remaining);
      }, 1000);
    }

    stopTurnTimer() {
      if (this.turnTimerInterval) {
        clearInterval(this.turnTimerInterval);
        this.turnTimerInterval = null;
      }
    }

    // Restore state (for reconnection).
    // Physics games with a host snapshot get it applied directly (override
    // applySnapshot in the subclass); turn-based games replay the moves log
    // onto a fresh game. Subclasses may override for custom recovery.
    restoreState(state, currentTurn) {
      console.log('[OnlineMode] Restoring state:', state);
      this._restoring = true;
      try {
        if (state && state.snapshot && typeof this.applySnapshot === 'function') {
          this.applySnapshot(state.snapshot);
        } else if (state && Array.isArray(state.moves) && state.moves.length && this._startData) {
          // Rebuild a fresh game, then replay every logged action
          this.onGameStart(this._startData);
          for (const m of state.moves) {
            this.onOpponentAction(m, m.by);
          }
        }
      } catch (err) {
        console.error('[OnlineMode] State restore failed:', err);
      } finally {
        this._restoring = false;
      }
      this.myTurn = currentTurn === socketClient.userId;
      this.onTurnChange(this.myTurn);
    }

    // Reset state
    reset() {
      if (this._readyPoll) {
        clearInterval(this._readyPoll);
        this._readyPoll = null;
      }
      this.roomCode = null;
      this.role = null;
      this.opponent = null;
      this.myTurn = false;
      this.gameStarted = false;
      this.wager = 0;
      this.matchId = null;
      this.turnDeadline = null;
      this._startData = null;
      this._pendingRematchCode = null;
      this._hostReady = false;
      this._guestReady = false;
      // A fresh match restarts the action sequence, so stale ids from the
      // previous match must not suppress the new match's first actions.
      this._actionSeq = 0;
      this._appliedActionIds.clear();
      this._resetLive();
      this._peerStatusBanner(null);
      this.stopTurnTimer();
      this._queueStartTime = 0;
      clearInterval(this._loadTick);
      clearInterval(this._dcTimer);
    }

    // ==================== UI HELPERS ====================

    _iAmReady() { return this.role === 'host' ? this._hostReady : this._guestReady; }

    _updateWaitingPlayers() {
      const root = document.getElementById('onlineModal');
      if (!root) return;
      const room = root.dataset.state === 'room', opp = this.opponent && this.opponent.username;
      const fill = (sel, name) => {
        const p = root.querySelector(sel), s = p.querySelector('span');
        p.querySelector('b').textContent = name;
        s.textContent = '';
      };
      const myName = window.AxPlayers ? AxPlayers.me().name : ((window.socketClient && socketClient.username) || 'You');
      const host = this.role === 'host';
      fill('.axo-me', myName, host ? this._hostReady : this._guestReady);
      fill('.axo-op', opp || (root.dataset.state === 'search' ? 'Searching' : 'Opponent'), host ? this._guestReady : this._hostReady);
      const face = root.querySelector('.axo-me .axo-face');
      if (!face.firstChild) face.textContent = myName.charAt(0).toUpperCase();
      root.classList.toggle('found', room && !!opp);
      const found = root.querySelector('.axo-found');
      if (opp && !found.querySelector('img')) found.textContent = opp.charAt(0).toUpperCase();
      if (window.AxPlayers) {
        if (!face.querySelector('img')) AxPlayers.paint(face, 'me');
        if (AxPlayers.opp && AxPlayers.opp.avatar && AxPlayers.opp.id === (this.opponent && this.opponent.userId)) AxPlayers.paint(found, 'opp');
      }
    }

    // ==================== REMATCH FLOW ====================

    requestRematch() {
      if (!this.roomCode) return;
      const btn = document.getElementById(`rematchBtn_${this.gameKey}`);
      if (btn) { btn.disabled = true; btn.textContent = 'Creating...'; }
      socketClient.requestRematch(this.roomCode).then((data) => {
        if (data && data.success) {
          this._pendingRematchCode = data.roomCode;
          const status = document.getElementById(`rematchStatus_${this.gameKey}`);
          if (status) status.textContent = 'Rematch room created. Waiting for opponent...';
        }
      }).catch(() => {
        if (btn) { btn.disabled = false; btn.textContent = 'Rematch'; }
      });
    }

    acceptRematch() {
      if (!this._pendingRematchCode) return;
      this.joinRematchRoom(this._pendingRematchCode);
    }

    async joinRematchRoom(roomCode) {
      this.hideRematchOverlay();
      this.reset();
      this.roomCode = roomCode;
      this.role = 'guest';
      try {
        await this.ensureConnected();
        const response = await this.apiCall('/rooms/join', 'POST', { roomCode });
        if (!response.success) {
          this.showError(response.error || 'Could not join rematch room');
          return;
        }
        this.wager = response.room.wager;
        this.gameCommon?.setOnlineWager(this.wager);
        socketClient.currentRoom = {
          roomCode: this.roomCode,
          gameKey: this.gameKey,
          roomId: response.room?.id,
          role: this.role
        };
        socketClient.joinGame(this.roomCode, this.gameKey, response.room?.id);
        this.opponent = { username: response.room.creator?.username || 'Host', userId: response.room.creator_id || response.room.creatorId };
        this._loadPlayers();
        this.showWaitingRoom();
        this.sendReady();
      } catch (err) {
        console.error('[OnlineMode] joinRematchRoom error:', err);
        this.showError(err.message || 'Failed to join rematch room');
      }
    }

    handleRematchCreated(data) {
      console.log('[OnlineMode] Rematch created:', data);
      this._pendingRematchCode = data.newRoomCode;
      const status = document.getElementById(`rematchStatus_${this.gameKey}`);
      if (status) status.textContent = 'Rematch room created. Waiting for opponent...';
    }

    handleRematchOffer(data) {
      console.log('[OnlineMode] Rematch offer:', data);
      this._pendingRematchCode = data.newRoomCode;
      this.showRematchOverlay();
      const status = document.getElementById(`rematchStatus_${this.gameKey}`);
      if (status) status.textContent = `${this.opponent?.username || 'Opponent'} wants a rematch!`;
      const joinBtn = document.getElementById(`rematchJoinBtn_${this.gameKey}`);
      const rematchBtn = document.getElementById(`rematchBtn_${this.gameKey}`);
      if (joinBtn) joinBtn.style.display = 'inline-block';
      if (rematchBtn) rematchBtn.style.display = 'none';
    }

    showRematchOverlay() {
      const overlay = document.getElementById(`rematchOverlay_${this.gameKey}`);
      if (overlay) overlay.classList.add('show');
    }

    hideRematchOverlay() {
      const overlay = document.getElementById(`rematchOverlay_${this.gameKey}`);
      if (overlay) overlay.classList.remove('show');
    }

    // Leave and cleanup
    destroy() {
      if (this.roomCode) {
        socketClient.leaveGame(this.roomCode);
      }
      this.stopTurnTimer();
      this.reset();
    }

    /**
     * Called by game pages when launched from a custom room (roomCode in URL).
     * Connects to the existing room via the backend + socketClient, bypassing
     * the matchmaking/modal flow entirely.
     */
    async joinCustomRoom(roomCode, role) {
      try {
        this.roomCode = roomCode.toUpperCase();
        this.role     = role || 'guest';

        // Step 1: Ensure socket is connected (same as matchmaking does)
        try { await this.ensureConnected(); } catch(e) { /* socket optional */ }

        // Step 2: Fetch room via /sync (works for any status: waiting/ready/in_progress)
        const data = await this.apiCall('/rooms/sync?code=' + this.roomCode, 'GET');

        if (!data?.success) {
          console.error('[OnlineMode.joinCustomRoom] sync failed:', data?.error);
          alert('Could not connect to room: ' + (data?.error || 'Room not found'));
          return;
        }

        const room = data.room;
        this.wager  = room.wager || 0;
        this.matchId = room.matchId || null;
        if (this.gameCommon) this.gameCommon.setOnlineWager(this.wager);

        // Step 3: Set currentRoom on socket client (mirrors matchmaking exactly)
        if (socketClient) {
          socketClient.currentRoom = {
            roomCode: this.roomCode,
            gameKey:  this.gameKey,
            roomId:   room.id,
            role:     this.role
          };
          if (socketClient.joinGame) {
            socketClient.joinGame(this.roomCode, this.gameKey, room.id);
          }
        }

        console.log('[OnlineMode.joinCustomRoom] connected to room', this.roomCode, 'as', this.role, '| status:', room.status);

        // Step 4: If room already has a 'start' event in the events log, fire handleGameStart now.
        // Otherwise, _startReadyPolling() will poll /rooms/sync until it appears (same as matchmaking).
        const startEvent = (data.events || []).find(e => e.type === 'start');
        if (startEvent && startEvent.payload) {
          console.log('[OnlineMode.joinCustomRoom] found start event immediately, starting game');
          this.handleGameStart(startEvent.payload);
        } else {
          // Poll until the start event appears (handles edge case where game just started)
          this._startReadyPolling();
        }

      } catch(e) {
        console.error('[OnlineMode.joinCustomRoom] error:', e);
        alert('Failed to connect to room. Please try again.');
      }
    }


  }


  // Export class
  window.OnlineMode = OnlineMode;
})();
