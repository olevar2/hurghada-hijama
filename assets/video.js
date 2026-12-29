'use strict';

(() => {
  const root = document.documentElement;
  root.classList.add('js-ready');

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isRtl = root.dir === 'rtl';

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
        { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
      );
      for (const el of revealEls) io.observe(el);
    }
  }

  /* 4. Lazy YouTube video embed */
  for (const button of document.querySelectorAll('button[data-video]')) {
    button.addEventListener(
      'click',
      () => {
        const { video, title } = button.dataset;
        if (!video || !/^[A-Za-z0-9_-]{11}$/.test(video)) return;
        const url = new URL(`/embed/${video}`, 'https://www.youtube-nocookie.com');
        url.searchParams.set('autoplay', '1');
        url.searchParams.set('playsinline', '1');
        url.searchParams.set('rel', '0');
        const iframe = document.createElement('iframe');
        iframe.title = title || 'Video';
        iframe.src = url.href;
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        button.replaceWith(iframe);
        iframe.focus({ preventScroll: true });
      },
      { once: true }
    );
  }

  /* 5. Gallery category filters & fullscreen lightbox */
  const filterBtns = [...document.querySelectorAll('.filter-pill[data-filter]')];
  const galleryCards = [...document.querySelectorAll('.gallery-card[data-cat]')];

  if (filterBtns.length && galleryCards.length) {
    for (const btn of filterBtns) {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        for (const b of filterBtns) {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        }
        for (const card of galleryCards) {
          const show = filter === 'all' || card.dataset.cat === filter;
          card.hidden = !show;
          if (show) card.classList.add('is-visible');
        }
      });
    }
  }

  const lightbox = document.getElementById('lightbox');
  if (lightbox && galleryCards.length) {
    const lbImg = lightbox.querySelector('.lb-img');
    const lbTitle = lightbox.querySelector('.lb-title');
    const lbDesc = lightbox.querySelector('.lb-desc');
    const lbCount = lightbox.querySelector('.lb-count');
    const lbClose = lightbox.querySelector('.lb-close');
    const lbPrev = lightbox.querySelector('.lb-prev');
    const lbNext = lightbox.querySelector('.lb-next');

    let visibleCards = [];
    let currentIndex = 0;

    const renderLightbox = () => {
      const card = visibleCards[currentIndex];
      if (!card) return;
      const img = card.querySelector('img');
      const title = card.querySelector('h3')?.textContent || '';
      const desc = card.querySelector('.gallery-meta p')?.textContent || '';
      if (lbImg && img) {
        lbImg.src = img.getAttribute('src') || '';
        lbImg.alt = img.getAttribute('alt') || title;
      }
      if (lbTitle) lbTitle.textContent = title;
      if (lbDesc) lbDesc.textContent = desc;
      if (lbCount) lbCount.textContent = `${currentIndex + 1} / ${visibleCards.length}`;
    };

    const openLightbox = (card) => {
      visibleCards = galleryCards.filter((c) => !c.hidden);
      currentIndex = Math.max(0, visibleCards.indexOf(card));
      renderLightbox();
      lightbox.hidden = false;
      root.classList.add('gate-open');
      if (lbClose) lbClose.focus({ preventScroll: true });
    };

    const closeLightbox = () => {
      lightbox.hidden = true;
      root.classList.remove('gate-open');
    };

    const stepLightbox = (delta) => {
      if (!visibleCards.length) return;
      currentIndex = (currentIndex + delta + visibleCards.length) % visibleCards.length;
      renderLightbox();
    };

    for (const card of galleryCards) {
      const trigger = card.querySelector('.gallery-trigger');
      if (trigger) trigger.addEventListener('click', () => openLightbox(card));
    }
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
    if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(isRtl ? 1 : -1);
      if (e.key === 'ArrowRight') stepLightbox(isRtl ? -1 : 1);
    });
  }

  /* 6. Language persistence and translucent entry gate */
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
