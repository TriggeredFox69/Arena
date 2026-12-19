// Shared behaviour for login.html and register.html
(function () {
  'use strict';
  const form = document.querySelector('.auth-form');
  const errorBox = document.getElementById('authError');
  const submit = form.querySelector('.auth-submit');
  const idleText = submit.textContent;
  const value = id => document.getElementById(id).value.trim();

  const video = document.querySelector('.auth-stage video');
  if (video && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.removeAttribute('autoplay');
    video.pause();
  }

  const toggle = document.getElementById('togglePassword');
  const password = document.getElementById('password');
  toggle.addEventListener('click', () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'Hide' : 'Show';
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });

  function fail(message, id) {
    errorBox.textContent = message;
    if (id) {
      const input = document.getElementById(id);
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
  }

  form.addEventListener('input', e => {
    e.target.removeAttribute('aria-invalid');
    errorBox.textContent = '';
  });

  // Where to land after auth. New accounts get the welcome tour; logins honour ?next=section.
  const SECTIONS = ['dashboard', 'games', 'marketplace', 'wallet', 'airdrop', 'friends', 'chat', 'rooms'];
  const nextParam = new URLSearchParams(location.search).get('next');
  const next = SECTIONS.includes(nextParam) ? nextParam : '';
  const switchLink = document.getElementById('switchLink');
  if (switchLink && next) switchLink.href += '?next=' + next;
  const target = isNew => isNew ? (localStorage.setItem('arenax_lang_ask', '1'), 'index.html?welcome=1') : 'index.html' + (next ? '?go=' + next : '');

  async function send(busyText, request, animation) {
    submit.disabled = true;
    submit.textContent = busyText;
    let result;
    try { result = await request(); } catch (e) { result = { success: false, message: e.message }; }
    if (result.success) {
      submit.textContent = 'Done';
      api.playAuthAnimation(...animation, () => { window.location.href = target(form.id === 'registerForm'); });
      return;
    }
    submit.disabled = false;
    submit.textContent = idleText;
    fail(result.message === 'Network error'
      ? 'We could not reach ArenaX. Check your connection and try again.'
      : (result.message || 'Something went wrong. Try again.'));
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (submit.disabled) return;
    errorBox.textContent = '';

    if (form.id === 'loginForm') {
      if (!value('email')) return fail('Enter your email or username.', 'email');
      if (!password.value) return fail('Enter your password.', 'password');
      return send('Logging in…', () => api.login(value('email'), password.value),
        ['login', 'Welcome back', 'Opening your dashboard…']);
    }

    const username = value('username');
    if (username.length < 3 || username.length > 30) return fail('Choose a username between 3 and 30 characters.', 'username');
    if (!document.getElementById('email').checkValidity()) return fail('Enter a valid email address.', 'email');
    if (password.value.length < 6) return fail('Use at least 6 characters for your password.', 'password');
    if (!document.getElementById('terms').checked) return fail('Accept the terms to create your account.', 'terms');
    send('Creating account…', () => api.register(username, value('email'), value('phone'), password.value),
      ['register', 'Account created', 'Setting up your AX wallet…']);
  });

  // ---- Continue with Google ----
  // Our own button (Google's ready-made one redraws itself while loading and gives no
  // error when its window fails). A click opens Google's account picker; the server
  // checks the returned access token and signs the player in.
  const gWrap = document.querySelector('.auth-google');
  if (!gWrap) return;
  const gBtn = document.getElementById('googleBtn');
  const gText = gBtn.querySelector('span');
  const gIdle = gText.textContent;
  const gErr = document.getElementById('googleError');
  const mode = gWrap.dataset.mode;
  const OFFLINE = 'We could not reach ArenaX. Check your connection and try again.';
  let client = null;
  // Public web client ID, same as DEFAULT_CLIENT_ID in backend/src/controllers/googleAuth.js.
  // Kept here so the button never waits for our server: browsers block a window that
  // opens more than a few seconds after the click.
  const clientId = '579951423050-0bb05tngkbhakreej4b6v3ds7jj6vhil.apps.googleusercontent.com';
  let boxReady = false;
  let attempt = 0; // ignores a late answer from a window the player already gave up on

  function gState(busyText) {
    gBtn.disabled = !!busyText;
    gText.textContent = busyText || gIdle;
  }
  function gFail(message, info) { gState(''); gErr.classList.toggle('info', !!info); gErr.textContent = message; }

  async function onToken(resp) {
    if (!resp || resp.error || !resp.access_token) {
      return gFail(resp && resp.error === 'access_denied'
        ? 'Google did not share your email with ArenaX. Try again and choose Continue.'
        : 'Google could not finish signing you in. Try again.');
    }
    return finish({ accessToken: resp.access_token });
  }

  async function finish(proof) {
    attempt++;
    gErr.textContent = '';
    gState('Signing you in…');
    try {
      const result = await api.request('POST', '/auth/google', { ...proof, mode });
      if (result.success && result.token) {
        api.setSession(result.token, result.user);
        api.playAuthAnimation(result.created ? 'register' : 'login', '', '', () => { window.location.href = target(!!result.created); });
        return;
      }
      if (/No ArenaX account/i.test(result.message || '')) {
        gState('');
        gErr.innerHTML = 'No ArenaX account uses this Gmail yet. <a href="register.html' + (next ? '?next=' + next : '') + '">Sign up with Google</a> first.';
        return;
      }
      gFail(result.message === 'Network error' ? OFFLINE : (result.message || 'Google sign-in failed. Try again.'));
    } catch (e) {
      gFail(e.message || 'Google sign-in failed. Try again.');
    }
  }

  // Pop-ups blocked: Google's account box opens inside the page instead.
  const BLOCKED = 'Your browser blocked the Google window. Allow pop-ups for this site (icon at the right end of the address bar), then try again.';
  function openInPageBox() {
    gFail('Your browser blocked the Google window. Choose your account in the Google box on this page. No box? Allow pop-ups for this site, then try again.');
    const mine = attempt;
    try {
      if (!boxReady) {
        google.accounts.id.initialize({
          client_id: clientId, callback: r => finish({ credential: r.credential }),
          auto_select: false, cancel_on_tap_outside: false, use_fedcm_for_prompt: true
        });
        boxReady = true;
      }
      google.accounts.id.prompt(n => {
        const gone = (n.isNotDisplayed && n.isNotDisplayed()) || (n.isSkippedMoment && n.isSkippedMoment());
        if (gone && attempt === mine && !gBtn.disabled) gErr.textContent = BLOCKED;
      });
    } catch (_) { gErr.textContent = BLOCKED; }
  }

  function onPopupError(err) {
    const type = err && err.type;
    if (type === 'popup_failed_to_open') return openInPageBox();
    gFail(type === 'popup_closed' ? 'The Google window closed before you were signed in. Try again.'
      : 'Google could not open. Try again, or log in with email.');
  }

  function loadScript() {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.onload = () => (window.google && google.accounts && google.accounts.oauth2) ? resolve() : reject(new Error('google'));
      s.onerror = () => { s.remove(); reject(new Error('google')); };
      document.head.appendChild(s);
    });
  }
  async function prepare() {
    if (!(window.google && google.accounts && google.accounts.oauth2)) await loadScript();
    client = google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: 'openid email profile', prompt: 'select_account',
      callback: onToken, error_callback: onPopupError
    });
  }
  let ready = prepare();
  ready.catch(() => {}); // reported when the button is tapped
  api.request('GET', '/auth/google-config'); // only wakes the server, so signing in is quick afterwards

  gBtn.addEventListener('click', async () => {
    const clickedAt = Date.now();
    gErr.textContent = '';
    gState('Opening Google…');
    if (!client) {
      try { await ready; } catch (_) {
        try { await (ready = prepare()); } catch (e) {
          return gFail(navigator.onLine === false ? OFFLINE
            : 'Google sign-in is blocked in this browser. Turn off your ad blocker for this site, or log in with email.');
        }
      }
      // Slow connection: the click is too old to open a window now, so ask for a fresh one.
      const fresh = navigator.userActivation ? navigator.userActivation.isActive : Date.now() - clickedAt < 900;
      if (!fresh) return gFail('Google is ready now. Click the button once more.', true);
    }
    const mine = ++attempt;
    client.requestAccessToken();
    // Some browsers never report a closed window: give the button back when the player returns.
    window.addEventListener('focus', () => setTimeout(() => {
      if (attempt === mine && gBtn.disabled) gState('');
    }, 4000), { once: true });
  });
})();
