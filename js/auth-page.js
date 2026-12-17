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

  async function send(busyText, request, animation) {
    submit.disabled = true;
    submit.textContent = busyText;
    const result = await request();
    if (result.success) {
      submit.textContent = 'Done';
      api.playAuthAnimation(...animation, () => { window.location.href = 'index.html'; });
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
})();
