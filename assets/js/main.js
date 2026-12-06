/* Вен-строй — интерактив и анимации */
(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Появление элементов ---------- */
  const revealItems = $$('[data-reveal]');

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-in'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const revealed = entry.target.matches('[data-reveal]')
            ? [entry.target]
            : $$('[data-reveal]', entry.target);
          revealed.forEach((el) => el.classList.add('is-in'));
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }
    );
    revealItems.forEach((el) => {
      // Маскированные строки скрыты обрезкой родителя — наблюдаем за родителем.
      const target = el.dataset.reveal === 'mask' ? el.parentElement || el : el;
      revealObserver.observe(target);
    });
  }

  /* ---------- Шапка, прогресс, параллакс ---------- */
  const header = $('#header');
  const progressBar = $('#progressBar');
  const heroImg = $('.hero__photo img');
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(y / docHeight, 1) : 0;

    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
    if (header) header.classList.toggle('is-scrolled', y > 24);

    if (heroImg && !prefersReduced && y < window.innerHeight) {
      heroImg.style.setProperty('--py', `${(y * 0.06).toFixed(1)}px`);
    }
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  /* ---------- Активная секция ---------- */
  const sections = $$('main section[id]');
  const navLinks = $$('.nav__link');
  const legendRows = $$('.legend__row');

  function setActive(id) {
    navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`));
    legendRows.forEach((row) => row.classList.toggle('is-active', row.getAttribute('href') === `#${id}`));
  }

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          setActive(id);
          const tag = $('.tag', entry.target);
          if (tag) tag.classList.add('is-live');
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );
    sections.forEach((sec) => sectionObserver.observe(sec));
  }

  /* ---------- Счётчики ---------- */
  const counters = $$('.counter');

  function runCounter(el) {
    const target = parseFloat(el.dataset.to || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const duration = 1500;
    const start = performance.now();

    function frame(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = target * eased;
      el.textContent = decimals ? value.toFixed(decimals) : String(Math.round(value));
      if (t < 1) requestAnimationFrame(frame);
      else el.textContent = decimals ? target.toFixed(decimals) : String(target);
    }
    requestAnimationFrame(frame);
  }

  if (!prefersReduced && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((c) => counterObserver.observe(c));
  } else {
    counters.forEach((c) => {
      const decimals = parseInt(c.dataset.decimals || '0', 10);
      c.textContent = decimals ? parseFloat(c.dataset.to).toFixed(decimals) : c.dataset.to;
    });
  }

  /* ---------- Мобильное меню ---------- */
  const burger = $('#burger');
  const mobileMenu = $('#mobileMenu');

  function closeMenu() {
    if (!burger || !mobileMenu) return;
    burger.setAttribute('aria-expanded', 'false');
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      mobileMenu.classList.toggle('is-open', !open);
      mobileMenu.setAttribute('aria-hidden', String(open));
      document.body.style.overflow = open ? '' : 'hidden';
    });
    $$('a', mobileMenu).forEach((link) => link.addEventListener('click', closeMenu));
  }

  /* ---------- Портфолио: фильтр ---------- */
  const filters = $$('.filter');
  const shots = $$('.shot');

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filter;
      filters.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      shots.forEach((shot) => shot.classList.add('is-out'));

      window.setTimeout(() => {
        shots.forEach((shot) => {
          const match = cat === 'all' || shot.dataset.cat === cat;
          shot.classList.toggle('is-hidden', !match);
          shot.classList.remove('is-out');
        });
      }, 240);
    });
  });

  /* ---------- Лайтбокс ---------- */
  const lightbox = $('#lightbox');
  const lbImage = $('#lbImage');
  const lbCaption = $('#lbCaption');
  const lbCount = $('#lbCount');
  const lbClose = $('#lbClose');
  const lbPrev = $('#lbPrev');
  const lbNext = $('#lbNext');
  let lbIndex = 0;
  let lbTrigger = null;

  const visibleShots = () => shots.filter((s) => !s.classList.contains('is-hidden'));

  function renderLightbox() {
    const list = visibleShots();
    if (!list.length) return;
    const shot = list[lbIndex];
    lbImage.src = shot.dataset.full;
    lbImage.alt = shot.dataset.caption || '';
    lbCaption.textContent = shot.dataset.caption || '';
    lbCount.textContent = `${lbIndex + 1} / ${list.length}`;
  }

  function openLightbox(shot) {
    const list = visibleShots();
    lbIndex = Math.max(list.indexOf(shot), 0);
    lbTrigger = shot;
    renderLightbox();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lbTrigger) lbTrigger.focus();
  }

  function stepLightbox(dir) {
    const list = visibleShots();
    if (!list.length) return;
    lbIndex = (lbIndex + dir + list.length) % list.length;
    renderLightbox();
  }

  shots.forEach((shot) => shot.addEventListener('click', () => openLightbox(shot)));
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (lightbox && lightbox.classList.contains('is-open')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
      return;
    }
    if (e.key === 'Escape') closeMenu();
  });

  /* ---------- Прайс: вкладки ---------- */
  const priceTabs = $$('.price-tab');
  const priceLists = $$('.price-list');

  priceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.tab;
      priceTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      priceLists.forEach((list) => {
        const active = list.dataset.panel === key;
        list.hidden = !active;
        if (active) {
          $$('li', list).forEach((li, i) => li.style.setProperty('--row', i));
        }
      });
    });
  });

  /* ---------- Карусель отзывов ---------- */
  const track = $('#revTrack');
  const prevBtn = $('#revPrev');
  const nextBtn = $('#revNext');
  const carousel = $('#carousel');

  if (track && prevBtn && nextBtn) {
    const cards = $$('.review', track);
    let index = 0;
    let autoplay = null;

    const stepSize = () => {
      if (!cards.length) return 0;
      const cardWidth = cards[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      return cardWidth + gap;
    };

    const maxIndex = () => {
      const step = stepSize();
      if (!step) return 0;
      const visible = Math.max(1, Math.round(track.parentElement.clientWidth / step));
      return Math.max(0, cards.length - visible);
    };

    function update() {
      index = Math.max(0, Math.min(index, maxIndex()));
      track.style.transform = `translate3d(${-index * stepSize()}px, 0, 0)`;
      prevBtn.disabled = index === 0;
      nextBtn.disabled = index >= maxIndex();
    }

    function go(dir) {
      index += dir;
      update();
    }

    prevBtn.addEventListener('click', () => go(-1));
    nextBtn.addEventListener('click', () => go(1));

    let startX = 0;
    let dragging = false;

    track.addEventListener('pointerdown', (e) => {
      dragging = true;
      startX = e.clientX;
      track.style.transition = 'none';
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const delta = e.clientX - startX;
      track.style.transform = `translate3d(${-index * stepSize() + delta}px, 0, 0)`;
    });
    window.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      track.style.transition = '';
      const delta = e.clientX - startX;
      if (Math.abs(delta) > 60) index += delta < 0 ? 1 : -1;
      update();
    });

    function startAutoplay() {
      if (prefersReduced) return;
      stopAutoplay();
      autoplay = window.setInterval(() => {
        index = index >= maxIndex() ? 0 : index + 1;
        update();
      }, 6000);
    }

    function stopAutoplay() {
      if (autoplay) window.clearInterval(autoplay);
      autoplay = null;
    }

    if (carousel) {
      carousel.addEventListener('pointerenter', stopAutoplay);
      carousel.addEventListener('pointerleave', startAutoplay);
      carousel.addEventListener('focusin', stopAutoplay);
      carousel.addEventListener('focusout', startAutoplay);
    }

    window.addEventListener('resize', update);
    update();
    startAutoplay();
  }
})();
