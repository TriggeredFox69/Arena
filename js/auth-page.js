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
  const target = isNew => isNew ? 'index.html?welcome=1' : 'index.html' + (next ? '?go=' + next : '');

  async function send(busyText, request, animation) {
    submit.disabled = true;
    submit.textContent = busyText;
    const result = await request();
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

  // ---- Continue with Google (Google Identity Services) ----
  const gWrap = document.querySelector('.auth-google');
  const gBtn = document.getElementById('googleBtn');
  const gSlot = document.getElementById('googleSlot');
  const gErr = document.getElementById('googleError');
  const mode = gWrap ? gWrap.dataset.mode : 'login';
  let clientId = null;

  async function onCredential(resp) {
    gErr.textContent = '';
    gWrap.style.opacity = '.6'; gWrap.style.pointerEvents = 'none';
    const result = await api.request('POST', '/auth/google', { credential: resp.credential, mode });
    gWrap.style.opacity = ''; gWrap.style.pointerEvents = '';
    if (result.success && result.token) {
      api.setSession(result.token, result.user);
      api.playAuthAnimation(result.created ? 'register' : 'login', '', '', () => { window.location.href = target(!!result.created); });
      return;
    }
    if (/No ArenaX account/i.test(result.message || '')) {
      gErr.innerHTML = 'No ArenaX account uses this Gmail yet. <a href="register.html' + (next ? '?next=' + next : '') + '">Sign up with Google</a> first.';
      return;
    }
    gErr.textContent = result.message === 'Network error' ? 'We could not reach ArenaX. Check your connection and try again.' : (result.message || 'Google sign-in failed. Try again.');
  }

  function renderGoogle() {
    if (!window.google || !google.accounts || !google.accounts.id) return;
    google.accounts.id.initialize({ client_id: clientId, callback: onCredential, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true });
    const width = Math.min(400, Math.max(240, Math.round(gWrap.getBoundingClientRect().width)));
    google.accounts.id.renderButton(gSlot, { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: mode === 'signup' ? 'signup_with' : 'continue_with', logo_alignment: 'center', width });
    if (gSlot.children.length) gBtn.hidden = true;
  }

  if (gWrap) {
    gBtn.addEventListener('click', () => {
      if (!clientId) { gErr.textContent = 'Google sign-in is being switched on. Use email for now.'; return; }
      if (window.google && google.accounts && google.accounts.id) google.accounts.id.prompt();
    });
    api.request('GET', '/auth/google-config').then(cfg => {
      clientId = cfg && cfg.clientId;
      if (!clientId) return;
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true; s.defer = true;
      s.onload = renderGoogle;
      document.head.appendChild(s);
    });
  }
})();
