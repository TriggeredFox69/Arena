const API_BASE_URL = '/api';

class ArenaXAPI {
    constructor() {
        this.token = localStorage.getItem('arenax_token') || null;
        this.user = JSON.parse(localStorage.getItem('arenax_user') || 'null') || null;
    }

    setSession(token, user) {
        const save = () => {
            localStorage.setItem('arenax_token', token);
            localStorage.setItem('arenax_user', JSON.stringify(user));
        };
        try { save(); } catch (_) {
            // Browser storage is full: drop cached lists (never private chats or settings) and retry.
            Object.keys(localStorage).filter(k => k === 'arenax_chat' || k.startsWith('arenax_notifications')).forEach(k => localStorage.removeItem(k));
            try { save(); } catch (e) {
                throw new Error('This browser could not save your login. Clear this site\'s data in the browser settings, then try again.');
            }
        }
        this.token = token;
        this.user = user;
        return user;
    }

    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('arenax_token');
        localStorage.removeItem('arenax_user');
        localStorage.removeItem('arenaX_state_v1');
        if (typeof window !== 'undefined' && typeof window.showLanding === 'function') {
            window.showLanding();
        }
    }

    isLoggedIn() {
        return !!(this.token || this.user);
    }

    getUser() {
        if (!this.user) {
            this.user = JSON.parse(localStorage.getItem('arenax_user') || 'null');
        }
        return this.user;
    }

    /**
     * Sync balance from backend (uses supabaseAdmin, bypasses RLS).
     * Call this on login and after any balance-affecting action.
     */
    async syncBalanceFromSupabase() {
        try {
            const result = await this.request('GET', '/wallet/balance');
            if (result && result.success && result.balance) {
                const balance = Number(result.balance.coins ?? 0);
                const u = this.user || JSON.parse(localStorage.getItem('arenax_user') || '{}');
                u.coins = balance;
                u.balance = balance;
                this.user = u;
                localStorage.setItem('arenax_user', JSON.stringify(u));
                if (typeof window.render === 'function') window.render();
            }
        } catch (e) {
            console.warn('[api] syncBalanceFromSupabase failed:', e.message);
        }
    }

    /**
     * @deprecated Balance is now always written via backend routes (sendTransfer, game endpoints etc.).
     * This is a stub that just syncs balance FROM server to keep local state accurate.
     */
    async updateBalanceInSupabase(newBalance) {
        // Don't write to Supabase directly (RLS blocks anon writes).
        // Just keep local state consistent — the actual DB value is managed by backend routes.
        const u = this.user || JSON.parse(localStorage.getItem('arenax_user') || '{}');
        u.coins = newBalance;
        u.balance = newBalance;
        this.user = u;
        localStorage.setItem('arenax_user', JSON.stringify(u));
        return true;
    }


    /**
     * Send AX coins to another user via the backend API.
     * The backend uses supabaseAdmin (service role) to update both balances,
     * bypassing RLS. Accepts short UIDs (AXxxxxxx) or full UUIDs.
     * Returns { success, newBalance, recipientUsername, message, error }
     */
    async sendTransfer(toUid, amount, message = '') {
        const result = await this.request('POST', '/transfers/send', {
            toUid,
            amount: Number(amount),
            message
        });
        // If successful, update local user balance to match server truth
        if (result && result.success && typeof result.newBalance === 'number') {
            const u = this.user || JSON.parse(localStorage.getItem('arenax_user') || '{}');
            u.coins = result.newBalance;
            u.balance = result.newBalance;
            this.user = u;
            localStorage.setItem('arenax_user', JSON.stringify(u));
        }
        return result;
    }

    /** @deprecated Use sendTransfer() instead — this bypasses RLS unreliably */
    async transferBalanceInSupabase(targetUid, amount) {
        return this.sendTransfer(targetUid, amount);
    }


    async request(method, endpoint, body = null) {

        const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' }
        };
        if (this.token) {
            options.headers['Authorization'] = `Bearer ${this.token}`;
        }
        if (body) {
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(url, options);
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                return { success: false, message: data.message || data.error || `Request failed (${response.status})` };
            }
            return data;
        } catch (err) {
            console.warn(`[API] ${method} ${endpoint} failed, using fallback:`, err.message);
            return { success: false, message: 'Network error' };
        }
    }

    async register(username, email, phone, password) {
        const result = await this.request('POST', '/auth/register', { username, email, phone, password });
        if (result.success && result.token) {
            this.setSession(result.token, result.user);
        }
        return result;
    }

    async login(emailOrUsername, password) {
        const result = await this.request('POST', '/auth/login', { email: emailOrUsername, password });
        if (result.success && result.token) {
            this.setSession(result.token, result.user);
        }
        return result;
    }

    async getMe() {
        const result = await this.request('GET', '/auth/me');
        if (result.success && result.user) {
            this.user = result.user;
            localStorage.setItem('arenax_user', JSON.stringify(result.user));
        }
        return result;
    }

    async getBalance() {
        return this.request('GET', '/wallet/balance');
    }

    async deposit(method, amount, accountNumber) {
        return this.request('POST', '/wallet/deposit', { method, amount, accountNumber });
    }

    async withdraw(method, coins, accountNumber) {
        return this.request('POST', '/wallet/withdraw', { method, coins, accountNumber });
    }

    async getTransactions(page = 1, limit = 20) {
        return this.request('GET', `/wallet/transactions?page=${page}&limit=${limit}`);
    }

    async startGame(game) {
        return this.request('POST', '/games/start', { game });
    }

    async endGame(game, won, coinsWon, gameData = {}) {
        return this.request('POST', '/games/end', { game, won, coinsWon, gameData });
    }

    async getGameHistory(page = 1, limit = 20, game = '') {
        const q = `page=${page}&limit=${limit}${game ? `&game=${encodeURIComponent(game)}` : ''}`;
        return this.request('GET', `/games/history?${q}`);
    }

    async getGameStats() {
        return this.request('GET', '/games/stats');
    }

    showNotification(message, type = 'info') {
        if (typeof window.axToast === 'function') return window.axToast(message, type);
        let box = document.getElementById('arenax-notifications');
        if (!box) {
            box = document.createElement('div');
            box.id = 'arenax-notifications';
            box.style.cssText = 'position:fixed;top:18px;right:18px;z-index:9999;display:flex;flex-direction:column;gap:10px;';
            document.body.appendChild(box);
        }
        const el = document.createElement('div');
        const colors = {
            success: 'background:rgba(83,220,147,.14);border-color:rgba(83,220,147,.4);color:#c8ffe0;',
            error: 'background:rgba(242,92,92,.14);border-color:rgba(242,92,92,.4);color:#ffc4c4;',
            info: 'background:rgba(113,168,255,.14);border-color:rgba(113,168,255,.4);color:#d6e6ff;'
        };
        el.style.cssText = `padding:12px 18px;border-radius:14px;border:1px solid;font-weight:700;font-size:13.5px;backdrop-filter:blur(12px);box-shadow:0 14px 40px rgba(0,0,0,.45);animation:toastIn .35s ease;${colors[type] || colors.info}`;
        el.textContent = message;
        box.appendChild(el);
        setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; setTimeout(() => el.remove(), 300); }, 3000);
    }

    /**
     * Full-screen ArenaX curtain used for login, sign-up and logout.
     * title/message are kept in the signature for old callers but not shown.
     * Login/sign-up: the curtain stays up while the next page loads, and that
     * page's own splash (same look) fades it out. Logout: fade, swap, fade back.
     */
    playAuthAnimation(type, title, message, callback) {
        const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        const curtain = document.createElement('div');
        curtain.className = 'ax-curtain is-hidden';
        curtain.setAttribute('role', 'status');
        curtain.setAttribute('aria-label', type === 'logout' ? 'Signing out' : 'Loading ArenaX');
        curtain.innerHTML = '<img class="ax-curtain-logo" src="assets/brand/arenax-logo.png" alt="ArenaX" width="640" height="105" /><div class="ax-curtain-bar"><i></i></div>';
        document.body.appendChild(curtain);
        requestAnimationFrame(() => requestAnimationFrame(() => curtain.classList.remove('is-hidden')));
        const done = () => { if (typeof callback === 'function') callback(); };

        if (type !== 'logout') {
            setTimeout(done, reduce ? 0 : 650);
            return;
        }
        setTimeout(() => {
            done();
            window.scrollTo(0, 0);
            curtain.classList.add('is-hidden');
            setTimeout(() => { curtain.remove(); this.showNotification('Signed out', 'info'); }, 240);
        }, reduce ? 0 : 420);
    }

    // Generic endpoints — still mocked for features not yet migrated to Netlify Functions
    async get(endpoint) {
        if (endpoint.includes('/friends/list')) {
            return {
                success: true,
                friends: [
                    { id: 101, username: 'ShadowPro', wins: 42, losses: 13, online: true },
                    { id: 102, username: 'CoinKing', wins: 31, losses: 18, online: false },
                    { id: 103, username: 'PoolMaster', wins: 67, losses: 22, online: true }
                ]
            };
        }
        if (endpoint.includes('/friends/requests')) return { success: true, requests: [] };
        if (endpoint.includes('/marketplace/orders')) {
            return {
                success: true,
                sellOrders: [
                    { id: 1, amount_ax: 500, filled_amount: 0, price_per_ax: 9.8 },
                    { id: 2, amount_ax: 250, filled_amount: 0, price_per_ax: 10.0 },
                    { id: 3, amount_ax: 1000, filled_amount: 0, price_per_ax: 10.2 }
                ],
                buyOrders: [
                    { id: 4, amount_ax: 300, filled_amount: 0, price_per_ax: 9.5 },
                    { id: 5, amount_ax: 800, filled_amount: 0, price_per_ax: 9.2 }
                ]
            };
        }
        if (endpoint.includes('/chat/')) return { success: true, messages: [] };
        return this.request('GET', endpoint);
    }

    async post(endpoint, body = {}) {
        if (endpoint.includes('/usdt/buy')) {
            const user = this.getUser();
            const ax = Number(body.amountAx || 0);
            if (user) {
                user.coins = (user.coins || user.balance || 0) + ax;
                user.balance = user.coins;
                localStorage.setItem('arenax_user', JSON.stringify(user));
                this.user = user;
            }
            return { success: true, message: `Bought ${ax} AX` };
        }
        if (endpoint.includes('/usdt/withdraw')) {
            const user = this.getUser();
            const ax = Number(body.amountAx || 0);
            if (!user || (user.coins || 0) < ax) {
                return { success: false, message: 'Insufficient AX balance' };
            }
            user.coins -= ax;
            user.balance = user.coins;
            localStorage.setItem('arenax_user', JSON.stringify(user));
            this.user = user;
            return { success: true, message: `Withdrew ${ax} AX` };
        }
        if (endpoint.includes('/friends/add')) return { success: true, message: 'Friend request sent' };
        if (endpoint.includes('/friends/accept')) return { success: true, message: 'Friend request accepted' };
        if (endpoint.includes('/marketplace/order')) return { success: true, message: 'Order placed' };
        return this.request('POST', endpoint, body);
    }
}

const api = new ArenaXAPI();
window.api = api;
