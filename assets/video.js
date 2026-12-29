'use strict';

(() => {
  const root = document.documentElement;
  root.classList.add('js-ready');

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Sticky header scroll shadow */
  const head = document.querySelector('.head');
  if (head) {
    const syncHead = () => head.classList.toggle('is-scrolled', window.scrollY > 14);
    syncHead();
    window.addEventListener('scroll', syncHead, { passive: true });
  }

  /* 2. Close language dropdown on outside click or Escape */
  const langDetails = document.querySelector('details.language');
  if (langDetails) {
    document.addEventListener('click', (e) => {
      if (langDetails.open && !langDetails.contains(e.target)) {
        langDetails.open = false;
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && langDetails.open) {
        langDetails.open = false;
      }
    });
  }

  /* 3. Scroll reveal observer */
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length > 0) {
    if (reduced || !('IntersectionObserver' in window)) {
      for (const el of revealEls) el.classList.add('is-visible');
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
      );
      for (const el of revealEls) io.observe(el);
    }
  }

  /* 4. Language persistence and translucent entry gate */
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
    if (!getLang()) setLang(root.lang || 'en');
    return;
  }

  const panel = gate.querySelector('.lang-gate-panel');
  const closeBtn = gate.querySelector('.lang-gate-close');
  let closing = false;

  const openGate = () => {
    gate.hidden = false;
    root.classList.add('gate-open');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        gate.classList.add('is-open');
        if (panel) panel.focus({ preventScroll: true });
      });
    });
  };

  const dismissGate = (thenUrl) => {
    if (closing) return;
    closing = true;
    gate.classList.remove('is-open');
    gate.classList.add('is-closing');
    const delay = reduced ? 0 : (thenUrl ? 170 : 220);
    window.setTimeout(() => {
      if (thenUrl) {
        window.location.href = thenUrl;
        return;
      }
      gate.hidden = true;
      gate.classList.remove('is-closing');
      root.classList.remove('gate-open');
      closing = false;
    }, delay);
  };

  if (!getLang() && !window.location.hash) {
    openGate();
  }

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
