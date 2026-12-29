'use strict';
for (const button of document.querySelectorAll('button[data-video]')) {
  button.addEventListener('click', () => {
    const {video, start, end, title} = button.dataset;
    if (!/^[A-Za-z0-9_-]{11}$/.test(video)) return;
    const url = new URL(`/embed/${video}`, 'https://www.youtube-nocookie.com');
    url.searchParams.set('autoplay', '1');
    url.searchParams.set('playsinline', '1');
    url.searchParams.set('rel', '0');
    if (Number(start) > 0) url.searchParams.set('start', String(Number(start)));
    if (Number(end) > Number(start)) url.searchParams.set('end', String(Number(end)));
    const player = document.createElement('iframe');
    player.title = title;
    player.src = url.href;
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    button.replaceWith(player);
    player.focus({preventScroll:true});
  }, {once:true});
}

(() => {
  const KEY = 'hh_lang';
  const getLang = () => {
    try { return sessionStorage.getItem(KEY); } catch { return null; }
  };
  const setLang = (code) => {
    try { if (code) sessionStorage.setItem(KEY, code); } catch {}
  };

  for (const link of document.querySelectorAll('a[hreflang]')) {
    link.addEventListener('click', () => {
      const code = link.getAttribute('hreflang');
      if (code) setLang(code);
    });
  }

  const gate = document.getElementById('lang-gate');
  if (!gate) {
    if (!getLang()) setLang(document.documentElement.lang || 'en');
    return;
  }

  if (getLang() || window.location.hash) return;

  const panel = gate.querySelector('.lang-gate-panel');
  const closeBtn = gate.querySelector('.lang-gate-close');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  gate.hidden = false;
  document.documentElement.classList.add('gate-open');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      gate.classList.add('is-open');
      if (panel) panel.focus({preventScroll:true});
    });
  });

  let closing = false;
  const dismissGate = (thenUrl) => {
    if (closing) return;
    closing = true;
    gate.classList.remove('is-open');
    gate.classList.add('is-closing');
    const delay = reduced ? 0 : (thenUrl ? 160 : 220);
    window.setTimeout(() => {
      if (thenUrl) {
        window.location.href = thenUrl;
        return;
      }
      gate.hidden = true;
      gate.classList.remove('is-closing');
      document.documentElement.classList.remove('gate-open');
      closing = false;
    }, delay);
  };

  for (const card of gate.querySelectorAll('[data-choose-lang]')) {
    card.addEventListener('click', (e) => {
      e.preventDefault();
      const code = card.dataset.chooseLang;
      setLang(code);
      if (code === 'en') {
        dismissGate(null);
      } else {
        dismissGate(card.getAttribute('href'));
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      setLang('en');
      dismissGate(null);
    });
  }

  gate.addEventListener('click', (e) => {
    if (e.target === gate) {
      setLang('en');
      dismissGate(null);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !gate.hidden) {
      setLang('en');
      dismissGate(null);
    }
  });
})();
