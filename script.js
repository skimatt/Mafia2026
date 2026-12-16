(() => {
  'use strict';

  const PHOTO_LIST = [
    'assets/photos/photo-01.webp',
    'assets/photos/photo-02.webp',
    'assets/photos/photo-03.webp',
    'assets/photos/photo-04.webp',
    'assets/photos/photo-05.webp',
    'assets/photos/photo-06.webp',
    'assets/photos/photo-07.webp',
    'assets/photos/photo-08.webp',
    'assets/photos/photo-09.webp',
    'assets/photos/photo-10.webp',
    'assets/photos/photo-11.webp',
    'assets/photos/photo-12.webp',
    'assets/photos/photo-13.webp',
    'assets/photos/photo-14.webp',
    'assets/photos/photo-15.webp',
    'assets/photos/photo-16.webp',
    'assets/photos/photo-17.webp',
    'assets/photos/photo-18.webp',
    'assets/photos/photo-19.webp',
    'assets/photos/photo-20.webp',
    'assets/photos/photo-21.webp',
    'assets/photos/photo-22.webp',
    'assets/photos/photo-23.webp',
    'assets/photos/photo-24.webp',
    'assets/photos/photo-25.webp',
    'assets/photos/photo-26.webp',
    'assets/photos/photo-27.webp',
    'assets/photos/photo-28.webp',
    'assets/photos/photo-29.webp',
    'assets/photos/photo-30.webp',
    'assets/photos/photo-31.webp',
    'assets/photos/photo-32.webp',
    'assets/photos/photo-33.webp',
    'assets/photos/photo-34.webp',
    'assets/photos/photo-35.webp',
    'assets/photos/photo-36.webp',
    'assets/photos/photo-37.webp',
    'assets/photos/photo-38.webp',
    'assets/photos/photo-39.webp',
    'assets/photos/photo-40.webp',
    'assets/photos/photo-41.webp',
    'assets/photos/photo-42.webp',
    'assets/photos/photo-43.webp',
    'assets/photos/photo-44.webp',
    'assets/photos/photo-45.webp',
    'assets/photos/photo-46.webp',
    'assets/photos/photo-47.webp',
    'assets/photos/photo-48.webp',
  ];

  // Deadline: Rabu, 16 Desember 2026 pukul 20:00:00 WIB (+07:00)
  const DEADLINE_MS = new Date('2026-12-16T20:00:00+07:00').getTime();
  const EXT_START_MS = new Date('2026-12-15T00:00:00+07:00').getTime();
  const BANK_REKENING = '7262577184';

  const modalEl = document.getElementById('lightbox-modal');
  const modalImgEl = document.getElementById('modal-img');
  const modalCaptionEl = document.getElementById('modal-caption');
  const modalCounterEl = document.getElementById('modal-counter');
  const modalPrevBtn = document.getElementById('modal-prev-btn');
  const modalNextBtn = document.getElementById('modal-next-btn');
  const toastEl = document.getElementById('toast');

  let toastTimer = null;
  let activeGalleryIndex = -1;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  function openModal(src, altText, caption, galleryIndex = -1) {
    if (!modalEl || !modalImgEl || !modalCaptionEl) return;
    activeGalleryIndex = galleryIndex;

    const isGallery = galleryIndex >= 0;
    if (modalPrevBtn) modalPrevBtn.hidden = !isGallery;
    if (modalNextBtn) modalNextBtn.hidden = !isGallery;
    if (modalCounterEl) {
      modalCounterEl.hidden = !isGallery;
      if (isGallery) {
        modalCounterEl.textContent = `Foto ${String(galleryIndex + 1).padStart(2, '0')} / ${PHOTO_LIST.length}`;
      }
    }

    modalImgEl.src = src;
    modalImgEl.alt = altText;
    modalCaptionEl.textContent = caption;
    modalEl.hidden = false;
  }

  function showGalleryPhoto(index) {
    const total = PHOTO_LIST.length;
    const norm = ((index % total) + total) % total;
    const src = PHOTO_LIST[norm];
    const numStr = String(norm + 1).padStart(2, '0');
    openModal(
      src,
      `Dokumentasi Yel-Yel FIKOM Almuslim #${numStr}`,
      `Momen Kebersamaan & Yel-Yel FIKOM Almuslim (#${numStr})`,
      norm
    );
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    activeGalleryIndex = -1;
    if (modalImgEl) modalImgEl.src = '';
  }

  function setPeekMode(enabled) {
    document.body.classList.toggle('peek-mode', enabled);
    window.dispatchEvent(new CustomEvent('mafia:peekchange', { detail: { enabled } }));
  }

  function buildTrackSequence(items, minCount = 8) {
    const base = items.slice(0, minCount);
    while (base.length < minCount) {
      base.push(...items);
    }
    return [...base.slice(0, minCount), ...base.slice(0, minCount)];
  }

  function initFilmWall() {
    const trackIds = ['track-1', 'track-2', 'track-3', 'track-4'];
    const buckets = [[], [], [], []];

    PHOTO_LIST.forEach((src, index) => {
      buckets[index % 4].push({ src, num: index + 1, idx: index });
    });

    trackIds.forEach((id, rowIdx) => {
      const track = document.getElementById(id);
      if (!track) return;

      const offset = (rowIdx * 3) % buckets[rowIdx].length;
      const rotated = [
        ...buckets[rowIdx].slice(offset),
        ...buckets[rowIdx].slice(0, offset),
      ];
      // Keep 8 unique + 8 duplicated = 16 frames (< 3400px width) for mobile GPU safety
      const sequence = buildTrackSequence(rotated, 8);
      const frag = document.createDocumentFragment();

      sequence.forEach((item) => {
        const frame = document.createElement('div');
        frame.className = 'film-frame';

        const img = document.createElement('img');
        img.src = item.src;
        img.alt = `Dokumentasi Yel-Yel FIKOM Almuslim #${String(item.num).padStart(2, '0')}`;
        img.decoding = 'async';
        img.loading = 'eager';
        if ('fetchPriority' in img) {
          img.fetchPriority = 'low';
        }

        const markLoaded = () => img.classList.add('is-loaded');
        if (img.complete && img.naturalWidth > 0) {
          markLoaded();
        } else {
          img.addEventListener('load', markLoaded, { once: true });
        }

        img.addEventListener('error', () => {
          if (img.dataset.retried) return;
          img.dataset.retried = '1';
          setTimeout(() => {
            img.src = `${item.src}?retry=1`;
          }, 700);
        });

        const tag = document.createElement('span');
        tag.className = 'film-frame__tag';
        tag.textContent = `FIKOM • #${String(item.num).padStart(2, '0')}`;

        frame.appendChild(img);
        frame.appendChild(tag);

        frame.addEventListener('click', () => {
          if (!document.body.classList.contains('peek-mode')) return;
          showGalleryPhoto(item.idx);
        });

        frag.appendChild(frame);
      });

      track.appendChild(frag);
    });
  }

  function pad2(num) {
    return String(Math.max(0, num)).padStart(2, '0');
  }

  function triggerPop(el, newVal) {
    if (!el || el.textContent === newVal) return;
    el.textContent = newVal;
    el.classList.remove('tick-pop');
    void el.offsetWidth;
    el.classList.add('tick-pop');
  }

  function formatRemainingSummary(totalSec) {
    const totalHours = Math.floor(totalSec / 3600);
    const remMins = Math.floor((totalSec % 3600) / 60);
    const remSecs = totalSec % 60;
    if (totalHours >= 1) {
      return `${totalHours} jam ${remMins} menit lagi`;
    }
    return `${remMins} menit ${remSecs} detik lagi`;
  }

  function initCountdown() {
    const boxEl = document.getElementById('countdown-box');
    const daysEl = document.getElementById('cd-days');
    const hoursEl = document.getElementById('cd-hours');
    const minutesEl = document.getElementById('cd-minutes');
    const secondsEl = document.getElementById('cd-seconds');
    const fillEl = document.getElementById('urgency-fill');
    const summaryEl = document.getElementById('remaining-summary');
    const statusEl = document.getElementById('countdown-status');
    const closedBannerEl = document.getElementById('closed-banner');
    const ctaEl = document.getElementById('cta-register');
    const ctaLabelEl = document.getElementById('cta-label');
    const ctaSubEl = document.getElementById('cta-sub');

    if (!boxEl || !daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    function tick() {
      const now = Date.now();
      const remaining = DEADLINE_MS - now;

      if (remaining <= 0) {
        triggerPop(daysEl, '00');
        triggerPop(hoursEl, '00');
        triggerPop(minutesEl, '00');
        triggerPop(secondsEl, '00');
        if (fillEl) fillEl.style.width = '0%';
        if (summaryEl) summaryEl.textContent = 'Waktu habis';
        if (statusEl) statusEl.hidden = true;
        if (closedBannerEl) closedBannerEl.hidden = false;
        boxEl.classList.add('critical-urgency');
        if (ctaEl) ctaEl.classList.add('cta-primary--closed');
        if (ctaLabelEl) ctaLabelEl.textContent = 'CEK STATUS GOOGLE FORM';
        if (ctaSubEl) ctaSubEl.hidden = true;
        return false;
      }

      const totalSec = Math.floor(remaining / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;

      triggerPop(daysEl, pad2(days));
      triggerPop(hoursEl, pad2(hours));
      triggerPop(minutesEl, pad2(minutes));
      triggerPop(secondsEl, pad2(seconds));

      if (summaryEl) {
        summaryEl.textContent = formatRemainingSummary(totalSec);
      }

      // Fuse bar drains smoothly from 100% -> 0% as deadline approaches
      if (fillEl) {
        const windowTotal = Math.max(1, DEADLINE_MS - EXT_START_MS);
        const remRatio = Math.max(0.02, Math.min(1, remaining / windowTotal));
        fillEl.style.width = `${(remRatio * 100).toFixed(1)}%`;
      }

      if (remaining <= 6 * 3600 * 1000) {
        boxEl.classList.add('critical-urgency');
        if (statusEl) {
          statusEl.textContent = 'KURANG DARI 6 JAM LAGI! Segera amankan tendamu sebelum form ditutup otomatis!';
        }
      } else {
        boxEl.classList.remove('critical-urgency');
      }

      return true;
    }

    const active = tick();
    if (active) {
      const intervalId = setInterval(() => {
        if (!tick()) clearInterval(intervalId);
      }, 250);
    }
  }

  function initEmbers() {
    const canvas = document.getElementById('ember-canvas');
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 640;
    const maxEmbers = isMobile ? 20 : 45;
    let width = 0;
    let height = 0;
    let rafId = null;

    // Pre-rendered ember sprite replaces expensive per-frame ctx.shadowBlur on mobile
    const sprite = document.createElement('canvas');
    sprite.width = 24;
    sprite.height = 24;
    const sctx = sprite.getContext('2d');
    if (sctx) {
      const g = sctx.createRadialGradient(12, 12, 1, 12, 12, 11);
      g.addColorStop(0.0, 'rgba(255, 250, 220, 1)');
      g.addColorStop(0.35, 'rgba(251, 146, 60, 0.9)');
      g.addColorStop(0.7, 'rgba(234, 88, 12, 0.35)');
      g.addColorStop(1.0, 'rgba(234, 88, 12, 0)');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 24, 24);
    }

    function resize() {
      const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createEmber(randomY = false) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + Math.random() * 40,
        size: 5 + Math.random() * 8,
        vy: 0.45 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.42,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.015 + Math.random() * 0.028,
        alpha: 0.38 + Math.random() * 0.62,
      };
    }

    resize();
    const embers = Array.from({ length: maxEmbers }, () => createEmber(true));

    function render() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.wobble += e.wobbleSpeed;
        e.y -= e.vy;
        e.x += e.vx + Math.sin(e.wobble) * 0.3;

        if (e.y < -16 || e.x < -16 || e.x > width + 16) {
          embers[i] = createEmber(false);
          continue;
        }

        const fadeTop = Math.min(1, e.y / (height * 0.25));
        ctx.globalAlpha = e.alpha * fadeTop;
        ctx.drawImage(sprite, e.x - e.size * 0.5, e.y - e.size * 0.5, e.size, e.size);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    }

    function start() {
      if (rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    }

    function stop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });

    start();
  }

  function initRevealCards() {
    const cards = document.querySelectorAll('.reveal-card');
    if (!cards.length) return;
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }

    cards.forEach((card) => card.classList.add('is-hidden'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-hidden');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    cards.forEach((card) => observer.observe(card));
  }

  function initInteractions() {
    // 1. Copy BSI rekening button
    const copyBtn = document.getElementById('copy-rek-btn');
    const copyText = document.getElementById('copy-rek-text');

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(BANK_REKENING);
            copied = true;
          } catch (_) {
            copied = false;
          }
        }
        if (!copied) {
          const ta = document.createElement('textarea');
          ta.value = BANK_REKENING;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          try {
            copied = document.execCommand('copy');
          } catch (_) {
            copied = false;
          }
          document.body.removeChild(ta);
        }

        if (copied) {
          copyBtn.classList.add('copied');
          if (copyText) copyText.textContent = '✓ Tersalin!';
          showToast('No. Rekening BSI 7262577184 (a.n. Alya Amelia Vega) tersalin!');
          setTimeout(() => {
            copyBtn.classList.remove('copied');
            if (copyText) copyText.textContent = 'Salin No. Rekening';
          }, 2200);
        } else {
          showToast('Salin manual nomor rekening: 7262577184');
        }
      });
    }

    // 2. Peek Mode ("Intip Foto")
    const togglePeekBtn = document.getElementById('toggle-peek-btn');
    const exitPeekBtn = document.getElementById('exit-peek-btn');

    if (togglePeekBtn) {
      togglePeekBtn.addEventListener('click', () => setPeekMode(true));
    }

    if (exitPeekBtn) {
      exitPeekBtn.addEventListener('click', () => setPeekMode(false));
    }

    // 3. Official Poster Modal, 2D Shirt Sheet & Lightbox Controls (with Prev/Next)
    const openPosterBtn = document.getElementById('open-poster-btn');
    const openShirtSheetBtn = document.getElementById('open-shirt-sheet-btn');
    const modalBackdrop = document.getElementById('modal-backdrop');
    const modalCloseBtn = document.getElementById('modal-close-btn');

    if (openPosterBtn) {
      openPosterBtn.addEventListener('click', () => {
        openModal(
          'assets/poster-mafia-iv.webp',
          'Poster Resmi MAFIA JILID IV Camp dan Makrab FIKOM Almuslim',
          'Poster Resmi MAFIA JILID IV — Meuturi Aneuk FIKOM Almuslim (Camp & Makrab)',
          -1
        );
      });
    }

    if (openShirtSheetBtn) {
      openShirtSheetBtn.addEventListener('click', () => {
        openModal(
          'assets/shirt-design-sheet.webp',
          'Desain Depan & Belakang Baju Peserta MAFIA Jilid IV',
          'Official Long Sleeve Peserta MAFIA JILID IV (Tampak Depan & Belakang)',
          -1
        );
      });
    }

    if (modalPrevBtn) {
      modalPrevBtn.addEventListener('click', () => {
        if (activeGalleryIndex >= 0) showGalleryPhoto(activeGalleryIndex - 1);
      });
    }

    if (modalNextBtn) {
      modalNextBtn.addEventListener('click', () => {
        if (activeGalleryIndex >= 0) showGalleryPhoto(activeGalleryIndex + 1);
      });
    }

    if (modalBackdrop) modalBackdrop.addEventListener('click', closeModal);
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);

    document.addEventListener('keydown', (e) => {
      if (modalEl && !modalEl.hidden) {
        if (e.key === 'Escape') {
          closeModal();
        } else if (activeGalleryIndex >= 0 && e.key === 'ArrowLeft') {
          showGalleryPhoto(activeGalleryIndex - 1);
        } else if (activeGalleryIndex >= 0 && e.key === 'ArrowRight') {
          showGalleryPhoto(activeGalleryIndex + 1);
        }
        return;
      }

      if (e.key === 'Escape' && document.body.classList.contains('peek-mode')) {
        setPeekMode(false);
      }
    });
  }

  function initBackgroundMusic() {
    const audio = document.getElementById('bg-music');
    const btn = document.getElementById('music-toggle-btn');
    const label = document.getElementById('music-label');
    if (!audio || !btn) return;

    const START_AT_SEC = 32;
    let userMuted = false;
    let initialSeekDone = false;
    let wasPlayingBeforeHide = false;

    audio.volume = 0.38;

    function updateUI(playing) {
      btn.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      if (label) {
        label.textContent = playing ? 'Musik Aktif' : 'Putar Musik';
      }
    }

    function seekToStart() {
      try {
        if (audio.duration && audio.duration > START_AT_SEC) {
          audio.currentTime = START_AT_SEC;
        } else {
          audio.currentTime = START_AT_SEC;
        }
        initialSeekDone = true;
      } catch (_) {
        // Metadata not ready yet; loadedmetadata handler will seek
      }
    }

    audio.addEventListener('loadedmetadata', () => {
      if (!initialSeekDone) {
        seekToStart();
      }
    });

    // Loop seamlessly back to 00:32 when track ends
    audio.addEventListener('ended', () => {
      if (userMuted) return;
      seekToStart();
      audio.play().then(() => updateUI(true)).catch(() => updateUI(false));
    });

    audio.addEventListener('play', () => updateUI(true));
    audio.addEventListener('pause', () => updateUI(false));

    async function tryPlay(fromFirstGesture = false) {
      if (userMuted) return false;
      if (!initialSeekDone || audio.currentTime < START_AT_SEC) {
        seekToStart();
      }
      try {
        await audio.play();
        if (audio.currentTime < START_AT_SEC - 0.5) {
          seekToStart();
        }
        updateUI(true);
        if (fromFirstGesture) cleanupUnlock();
        return true;
      } catch (_) {
        updateUI(false);
        return false;
      }
    }

    function onFirstGesture(e) {
      if (e && btn.contains(e.target)) return;
      tryPlay(true);
    }

    function cleanupUnlock() {
      document.removeEventListener('pointerdown', onFirstGesture);
      document.removeEventListener('keydown', onFirstGesture);
    }

    document.addEventListener('pointerdown', onFirstGesture, { passive: true });
    document.addEventListener('keydown', onFirstGesture, { passive: true });

    btn.addEventListener('click', async () => {
      cleanupUnlock();
      if (!audio.paused) {
        userMuted = true;
        audio.pause();
        updateUI(false);
      } else {
        userMuted = false;
        await tryPlay(false);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        wasPlayingBeforeHide = !audio.paused;
        if (wasPlayingBeforeHide) audio.pause();
      } else if (wasPlayingBeforeHide && !userMuted) {
        tryPlay(false);
      }
    });

    // Attempt autoplay right away (works if browser permits; otherwise unlocks on 1st interaction)
    tryPlay(false);
  }

  function initVisitorCounter() {
    const countEl = document.getElementById('visitor-count');
    if (!countEl) return;

    const STORAGE_COUNTED = 'mafia2026_counted';
    const STORAGE_CACHE = 'mafia2026_last_visits';
    const BASE = 'https://abacus.jasoncameron.dev';
    const PATH = 'mafia2026-fikom/visits';
    const isLocal =
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1' ||
      location.protocol === 'file:';

    const cached = localStorage.getItem(STORAGE_CACHE);
    if (cached) {
      countEl.textContent = new Intl.NumberFormat('id-ID').format(Number(cached));
    }

    let endpoint = `${BASE}/get/${PATH}`;
    let shouldMarkCounted = false;
    try {
      if (!isLocal && !sessionStorage.getItem(STORAGE_COUNTED)) {
        endpoint = `${BASE}/hit/${PATH}`;
        shouldMarkCounted = true;
      }
    } catch (_) {
      // Ignore storage access errors in strict private modes
    }

    fetch(endpoint, { mode: 'cors' })
      .then((res) => {
        if (res.status === 404) return { value: 1 };
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (typeof data.value === 'number' && data.value >= 0) {
          countEl.textContent = new Intl.NumberFormat('id-ID').format(data.value);
          try {
            localStorage.setItem(STORAGE_CACHE, String(data.value));
            if (shouldMarkCounted) sessionStorage.setItem(STORAGE_COUNTED, '1');
          } catch (_) {}
        }
      })
      .catch(() => {
        if (!cached) countEl.textContent = '1';
      });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initFilmWall();
    initCountdown();
    initEmbers();
    initRevealCards();
    initInteractions();
    initBackgroundMusic();
    initVisitorCounter();
  });
})();
