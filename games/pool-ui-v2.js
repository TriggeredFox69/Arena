(() => {
  'use strict';

  function initPoolModeUI() {
    const sheet = document.getElementById('aiDifficultySheet');
    const back = document.getElementById('aiDifficultyBack');
    const start = document.getElementById('aiDifficultyStart');
    const select = document.getElementById('aiDifficulty');
    const modeCard = document.querySelector('.mode-card');
    if (!sheet || !back || !start || !select || !modeCard) return;

    const openSheet = card => {
      sheet.classList.remove('hidden');
      modeCard.classList.add('ai-step-open');
      card?.setAttribute('aria-expanded', 'true');
      window.setTimeout(() => back.focus(), 40);
    };
    const closeSheet = () => {
      sheet.classList.add('hidden');
      modeCard.classList.remove('ai-step-open');
      document.querySelector('.mode-btn[data-mode="ai"]')?.setAttribute('aria-expanded', 'false');
      document.querySelector('.mode-btn[data-mode="ai"]')?.focus();
    };

    document.addEventListener('click', event => {
      const aiCard = event.target.closest('.mode-btn[data-mode="ai"]');
      if (!aiCard || !document.getElementById('gameBoard')?.classList.contains('hidden')) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      openSheet(aiCard);
    }, true);

    back.addEventListener('click', closeSheet);
    start.addEventListener('click', () => {
      if (!window.gameCommon || !window.game) return;
      const difficulty = select.value || 'medium';
      start.disabled = true;
      window.gameCommon.startWithWager(() => {
        sheet.classList.add('hidden');
        modeCard.classList.remove('ai-step-open');
        start.disabled = false;
        window.game.startGame('ai', difficulty);
      });
      window.setTimeout(() => { start.disabled = false; }, 600);
    });
    sheet.addEventListener('keydown', event => { if (event.key === 'Escape') closeSheet(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPoolModeUI, { once: true });
  else initPoolModeUI();
})();
