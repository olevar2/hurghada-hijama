'use strict';

(() => {
  const root = document.documentElement;
  root.classList.add('js-ready');

  const reduced = false; // Keep pop-in and hero motion active regardless of Windows MinAnimate setting
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isRtl = root.dir === 'rtl';

  /* 1. Sticky header shadow, reading progress ribbon & back-to-top button */
  const head = document.querySelector('.head');
  const progressBar = document.querySelector('.scroll-progress');
  const toTopBtn = document.querySelector('.to-top');

  if (toTopBtn) {
    toTopBtn.hidden = false;
    toTopBtn.setAttribute('aria-hidden', 'true');
    toTopBtn.tabIndex = -1;
    toTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  const syncScrollChrome = () => {
    const y = window.scrollY || 0;
    if (head) head.classList.toggle('is-scrolled', y > 14);
    if (progressBar) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.setProperty('--scroll-p', Math.min(1, Math.max(0, y / max)).toFixed(4));
    }
    if (toTopBtn) {
      const show = y > 480;
      toTopBtn.classList.toggle('is-visible', show);
      toTopBtn.setAttribute('aria-hidden', show ? 'false' : 'true');
      toTopBtn.tabIndex = show ? 0 : -1;
    }
    syncReveals();
  };
  let syncReveals = () => {};
  syncScrollChrome();
  window.addEventListener('scroll', syncScrollChrome, { passive: true });
  window.addEventListener('resize', syncScrollChrome, { passive: true });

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

  /* 3. Cinema-grade hero slideshow (stacked zero-dip dissolve + Ken Burns + dots + swipe) */
  const hero = document.querySelector('.hero');
  const heroSlides = [...document.querySelectorAll('.hero-slides .slide')];
  const heroDots = [...document.querySelectorAll('.hero-dot[data-slide]')];
  let startHeroTimer = () => {};
  let triggerHeroEntrance = () => {};

  if (hero) {
    triggerHeroEntrance = () => {
      if (hero.classList.contains('is-entered')) return;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => hero.classList.add('is-entered'));
      });
    };
  }

  if (heroSlides.length > 1) {
    const SLIDE_MS = 3200;
    const FADE_MS = 1200;
    let current = 0;
    let timer = null;
    let cleanupTimer = null;

    const restartDotAnim = (dot) => {
      const span = dot && dot.querySelector('span');
      if (!span || reduced) return;
      span.style.animation = 'none';
      void span.offsetWidth;
      span.style.animation = '';
    };

    const syncDots = (index) => {
      heroDots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle('is-active', active);
        if (active) {
          dot.setAttribute('aria-current', 'true');
          restartDotAnim(dot);
        } else {
          dot.removeAttribute('aria-current');
        }
      });
    };

    const goToSlide = (rawIndex) => {
      const next = (rawIndex + heroSlides.length) % heroSlides.length;
      if (next === current) {
        syncDots(next);
        return;
      }
      const prevEl = heroSlides[current];
      const nextEl = heroSlides[next];

      if (cleanupTimer) {
        window.clearTimeout(cleanupTimer);
        cleanupTimer = null;
      }
      for (const s of heroSlides) {
        if (s !== prevEl && s !== nextEl) {
          s.classList.remove('is-prev', 'is-active', 'is-kb');
        }
      }

      prevEl.classList.remove('is-active');
      prevEl.classList.add('is-prev');

      nextEl.classList.remove('is-prev', 'is-kb');
      if (!reduced) {
        void nextEl.offsetWidth;
        nextEl.classList.add('is-kb');
      }
      nextEl.classList.add('is-active');

      current = next;
      syncDots(current);

      cleanupTimer = window.setTimeout(() => {
        if (!prevEl.classList.contains('is-active')) {
          prevEl.classList.remove('is-prev', 'is-kb');
        }
      }, reduced ? 240 : FADE_MS + 120);
    };

    const stopTimer = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    startHeroTimer = () => {
      stopTimer();
      if (document.hidden || root.classList.contains('gate-open')) return;
      timer = window.setInterval(() => goToSlide(current + 1), SLIDE_MS);
    };

    // Seed initial slide motion immediately
    if (!reduced) heroSlides[0].classList.add('is-kb');
    syncDots(0);

    for (const dot of heroDots) {
      dot.addEventListener('click', () => {
        const idx = Number(dot.dataset.slide);
        if (!Number.isFinite(idx)) return;
        goToSlide(idx);
        startHeroTimer();
      });
    }

    // Touch / pointer swipe across hero
    if (hero) {
      let downX = 0;
      let downY = 0;
      let tracking = false;
      hero.addEventListener('pointerdown', (e) => {
        if (e.target.closest('a, button')) return;
        downX = e.clientX;
        downY = e.clientY;
        tracking = true;
      });
      hero.addEventListener('pointerup', (e) => {
        if (!tracking) return;
        tracking = false;
        const dx = e.clientX - downX;
        const dy = e.clientY - downY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          const forward = isRtl ? dx > 0 : dx < 0;
          goToSlide(current + (forward ? 1 : -1));
          startHeroTimer();
        }
      });
      hero.addEventListener('pointercancel', () => { tracking = false; });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTimer();
      else startHeroTimer();
    });
  }

  /* 4. Choreographed scroll pop-in observer + stagger wave + replay on scroll */
  const staggerGroups = '.trust-bar, .benefits-grid, .svc-pills, .steps-grid, .video-grid, .gallery-teaser-grid, .timing-cards, .faq-list, .gallery-grid, .footer-grid';
  for (const group of document.querySelectorAll(staggerGroups)) {
    const items = group.querySelectorAll(':scope > .reveal');
    items.forEach((el, i) => {
      el.style.setProperty('--stagger', `${Math.min(i, 6) * 85}ms`);
    });
  }

  const pageHeroWrap = document.querySelector('.page-hero .wrap');
  const revealEls = [...document.querySelectorAll('.reveal')];
  const settleTimers = new WeakMap();

  const clearSettleTimer = (el) => {
    const tid = settleTimers.get(el);
    if (tid) {
      window.clearTimeout(tid);
      settleTimers.delete(el);
    }
  };

  const markVisible = (el) => {
    if (el.classList.contains('is-visible')) return;
    clearSettleTimer(el);
    el.classList.add('is-visible');
    const tid = window.setTimeout(() => {
      el.classList.add('is-settled');
      settleTimers.delete(el);
    }, 940);
    settleTimers.set(el, tid);
  };

  const resetReveal = (el) => {
    if (el === pageHeroWrap) return;
    clearSettleTimer(el);
    el.classList.remove('is-visible', 'is-settled');
  };

  if (revealEls.length > 0) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              markVisible(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -10% 0px' }
      );
      for (const el of revealEls) {
        if (el !== pageHeroWrap) io.observe(el);
      }
    }

    syncReveals = () => {
      const vh = window.innerHeight || 800;
      for (const el of revealEls) {
        if (el === pageHeroWrap || el.hidden) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.bottom <= 0 || (r.top <= vh * 0.90 && r.bottom > 0)) {
          markVisible(el);
        } else if (r.top > vh + 80) {
          resetReveal(el);
        }
      }
    };
    syncReveals();
  }

  // Trigger page-hero heading entrance immediately on gallery pages
  if (pageHeroWrap) {
    requestAnimationFrame(() => requestAnimationFrame(() => markVisible(pageHeroWrap)));
  }

  /* 5. Active section & service pill scroll-spy */
  const navAnchors = [...document.querySelectorAll('.nav-full a[href^="#"]')];
  if (navAnchors.length && 'IntersectionObserver' in window) {
    const navMap = new Map();
    for (const a of navAnchors) {
      const id = a.getAttribute('href').slice(1);
      const sec = id && document.getElementById(id);
      if (sec) navMap.set(sec, a);
    }
    if (navMap.size) {
      const navSpy = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            for (const a of navAnchors) a.classList.remove('is-active');
            const match = navMap.get(entry.target);
            if (match) match.classList.add('is-active');
          }
        },
        { rootMargin: '-32% 0px -55% 0px', threshold: 0 }
      );
      for (const sec of navMap.keys()) navSpy.observe(sec);
    }
  }

  const svcPills = [...document.querySelectorAll('.svc-pill[href^="#service-"]')];
  if (svcPills.length && 'IntersectionObserver' in window) {
    const pillMap = new Map();
    for (const pill of svcPills) {
      const id = pill.getAttribute('href').slice(1);
      const card = id && document.getElementById(id);
      if (card) pillMap.set(card, pill);
    }
    if (pillMap.size) {
      const pillSpy = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            for (const p of svcPills) p.classList.remove('is-active');
            const match = pillMap.get(entry.target);
            if (match) match.classList.add('is-active');
          }
        },
        { rootMargin: '-35% 0px -48% 0px', threshold: 0 }
      );
      for (const card of pillMap.keys()) pillSpy.observe(card);
    }
  }

  /* 6. Silky lerp-smoothed scroll parallax (zero idle CPU) */
  const parallaxItems = [...document.querySelectorAll('[data-parallax]')].map((el) => ({
    el,
    type: el.dataset.parallax,
    cur: 0,
    target: 0,
    fadeCur: 1,
    fadeTarget: 1,
  }));

  if (parallaxItems.length && !reduced) {
    let rafId = null;

    const computeTargets = () => {
      const vh = window.innerHeight || 800;
      const sy = window.scrollY || 0;
      for (const item of parallaxItems) {
        if (item.type === 'hero') {
          item.target = Math.min(sy * 0.12, 56);
        } else if (item.type === 'hero-copy') {
          item.target = Math.max(-sy * 0.08, -32);
          item.fadeTarget = Math.max(0.52, Math.min(1, 1 - sy / (vh * 0.95)));
        } else if (item.type === 'heading') {
          const r = item.el.getBoundingClientRect();
          const progress = Math.max(-1, Math.min(1, (r.top + r.height * 0.5 - vh * 0.5) / (vh * 0.85)));
          item.target = progress * 14;
        } else if (item.type === 'media') {
          const parent = item.el.parentElement || item.el;
          const r = parent.getBoundingClientRect();
          const amp = Math.min(18, r.height * 0.042);
          const progress = Math.max(-1, Math.min(1, (r.top + r.height * 0.5 - vh * 0.5) / (vh * 0.85)));
          item.target = progress * -amp;
        }
      }
    };

    const tick = () => {
      let moving = false;
      for (const item of parallaxItems) {
        const diff = item.target - item.cur;
        if (Math.abs(diff) > 0.12) {
          item.cur += diff * 0.14;
          moving = true;
        } else {
          item.cur = item.target;
        }
        item.el.style.setProperty('--py', `${item.cur.toFixed(2)}px`);

        if (item.type === 'hero-copy') {
          const fdiff = item.fadeTarget - item.fadeCur;
          if (Math.abs(fdiff) > 0.005) {
            item.fadeCur += fdiff * 0.16;
            moving = true;
          } else {
            item.fadeCur = item.fadeTarget;
          }
          item.el.style.setProperty('--hero-fade', item.fadeCur.toFixed(3));
        }
      }
      rafId = moving ? requestAnimationFrame(tick) : null;
    };

    const requestParallax = () => {
      computeTargets();
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    requestParallax();
    window.addEventListener('scroll', requestParallax, { passive: true });
    window.addEventListener('resize', requestParallax, { passive: true });
  }

  /* 7. Pointer-follow warm gold glow on desktop cards */
  if (finePointer && !reduced) {
    const glowCards = document.querySelectorAll('.benefit-card, .step-card, .video-card, .timing-card, .cta-card, .gallery-card');
    for (const card of glowCards) {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
      }, { passive: true });
    }
  }

  /* 8. Smooth interruptible FAQ accordions */
  if (!reduced && typeof Element.prototype.animate === 'function') {
    const faqEase = 'cubic-bezier(.22, 1, .36, 1)';
    for (const details of document.querySelectorAll('.faq-list details')) {
      const summary = details.querySelector('summary');
      const panel = details.querySelector('.faq-panel');
      if (!summary || !panel) continue;
      let anim = null;

      summary.addEventListener('click', (e) => {
        e.preventDefault();
        if (anim) {
          anim.cancel();
          anim = null;
        }
        if (details.open) {
          const startH = panel.offsetHeight;
          anim = panel.animate(
            [
              { height: `${startH}px`, opacity: 1 },
              { height: '0px', opacity: 0 },
            ],
            { duration: 260, easing: faqEase }
          );
          anim.onfinish = () => {
            details.open = false;
            panel.style.height = '';
            anim = null;
          };
        } else {
          details.open = true;
          const endH = panel.scrollHeight;
          anim = panel.animate(
            [
              { height: '0px', opacity: 0 },
              { height: `${endH}px`, opacity: 1 },
            ],
            { duration: 320, easing: faqEase }
          );
          anim.onfinish = () => {
            panel.style.height = '';
            anim = null;
          };
        }
      });
    }
  }

  /* 9. Lazy YouTube video embed */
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

  /* 10. Animated gallery category filters & swipeable lightbox */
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
        let shownIndex = 0;
        for (const card of galleryCards) {
          const show = filter === 'all' || card.dataset.cat === filter;
          card.hidden = !show;
          card.classList.remove('is-filtering-in');
          if (show) {
            card.classList.add('is-visible', 'is-settled');
            if (!reduced) {
              card.style.setProperty('--filter-delay', `${Math.min(shownIndex, 8) * 35}ms`);
              void card.offsetWidth;
              card.classList.add('is-filtering-in');
            }
            shownIndex += 1;
          }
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
    let lbClosing = false;

    const applyLightboxContent = () => {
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
      if (lbClosing) return;
      visibleCards = galleryCards.filter((c) => !c.hidden);
      currentIndex = Math.max(0, visibleCards.indexOf(card));
      applyLightboxContent();
      lightbox.hidden = false;
      root.classList.add('gate-open');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          lightbox.classList.add('is-open');
          if (lbClose) lbClose.focus({ preventScroll: true });
        });
      });
    };

    const closeLightbox = () => {
      if (lightbox.hidden || lbClosing) return;
      lbClosing = true;
      lightbox.classList.remove('is-open');
      lightbox.classList.add('is-closing');
      window.setTimeout(() => {
        lightbox.hidden = true;
        lightbox.classList.remove('is-closing');
        root.classList.remove('gate-open');
        lbClosing = false;
      }, reduced ? 0 : 230);
    };

    const stepLightbox = (delta) => {
      if (!visibleCards.length) return;
      currentIndex = (currentIndex + delta + visibleCards.length) % visibleCards.length;
      if (reduced || !lbImg) {
        applyLightboxContent();
        return;
      }
      lbImg.classList.add('is-swapping');
      window.setTimeout(() => {
        applyLightboxContent();
        lbImg.classList.remove('is-swapping');
      }, 140);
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

    // Swipe left/right inside Lightbox
    let lbDownX = 0;
    let lbDownY = 0;
    let lbTracking = false;
    lightbox.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      lbDownX = e.clientX;
      lbDownY = e.clientY;
      lbTracking = true;
    });
    lightbox.addEventListener('pointerup', (e) => {
      if (!lbTracking) return;
      lbTracking = false;
      const dx = e.clientX - lbDownX;
      const dy = e.clientY - lbDownY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const next = isRtl ? dx > 0 : dx < 0;
        stepLightbox(next ? 1 : -1);
      }
    });
  }

  /* 11. Language persistence and translucent entry gate */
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
    triggerHeroEntrance();
    startHeroTimer();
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
      triggerHeroEntrance();
      startHeroTimer();
    }, delay);
  };

  if (!getLang() && !window.location.hash) {
    openGate();
  } else {
    triggerHeroEntrance();
    startHeroTimer();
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
