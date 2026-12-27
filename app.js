'use strict';

/**
 * Uzum Bank Landing Page — Interactive & Three.js WebGL Architecture
 * Zero Build Tools Required
 */
(function () {
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const formatUZS = (value) =>
    `${new Intl.NumberFormat('ru-RU').format(Math.round(value))} сум`;

  const loadThree = (() => {
    let promise = null;
    return () => {
      if (!promise) {
        promise = import('https://cdn.jsdelivr.net/npm/three@0.170.0/+esm').catch(
          () => null
        );
      }
      return promise;
    };
  })();

  let heroWebglApi = null;

  /* ========================================================================
     Shared Toast Notification
     ======================================================================== */
  const showToast = (() => {
    let timer = null;
    return (msg) => {
      const toast = document.getElementById('toast');
      if (!toast) return;
      toast.textContent = msg;
      toast.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => {
        toast.hidden = true;
      }, 3200);
    };
  })();

  /* ========================================================================
     1. Theme Toggle (Day / Night) & Scroll Progress + Reveal
     ======================================================================== */
  function initThemeAndScroll() {
    const toggleBtn = document.getElementById('themeToggle');
    const progressEl = document.getElementById('scrollProgress');

    const applyTheme = (theme, persist = false) => {
      document.documentElement.setAttribute('data-theme', theme);
      const isLight = theme === 'light';
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', String(isLight));
        toggleBtn.setAttribute(
          'aria-label',
          isLight ? 'Включить ночную тему' : 'Включить дневную тему'
        );
      }
      if (persist) {
        try {
          localStorage.setItem('uzum-bank-theme', theme);
        } catch (_) {}
      }
      if (heroWebglApi && typeof heroWebglApi.setTheme === 'function') {
        heroWebglApi.setTheme(theme);
      }
    };

    const initialTheme =
      document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(initialTheme, false);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const current =
          document.documentElement.getAttribute('data-theme') || 'dark';
        applyTheme(current === 'dark' ? 'light' : 'dark', true);
      });
    }

    if (progressEl) {
      let scrollRaf = null;
      const updateScrollProgress = () => {
        scrollRaf = null;
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const pct =
          docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
        progressEl.style.width = `${pct.toFixed(2)}%`;
      };
      window.addEventListener(
        'scroll',
        () => {
          if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollProgress);
        },
        { passive: true }
      );
      updateScrollProgress();
    }

    const revealEls = document.querySelectorAll('[data-reveal]');
    if (revealEls.length) {
      if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
        revealEls.forEach((el) => el.classList.add('is-revealed'));
      } else {
        const revObs = new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add('is-revealed');
              obs.unobserve(entry.target);
            });
          },
          { threshold: 0.14 }
        );
        revealEls.forEach((el) => revObs.observe(el));
      }
    }
  }

  /* ========================================================================
     2. Mobile Navigation & Section Scroll-Spy
     ======================================================================== */
  function initNavigation() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    const navLinks = document.querySelectorAll('.nav-link[data-nav]');
    const sections = ['cards', 'benefits', 'showcase', 'cashback', 'security']
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (menuBtn && mobileNav) {
      const setMenuState = (open) => {
        menuBtn.setAttribute('aria-expanded', String(open));
        mobileNav.hidden = !open;
      };

      menuBtn.addEventListener('click', () => {
        const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
        setMenuState(!isOpen);
      });

      mobileNav.addEventListener('click', (e) => {
        if (e.target.closest('a, button')) setMenuState(false);
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth >= 960) setMenuState(false);
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !mobileNav.hidden) {
          setMenuState(false);
          menuBtn.focus();
        }
      });
    }

    if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.dataset.nav === id);
            });
          });
        },
        { rootMargin: '-35% 0px -55% 0px' }
      );
      sections.forEach((sec) => observer.observe(sec));
    }
  }

  /* ========================================================================
     3. Shared 3D Pointer Tilt & Opposite Holographic Glare Helper
     ======================================================================== */
  function attach3DTilt(
    stageEl,
    tiltTargetEl,
    getGlareTargets,
    restAngle = { rx: 4, ry: -8 }
  ) {
    if (!stageEl || !tiltTargetEl) return;

    let rafId = null;
    let pointerState = null;

    const updateTilt = () => {
      rafId = null;
      if (!pointerState) return;
      const { nx, ny, active } = pointerState;

      if (!active || prefersReducedMotion()) {
        tiltTargetEl.style.setProperty('--rx', `${restAngle.rx}deg`);
        tiltTargetEl.style.setProperty('--ry', `${restAngle.ry}deg`);
        getGlareTargets().forEach((glare) => {
          glare.style.setProperty('--glare-x', '30%');
          glare.style.setProperty('--glare-y', '25%');
          glare.style.setProperty('--glare-angle', '125deg');
          glare.style.setProperty('--glare-opacity', '0.45');
        });
        return;
      }

      const ry = (nx - 0.5) * 24;
      const rx = (0.5 - ny) * 18;
      tiltTargetEl.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      tiltTargetEl.style.setProperty('--ry', `${ry.toFixed(2)}deg`);

      const gx = (1 - nx) * 100;
      const gy = (1 - ny) * 100;
      const angle = 110 + (0.5 - nx) * 85;
      getGlareTargets().forEach((glare) => {
        glare.style.setProperty('--glare-x', `${gx.toFixed(1)}%`);
        glare.style.setProperty('--glare-y', `${gy.toFixed(1)}%`);
        glare.style.setProperty('--glare-angle', `${angle.toFixed(1)}deg`);
        glare.style.setProperty('--glare-opacity', '0.84');
      });
    };

    stageEl.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
      const rect = stageEl.getBoundingClientRect();
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      pointerState = { nx, ny, active: true };
      if (!rafId) rafId = requestAnimationFrame(updateTilt);
    });

    stageEl.addEventListener('pointerleave', () => {
      pointerState = { nx: 0.5, ny: 0.5, active: false };
      if (!rafId) rafId = requestAnimationFrame(updateTilt);
    });
  }

  /* ========================================================================
     4. CVV Toggle & Flip Accessibility Sync Helper
     ======================================================================== */
  function syncCardFlipA11y(cardEl, flipped) {
    if (!cardEl) return;
    const front = cardEl.querySelector('.card-front');
    const back = cardEl.querySelector('.card-back');
    const cvvBtn = cardEl.querySelector('.cvv-toggle');
    if (front) front.setAttribute('aria-hidden', String(flipped));
    if (back) back.setAttribute('aria-hidden', String(!flipped));
    if (cvvBtn) cvvBtn.tabIndex = flipped ? 0 : -1;
  }

  function initCvvToggles() {
    document.querySelectorAll('.bank-card').forEach((card) => {
      syncCardFlipA11y(card, false);
    });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.cvv-toggle');
      if (!btn) return;
      e.stopPropagation();

      const box = btn.closest('.card-cvv-box');
      const valueEl = box && box.querySelector('.cvv-value');
      if (!valueEl) return;

      const isRevealed = valueEl.dataset.revealed === 'true';
      if (isRevealed) {
        valueEl.textContent = '•••';
        valueEl.dataset.revealed = 'false';
        btn.setAttribute('aria-label', 'Показать CVV');
      } else {
        valueEl.textContent = valueEl.dataset.cvv || '847';
        valueEl.dataset.revealed = 'true';
        btn.setAttribute('aria-label', 'Скрыть CVV');
      }
    });
  }

  /* ========================================================================
     5. Hero 3D Interactive Card Stack + Micro-Actions (PAN Reveal / Copy)
     ======================================================================== */
  function initHeroCards() {
    const stage = document.getElementById('heroCardStage');
    const stack = document.getElementById('heroCardStack');
    const flipBtn = document.getElementById('heroFlipBtn');
    const panBtn = document.getElementById('heroPanToggleBtn');
    const copyBtn = document.getElementById('heroCopyBtn');
    const pills = Array.from(
      document.querySelectorAll('.stage-pill[data-select-card]')
    );
    const cards = Array.from(
      document.querySelectorAll('#heroCardStack .bank-card')
    );

    if (!stage || !stack || !cards.length) return;

    const order = ['purple', 'virtual', 'nasiya'];
    let showFullPan = false;

    const getFrontCard = () =>
      cards.find((card) => card.getAttribute('data-slot') === '0');

    const syncPanDisplay = () => {
      cards.forEach((card) => {
        const numEl = card.querySelector('.card-number');
        if (!numEl) return;
        const isFront = card.getAttribute('data-slot') === '0';
        numEl.textContent =
          showFullPan && isFront
            ? numEl.dataset.full || numEl.textContent
            : numEl.dataset.masked || numEl.textContent;
      });
      if (panBtn) {
        panBtn.setAttribute('aria-pressed', String(showFullPan));
        const label = panBtn.querySelector('span');
        if (label) {
          label.textContent = showFullPan ? 'Скрыть номер' : 'Показать номер';
        }
      }
    };

    const syncSlots = (frontId) => {
      const idx = order.indexOf(frontId);
      if (idx === -1) return;

      const rotated = [
        order[idx % 3],
        order[(idx + 1) % 3],
        order[(idx + 2) % 3]
      ];

      cards.forEach((card) => {
        const slot = rotated.indexOf(card.dataset.cardId);
        card.setAttribute('data-slot', String(slot));
        if (slot !== 0) {
          card.classList.remove('is-flipped');
          syncCardFlipA11y(card, false);
        }
      });

      pills.forEach((pill) => {
        pill.classList.toggle('is-active', pill.dataset.selectCard === frontId);
      });

      syncPanDisplay();
      if (heroWebglApi && typeof heroWebglApi.setCardAccent === 'function') {
        heroWebglApi.setCardAccent(frontId);
      }
    };

    const toggleFrontFlip = () => {
      const front = getFrontCard();
      if (!front) return;
      const next = !front.classList.contains('is-flipped');
      front.classList.toggle('is-flipped', next);
      syncCardFlipA11y(front, next);
    };

    cards.forEach((card) => {
      const activateCard = (e) => {
        if (e.target.closest('.cvv-toggle')) return;
        if (card.getAttribute('data-slot') === '0') {
          const next = !card.classList.contains('is-flipped');
          card.classList.toggle('is-flipped', next);
          syncCardFlipA11y(card, next);
        } else {
          syncSlots(card.dataset.cardId);
        }
      };

      card.addEventListener('click', activateCard);
      const frontFace = card.querySelector('.card-front');
      if (frontFace) {
        frontFace.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activateCard(e);
          }
        });
      }
    });

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        syncSlots(pill.dataset.selectCard);
      });
    });

    if (flipBtn) flipBtn.addEventListener('click', toggleFrontFlip);

    if (panBtn) {
      panBtn.addEventListener('click', () => {
        showFullPan = !showFullPan;
        syncPanDisplay();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const front = getFrontCard();
        const numEl = front && front.querySelector('.card-number');
        const raw = (numEl && numEl.dataset.full) || '4400 7810 2934 4829';
        const clean = raw.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(clean).catch(() => {});
        }
        showToast(`Номер карты ${clean} скопирован`);
      });
    }

    attach3DTilt(
      stage,
      stack,
      () => {
        const front = getFrontCard();
        const glare = front && front.querySelector('.card-glare');
        return glare ? [glare] : [];
      },
      { rx: 4, ry: -8 }
    );
  }

  /* ========================================================================
     6. Three.js Hero WebGL Interactive Particle & Energy Wave Scene
     ======================================================================== */
  async function initHeroWebGL() {
    const canvas = document.getElementById('heroWebglCanvas');
    const heroSection = document.getElementById('cards');
    if (!canvas || !heroSection) return;

    const THREE = await loadThree();
    if (!THREE) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch (_) {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
    camera.position.set(0, 0.4, 9.5);

    // Soft circular bokeh particle texture
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sCtx = spriteCanvas.getContext('2d');
    const grad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.65)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 64, 64);
    const particleTex = new THREE.CanvasTexture(spriteCanvas);

    // Floating Fintech Bokeh Particles
    const count = 220;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#7000FF'),
      new THREE.Color('#A855F7'),
      new THREE.Color('#A6FC6F'),
      new THREE.Color('#00D166')
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.22,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Procedural Flowing 3D Wireframe Ribbon behind Hero Stage
    const waveGeo = new THREE.PlaneGeometry(14, 6.5, 44, 22);
    const wavePos = waveGeo.attributes.position;
    const baseZ = new Float32Array(wavePos.count);
    for (let i = 0; i < wavePos.count; i++) {
      baseZ[i] = wavePos.getZ(i);
    }

    const waveMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#7000FF'),
      wireframe: true,
      transparent: true,
      opacity: 0.16
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.set(2.2, -0.8, -3.2);
    waveMesh.rotation.set(-0.92, -0.2, 0.25);
    scene.add(waveMesh);

    const accentMap = {
      purple: '#7000FF',
      virtual: '#5E00E6',
      nasiya: '#00D166'
    };
    const targetWaveColor = new THREE.Color(accentMap.purple);

    const applyThemeColors = (theme) => {
      const isLight = theme === 'light';
      pMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      pMat.opacity = isLight ? 0.34 : 0.74;
      waveMat.opacity = isLight ? 0.1 : 0.17;
      pMat.needsUpdate = true;
    };

    applyThemeColors(
      document.documentElement.getAttribute('data-theme') || 'dark'
    );

    heroWebglApi = {
      setTheme: applyThemeColors,
      setCardAccent: (cardId) => {
        targetWaveColor.set(accentMap[cardId] || accentMap.purple);
      }
    };

    const resize = () => {
      const w = heroSection.clientWidth || window.innerWidth;
      const h = heroSection.clientHeight || 640;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(heroSection);
    } else {
      window.addEventListener('resize', resize);
    }

    let mouseX = 0;
    let mouseY = 0;
    let smoothX = 0;
    let smoothY = 0;

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );

    let isVisible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        (entries) => {
          isVisible = entries[0].isIntersecting;
        },
        { threshold: 0.05 }
      ).observe(heroSection);
    }

    const clock = new THREE.Clock();

    const animate = () => {
      requestAnimationFrame(animate);
      if (document.hidden || !isVisible) return;

      const t = clock.getElapsedTime();
      const reduced = prefersReducedMotion();

      smoothX += (mouseX - smoothX) * 0.04;
      smoothY += (mouseY - smoothY) * 0.04;

      waveMat.color.lerp(targetWaveColor, 0.05);

      if (!reduced) {
        particles.rotation.y = t * 0.035 + smoothX * 0.14;
        particles.rotation.x = -smoothY * 0.09;

        for (let i = 0; i < wavePos.count; i++) {
          const x = wavePos.getX(i);
          const y = wavePos.getY(i);
          const z =
            baseZ[i] +
            Math.sin(x * 0.55 + t * 0.9) * 0.42 +
            Math.cos(y * 0.7 + t * 0.75) * 0.28;
          wavePos.setZ(i, z);
        }
        wavePos.needsUpdate = true;
      }

      camera.position.x = smoothX * 0.45;
      camera.position.y = 0.4 - smoothY * 0.25;
      camera.lookAt(0, 0, -1);

      renderer.render(scene, camera);
    };

    animate();
  }

  /* ========================================================================
     7. Bento Interactive Widgets, Spotlight Glow & Counters
     ======================================================================== */
  function initBentoInteractions() {
    // Cursor spotlight
    document.querySelectorAll('[data-spotlight]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });

    // Animated Counters
    const counters = document.querySelectorAll('.metric-number[data-count]');
    const setFinalValue = (el) => {
      el.textContent = `${Number(el.dataset.count) || 0}${el.dataset.suffix || ''}`;
    };

    if (counters.length) {
      if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
        counters.forEach(setFinalValue);
      } else {
        const obs = new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const el = entry.target;
              const target = Number(el.dataset.count) || 0;
              const suffix = el.dataset.suffix || '';
              if (target === 0) {
                el.textContent = `0${suffix}`;
                observer.unobserve(el);
                return;
              }
              const duration = 900;
              const start = performance.now();
              const step = (now) => {
                const p = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = `${Math.round(eased * target)}${suffix}`;
                if (p < 1) requestAnimationFrame(step);
              };
              requestAnimationFrame(step);
              observer.unobserve(el);
            });
          },
          { threshold: 0.4 }
        );
        counters.forEach((c) => obs.observe(c));
      }
    }

    // Bento 1: Interactive Transfer Sandbox
    const netMap = {
      Uzum: { badge: 'MR', label: 'Uzum • 3056' },
      Uzcard: { badge: 'UZ', label: 'Uzcard • 8814' },
      Humo: { badge: 'HM', label: 'Humo • 2290' }
    };
    const netBtns = document.querySelectorAll('[data-transfer-net]');
    const sumBtns = document.querySelectorAll('[data-transfer-sum]');
    const amountText = document.getElementById('transferAmountText');
    const targetBadge = document.getElementById('transferTargetBadge');
    const targetText = document.getElementById('transferTargetText');
    const statusText = document.getElementById('transferStatusText');
    const beamLine = document.getElementById('transferBeamLine');
    const sendBtn = document.getElementById('sendDemoTransferBtn');

    netBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const net = btn.dataset.transferNet;
        netBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        const info = netMap[net] || netMap.Uzum;
        if (targetBadge) targetBadge.textContent = info.badge;
        if (targetText) targetText.textContent = info.label;
        if (statusText) statusText.textContent = 'Комиссия: 0 сум';
      });
    });

    sumBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        sumBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        if (amountText) amountText.textContent = btn.dataset.transferSum;
        if (statusText) statusText.textContent = 'Комиссия: 0 сум';
      });
    });

    if (sendBtn && beamLine && statusText) {
      sendBtn.addEventListener('click', () => {
        beamLine.classList.add('is-sending');
        statusText.textContent = 'Отправка...';
        setTimeout(() => {
          beamLine.classList.remove('is-sending');
          statusText.textContent = '✓ Зачислено • 0 сум';
        }, 700);
      });
    }

    // Bento 2: Interactive Cashback Categories
    const catBtns = document.querySelectorAll('.cat-pill[data-cat-rate]');
    const catPreview = document.getElementById('catPreviewNote');
    catBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        catBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        const rate = Number(btn.dataset.catRate) || 20;
        const name = btn.dataset.catName || 'Uzum Market';
        const back = formatUZS((400000 * rate) / 100);
        if (catPreview) {
          catPreview.innerHTML = '';
          catPreview.append('Покупка 400 000 сум в ');
          const strong = document.createElement('strong');
          strong.textContent = name;
          catPreview.append(strong, ' → ');
          const span = document.createElement('span');
          span.className = 'accent-green-text';
          span.textContent = `+${back}`;
          catPreview.append(span, ' на карту');
        }
      });
    });

    // Bento 3: Interactive Onboarding Steps
    const obSteps = document.querySelectorAll('[data-ob-step]');
    const obDesc = document.getElementById('onboardingStepDesc');
    const stepTexts = {
      1: 'Подтвердите личность по лицу через MyID в приложении — без бумажных анкет и визитов в банк.',
      2: 'Цифровая карта Visa появляется в телефоне за 10 секунд — сразу добавьте её в Google Pay или Apple Pay.',
      3: 'Заберите пластиковую карту бесплатно в ближайшем пункте выдачи заказов Uzum Market.'
    };
    obSteps.forEach((btn) => {
      btn.addEventListener('click', () => {
        obSteps.forEach((b) => b.classList.toggle('is-active', b === btn));
        if (obDesc) obDesc.textContent = stepTexts[btn.dataset.obStep] || stepTexts[1];
      });
    });

    // Bento 4: Interactive Support Chat Quick Prompts
    const chatBtns = document.querySelectorAll('[data-chat-q]');
    const userMsg = document.getElementById('supportUserMsg');
    const agentText = document.getElementById('supportAgentText');
    let chatTimer = null;
    chatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        chatBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        if (userMsg) userMsg.textContent = btn.dataset.chatQ;
        if (agentText) {
          agentText.textContent = 'Специалист печатает...';
          clearTimeout(chatTimer);
          chatTimer = setTimeout(() => {
            agentText.textContent = btn.dataset.chatA;
          }, 380);
        }
      });
    });
  }

  /* ========================================================================
     8. Showcase Vector Texture Renderer + Three.js 360° Physical Card Studio
     ======================================================================== */
  const SHOWCASE_MODELS = {
    debit: {
      bgTopRight: '#9B56FF',
      bgMid: '#6B00F5',
      bgBotLeft: '#3F00A3',
      orbColor: 'rgba(181, 123, 255, 0.25)',
      watermarkColor: 'rgba(255, 255, 255, 0.24)',
      rimHex: '#98FF4B',
      chipGold: false,
      tier: '',
      tierEmerald: false,
      pan: '••••  ••••  ••••  7194',
      holder: 'SARDORBEK YUSUPOV',
      signature: 'S. Yusupov',
      expiry: '11/29',
      cvv: '514',
      backLabel: 'Линия заботы 24/7',
      typePill: 'Хит экосистемы',
      feePill: '0 сум обслуживание',
      title: 'Карта Uzum (Visa)',
      desc: 'Флагманская сумовая дебетовая карта с фирменным дизайном Uzum, бесплатным обслуживанием, переводами без комиссии и кешбэком до 20%.',
      specs: ['до 20%', '0% между Uzum', 'Бесплатно (ПВЗ Uzum)', 'Google Pay • Apple Pay'],
      features: [
        'Бесплатный выпуск, пополнение с любых карт и обслуживание 0 сум',
        'Получение пластика в ближайшем пункте выдачи Uzum Market',
        'Доступ к лимиту до 25 000 000 сум прямо на карту в приложении'
      ],
      ctaText: 'Оформить Карту Uzum',
      modalValue: 'purple'
    },
    virtual: {
      bgTopRight: '#5B00D6',
      bgMid: '#29006B',
      bgBotLeft: '#0D0819',
      orbColor: 'rgba(166, 252, 111, 0.14)',
      watermarkColor: 'rgba(255, 255, 255, 0.15)',
      rimHex: '#A6FC6F',
      chipGold: false,
      tier: 'VIRTUAL',
      tierEmerald: true,
      pan: '••••  ••••  ••••  3056',
      holder: 'MADINA RASHIDOVA',
      signature: 'M. Rashidova',
      expiry: '04/30',
      cvv: '602',
      backLabel: 'Динамический CVV • 24/7',
      typePill: 'Выпуск за 10 секунд',
      feePill: '0 сум выпуск',
      title: 'Виртуальная карта Uzum',
      desc: 'Цифровая карта Visa прямо в смартфоне для подписок, маркетплейсов и бесконтактной оплаты сразу после идентификации.',
      specs: ['до 20%', '0% между Uzum', 'Мгновенно в приложении', 'Безопасные онлайн-оплаты'],
      features: [
        'Готова к оплате через 10 секунд после подтверждения личности',
        'Отдельные лимиты и защищённый CVV-код для покупок в сети',
        'Мгновенная привязка к Uzum Market, Uzum Tezkor и Google Pay / Apple Pay'
      ],
      ctaText: 'Выпустить виртуальную карту',
      modalValue: 'virtual'
    },
    installment: {
      bgTopRight: '#4A00BD',
      bgMid: '#170E3B',
      bgBotLeft: '#091B13',
      orbColor: 'rgba(166, 252, 111, 0.18)',
      watermarkColor: 'rgba(166, 252, 111, 0.24)',
      rimHex: '#A6FC6F',
      chipGold: true,
      tier: 'NASIYA 0%',
      tierEmerald: true,
      pan: '••••  ••••  ••••  9410',
      holder: 'DILSHOD AKHMEDOV',
      signature: 'D. Akhmedov',
      expiry: '08/29',
      cvv: '928',
      backLabel: 'Uzum Nasiya • 24/7',
      typePill: 'Рассрочка без переплат',
      feePill: '0% до 30 дней',
      title: 'Лимит до 25 млн и Uzum Nasiya',
      desc: 'Не хватает своих средств? Получите до 25 000 000 сум прямо на карту на 30 дней без переплат или оформите рассрочку до 12 месяцев.',
      specs: ['до 20% кешбэк', '0% переплата (30 дней)', 'Одобрение за 2 минуты', 'До 25 000 000 сум'],
      features: [
        'Действует в Uzum Market и у более 5 000 партнёров по всей стране',
        'Прозрачный график платежей и автосписание без напоминаний',
        'Моментальное зачисление средств на вашу карту Uzum'
      ],
      ctaText: 'Получить лимит рассрочки',
      modalValue: 'installment'
    }
  };

  function drawOfficialUzumCircle(ctx, cx, cy, radius) {
    ctx.save();
    ctx.translate(cx - radius, cy - radius);
    const s = (radius * 2) / 80;
    ctx.scale(s, s);

    ctx.fillStyle = '#A6FC6F';
    ctx.beginPath();
    ctx.arc(40, 40, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7000FF';
    ctx.fill(
      new Path2D(
        'M73.34 26.39A36.01 36.01 0 0 0 31.39 5.04L15.73 20.69c-3.6 3.6-5.4 5.4-6.07 7.48a9.1 9.1 0 0 0 0 5.62c.67 2.08 2.47 3.88 6.07 7.48l2.51 2.51L7.2 54.83a36 36 0 0 0 43.85 19.44l13.83-13.82c3.6-3.6 5.4-5.4 6.08-7.48.59-1.83.59-3.8 0-5.62-.68-2.07-2.48-3.88-6.08-7.48l-2.51-2.5 10.98-10.98Z'
      ),
      'evenodd'
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.fill(
      new Path2D(
        'M51.12 28.06c-.01-.19.17-.33.35-.29 1.08.23 2.13.44 3.16.7 1.22.32 2.42.7 3.63 1.03.17.05.23.12.23.31 0 3.76.04 7.53-.01 11.3a18 18 0 0 1-3.8 10.92 18.54 18.54 0 0 1-15.98 7.4 18.28 18.28 0 0 1-11.15-4.5 18.38 18.38 0 0 1-6.2-10.68 19.18 19.18 0 0 1-.34-3.69L21 29.87c0-.24.08-.32.3-.39a55.8 55.8 0 0 1 7-1.74c.06-.02.1.04.1.1V28c0 4.47-.01 8.95.02 13.42.01 2.25.32 4.48 1.09 6.62.6 1.7 1.5 3.21 2.85 4.44a9.3 9.3 0 0 0 4.39 2.22c2.34.5 4.67.47 6.96-.26a9.35 9.35 0 0 0 5.8-5.19c.64-1.35 1.03-2.79 1.27-4.27.27-1.64.34-3.3.34-4.95V28.06Z'
      )
    );
    ctx.fill(
      new Path2D('M43.04 35.98h-6.59v-15.4c.69-.22 5.28-.23 6.59-.02v15.42Z')
    );
    ctx.restore();
  }

  function paintCardFrontCanvas(canvas, data) {
    const w = 1536;
    const h = 966;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Diagonal rich surface gradient
    const bg = ctx.createLinearGradient(0, h, w, 0);
    bg.addColorStop(0, data.bgBotLeft);
    bg.addColorStop(0.48, data.bgMid);
    bg.addColorStop(1, data.bgTopRight);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Ambient radial sheen
    const rad = ctx.createRadialGradient(w * 0.85, h * 0.16, 40, w * 0.85, h * 0.16, 560);
    rad.addColorStop(0, data.orbColor);
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Giant Official "uzum" Watermark across top edge
    ctx.save();
    const wmScale = 24.4;
    ctx.translate(-995, -264);
    ctx.scale(wmScale, wmScale);
    ctx.fillStyle = data.watermarkColor;
    [
      'M48.88 15.4c0 1.94-1.1 2.84-2.71 2.84-1.62 0-2.7-.88-2.7-2.83V9h-3.51v6.52c0 4.25 3.54 5.9 6.22 5.9 2.69 0 6.22-1.66 6.22-5.9V9h-3.51v6.4h-.01Z',
      'M66.4 11.98V9H54.97v2.97h6.77l-7.03 6.27v2.96h12.11v-2.96h-7.44l7.02-6.27Z',
      'M78.29 15.4c0 1.94-1.1 2.84-2.72 2.84-1.63 0-2.69-.88-2.69-2.83V9h-3.51v6.52c0 4.25 3.55 5.9 6.22 5.9s6.23-1.66 6.23-5.9V9h-3.51l-.02 6.4Z',
      'M99.4 8.78c-2.22 0-3.9.9-4.73 2.28-.84-1.38-2.68-2.28-4.6-2.28-3.75 0-5.7 2.4-5.7 5.35v7.09h3.5v-6.59c0-1.41.75-2.66 2.46-2.66.34-.02.69.03 1.01.16a2.44 2.44 0 0 1 1.58 2.45v6.64h3.51v-6.65c0-1.41.84-2.6 2.52-2.6 1.69 0 2.5 1.24 2.5 2.66v6.58h3.51v-7.07c0-2.96-1.81-5.35-5.58-5.35h.03v-.01Z'
    ].forEach((d) => ctx.fill(new Path2D(d)));
    ctx.restore();

    // NFC Contactless Waves beside EMV chip
    ctx.save();
    ctx.translate(322, 442);
    ctx.scale(4.1, 4.1);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    [
      'M6.5 15.5C7.6 13.3 7.6 10.7 6.5 8.5',
      'M10.2 17.3C11.9 14 11.9 10 10.2 6.7',
      'M13.9 19.1C16.2 14.7 16.2 9.3 13.9 4.9',
      'M17.6 20.9C20.5 15.4 20.5 8.6 17.6 3.1'
    ].forEach((d) => ctx.stroke(new Path2D(d)));
    ctx.restore();

    // Tier Pill if present
    if (data.tier) {
      ctx.save();
      const px = w - 280;
      const py = 468;
      ctx.fillStyle = data.tierEmerald
        ? 'rgba(166, 252, 111, 0.2)'
        : 'rgba(255, 255, 255, 0.16)';
      ctx.strokeStyle = data.tierEmerald
        ? 'rgba(166, 252, 111, 0.65)'
        : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px, py, 194, 54, 27);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = data.tierEmerald ? '#D6FFBA' : '#FFFFFF';
      ctx.font = '700 24px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(data.tier, px + 97, py + 28);
      ctx.restore();
    }

    // Card Number, Holder, Expiry
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.font = '600 40px Inter, sans-serif';
    ctx.fillText(data.pan, 96, h - 184);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.font = '600 28px Inter, sans-serif';
    ctx.fillText(`${data.holder}    ${data.expiry}`, 96, h - 102);

    // Official White VISA Emblem bottom-right
    ctx.save();
    ctx.translate(w - 366, h - 165);
    ctx.scale(3.15, 3.15);
    ctx.fillStyle = '#FFFFFF';
    [
      'M3.2 4.6H12.4C13.8 4.6 14.9 5.4 15.3 6.7L18.9 20.1L25.4 4.6H31.3L21.9 26H15.8L10.3 8.5C9.9 7.4 9.4 6.9 8.3 6.4C6.8 5.7 4.8 5.2 3 4.8L3.2 4.6Z',
      'M34.5 4.6H40.2L36.2 26H30.5L34.5 4.6Z',
      'M61.1 9.5C59.7 8.8 57.5 8.3 55.2 8.3C52.6 8.3 51.1 9.3 51 10.6C50.9 12.1 52.6 12.8 55.7 13.8C59.7 15.1 62.1 17 61.5 20.4C60.7 24.4 56.6 26.7 51 26.7C47.4 26.7 44.3 25.8 42.5 24.8L44 20.2C45.8 21.2 48.4 22.1 51.3 22.1C53.9 22.1 55.4 21.2 55.6 19.8C55.8 18.4 54.4 17.6 51.4 16.6C47.4 15.3 44.8 13.3 45.4 9.9C46.2 6.1 50.2 3.9 55.6 3.9C58.8 3.9 61.4 4.5 62.8 5.2L61.1 9.5Z',
      'M75.5 4.6H81.4L85.4 26H80.1L79.2 21.5H72L70.1 26H64.3L75.5 4.6ZM73.6 17.3H78.3L76.9 10.1L73.6 17.3Z'
    ].forEach((d) => ctx.fill(new Path2D(d)));
    ctx.restore();

    // Subtle lime edge line on bottom face
    ctx.fillStyle = data.rimHex;
    ctx.fillRect(0, h - 12, w, 12);
  }

  function paintCardBackCanvas(canvas, data, showCvv) {
    const w = 1536;
    const h = 966;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, h, w, 0);
    bg.addColorStop(0, data.bgBotLeft);
    bg.addColorStop(0.5, data.bgMid);
    bg.addColorStop(1, data.bgTopRight);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Magnetic Stripe
    const mag = ctx.createLinearGradient(0, 82, 0, 224);
    mag.addColorStop(0, '#07070B');
    mag.addColorStop(0.5, '#1B1B24');
    mag.addColorStop(1, '#050508');
    ctx.fillStyle = mag;
    ctx.fillRect(0, 82, w, 142);

    // Signature Strip
    ctx.fillStyle = '#F1F1F7';
    ctx.beginPath();
    ctx.roundRect(96, 308, 960, 122, 18);
    ctx.fill();

    ctx.fillStyle = '#252530';
    ctx.font = 'italic 600 42px Inter, sans-serif';
    ctx.fillText(data.signature, 142, 384);

    // CVV Box
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(1092, 308, 348, 122, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 26px Inter, sans-serif';
    ctx.fillText('CVV', 1132, 379);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 46px Inter, sans-serif';
    ctx.fillText(showCvv ? data.cvv : '•••', 1246, 385);

    // Support & Issuer Text
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '500 26px Inter, sans-serif';
    ctx.fillText(data.backLabel, 96, h - 186);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 36px Inter, sans-serif';
    ctx.fillText('+998 78 777 07 99', 96, h - 134);

    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillText('JSC «Uzum Bank» • uzumbank.uz', 96, h - 84);

    // Official Uzum Bank Circular Emblem
    drawOfficialUzumCircle(ctx, w - 166, h - 150, 68);

    ctx.fillStyle = data.rimHex;
    ctx.fillRect(0, h - 12, w, 12);
  }

  function paintChipCanvas(canvas, isGold) {
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 192);
    if (isGold) {
      g.addColorStop(0, '#FFF2B2');
      g.addColorStop(0.4, '#E5B84B');
      g.addColorStop(1, '#B88422');
    } else {
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.45, '#D4D4DC');
      g.addColorStop(1, '#8E8E98');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 192);

    ctx.strokeStyle = isGold ? 'rgba(90,58,8,0.65)' : 'rgba(40,40,52,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(78, 0); ctx.lineTo(78, 68);
    ctx.moveTo(78, 124); ctx.lineTo(78, 192);
    ctx.moveTo(178, 0); ctx.lineTo(178, 68);
    ctx.moveTo(178, 124); ctx.lineTo(178, 192);
    ctx.moveTo(0, 68); ctx.lineTo(94, 68);
    ctx.quadraticCurveTo(110, 68, 110, 84);
    ctx.lineTo(110, 108);
    ctx.quadraticCurveTo(110, 124, 94, 124);
    ctx.lineTo(0, 124);
    ctx.moveTo(256, 68); ctx.lineTo(162, 68);
    ctx.quadraticCurveTo(146, 68, 146, 84);
    ctx.lineTo(146, 108);
    ctx.quadraticCurveTo(146, 124, 162, 124);
    ctx.lineTo(256, 124);
    ctx.moveTo(110, 96); ctx.lineTo(146, 96);
    ctx.stroke();
  }

  function initCardShowcase() {
    const tabs = Array.from(document.querySelectorAll('[data-showcase-tab]'));
    const showcaseStage = document.getElementById('showcaseWebglStage');
    const webglCanvas = document.getElementById('showcaseWebglCanvas');
    const badgeOverlay = document.getElementById('webglBadgeOverlay');
    const fallbackWrap = document.getElementById('showcaseFallbackWrap');
    const showcaseCard = document.getElementById('showcaseCard');
    const cardInner = document.getElementById('showcaseCardInner');
    const detailsPanel = document.getElementById('showcaseDetails');

    const camBtns = Array.from(document.querySelectorAll('[data-cam-angle]'));
    const autoSpinBtn = document.getElementById('showcaseAutoSpinBtn');
    const cvv3dBtn = document.getElementById('showcaseCvvToggle3D');
    const compareBtn = document.getElementById('compareToggleBtn');
    const compareDrawer = document.getElementById('compareDrawer');

    if (!tabs.length) return;

    const el = {
      bgRect: document.getElementById('showcaseBgRect'),
      backRect: document.getElementById('showcaseBackRect'),
      orb1: document.getElementById('showcaseOrb1'),
      orb2: document.getElementById('showcaseOrb2'),
      watermark: document.getElementById('showcaseWatermark'),
      rimBar: document.getElementById('showcaseRimBar'),
      backRimBar: document.getElementById('showcaseBackRimBar'),
      chipUse: document.getElementById('showcaseChipUse'),
      tierPill: document.getElementById('showcaseTierPill'),
      number: document.getElementById('showcaseNumber'),
      holder: document.getElementById('showcaseHolder'),
      signature: document.getElementById('showcaseSignature'),
      expiry: document.getElementById('showcaseExpiry'),
      cvv: document.getElementById('showcaseCvvValue'),
      backLabel: document.getElementById('showcaseBackLabel'),
      typePill: document.getElementById('showcaseTypePill'),
      feePill: document.getElementById('showcaseFeePill'),
      title: document.getElementById('showcaseCardTitle'),
      desc: document.getElementById('showcaseCardDesc'),
      specCashback: document.getElementById('specCashback'),
      specTransfers: document.getElementById('specTransfers'),
      specIssue: document.getElementById('specIssue'),
      specLimit: document.getElementById('specLimit'),
      features: document.getElementById('showcaseFeatures'),
      orderBtn: document.getElementById('showcaseOrderBtn')
    };

    let activeKey = 'debit';
    let show3dCvv = false;
    let fallbackSpinDeg = 0;
    let fallbackFlipped = false;
    let webglApi = null;

    // Expandable comparison drawer
    if (compareBtn && compareDrawer) {
      compareBtn.addEventListener('click', () => {
        const nextOpen = compareDrawer.hidden;
        compareDrawer.hidden = !nextOpen;
        compareBtn.setAttribute('aria-expanded', String(nextOpen));
      });
    }

    const updateFallbackCard = (data) => {
      if (!el.bgRect) return;
      const surfaceId =
        activeKey === 'debit'
          ? 'url(#cardPurpleSurface)'
          : activeKey === 'virtual'
          ? 'url(#cardVirtualSurface)'
          : 'url(#cardNasiyaSurface)';
      el.bgRect.setAttribute('fill', surfaceId);
      el.backRect.setAttribute('fill', surfaceId);
      el.orb1.setAttribute('fill', data.bgTopRight);
      el.orb2.setAttribute('fill', data.rimHex);
      if (el.watermark) el.watermark.style.color = data.watermarkColor;
      if (el.rimBar) el.rimBar.setAttribute('fill', data.rimHex);
      if (el.backRimBar) el.backRimBar.setAttribute('fill', data.rimHex);
      el.chipUse.setAttribute(
        'href',
        data.chipGold ? '#icon-emv-gold' : '#icon-emv-silver'
      );
      if (data.tier) {
        el.tierPill.hidden = false;
        el.tierPill.textContent = data.tier;
        el.tierPill.classList.toggle('card-tier-pill--emerald', data.tierEmerald);
      } else {
        el.tierPill.hidden = true;
      }
      el.number.textContent = data.pan;
      el.holder.textContent = data.holder;
      el.signature.textContent = data.signature;
      el.expiry.textContent = data.expiry;
      el.backLabel.textContent = data.backLabel;
      el.cvv.dataset.cvv = data.cvv;
      el.cvv.textContent = show3dCvv ? data.cvv : '•••';
    };

    const renderMetadata = (key) => {
      const data = SHOWCASE_MODELS[key];
      if (!data) return;

      el.typePill.textContent = data.typePill;
      el.feePill.textContent = data.feePill;
      el.title.textContent = data.title;
      el.desc.textContent = data.desc;

      el.specCashback.textContent = data.specs[0];
      el.specTransfers.textContent = data.specs[1];
      el.specIssue.textContent = data.specs[2];
      el.specLimit.textContent = data.specs[3];

      el.features.replaceChildren(
        ...data.features.map((item) => {
          const li = document.createElement('li');
          li.insertAdjacentHTML(
            'afterbegin',
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
          );
          const span = document.createElement('span');
          span.textContent = item;
          li.appendChild(span);
          return li;
        })
      );

      el.orderBtn.textContent = data.ctaText;
      el.orderBtn.setAttribute('data-open-modal', data.modalValue);
      updateFallbackCard(data);
    };

    // CSS Fallback Interaction
    if (showcaseCard && cardInner) {
      const toggleFallbackFlip = (e) => {
        if (e && e.target && e.target.closest('.cvv-toggle')) return;
        fallbackFlipped = !fallbackFlipped;
        syncCardFlipA11y(showcaseCard, fallbackFlipped);
        cardInner.style.transform = `rotateY(${fallbackSpinDeg + (fallbackFlipped ? 180 : 0)}deg)`;
      };
      showcaseCard.addEventListener('click', toggleFallbackFlip);
      attach3DTilt(
        showcaseStage,
        showcaseCard,
        () => Array.from(showcaseCard.querySelectorAll('.card-glare')),
        { rx: 3, ry: -6 }
      );
    }

    // Initialize Three.js WebGL Physical Card Studio
    (async () => {
      if (!webglCanvas || !showcaseStage) return;
      const THREE = await loadThree();
      if (!THREE) {
        if (fallbackWrap) fallbackWrap.hidden = false;
        webglCanvas.hidden = true;
        if (badgeOverlay) badgeOverlay.hidden = true;
        return;
      }

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas: webglCanvas,
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance'
        });
      } catch (_) {
        if (fallbackWrap) fallbackWrap.hidden = false;
        webglCanvas.hidden = true;
        if (badgeOverlay) badgeOverlay.hidden = true;
        return;
      }

      if (fallbackWrap) fallbackWrap.hidden = true;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.set(0, 0.05, 5.7);

      // Studio 3-Point Lighting
      const ambient = new THREE.AmbientLight(0xffffff, 1.05);
      const hemi = new THREE.HemisphereLight(0xf3e8ff, 0x1e0b4b, 0.85);
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
      keyLight.position.set(3.2, 4.2, 5.2);
      const purpleRim = new THREE.PointLight(0x8f33ff, 7, 16);
      purpleRim.position.set(-3.4, 2.0, -2.5);
      const limeRim = new THREE.PointLight(0x98ff4b, 4.5, 14);
      limeRim.position.set(2.8, -2.6, 2.4);
      scene.add(ambient, hemi, keyLight, purpleRim, limeRim);

      // Rounded Rectangle Helper
      const createRoundedShape = (w, h, r) => {
        const s = new THREE.Shape();
        const x = -w / 2;
        const y = -h / 2;
        s.moveTo(x + r, y);
        s.lineTo(x + w - r, y);
        s.quadraticCurveTo(x + w, y, x + w, y + r);
        s.lineTo(x + w, y + h - r);
        s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        s.lineTo(x + r, y + h);
        s.quadraticCurveTo(x, y + h, x, y + h - r);
        s.lineTo(x, y + r);
        s.quadraticCurveTo(x, y, x + r, y);
        return s;
      };

      const normalizeShapeUVs = (geom, w, h) => {
        const pos = geom.attributes.position;
        const uv = geom.attributes.uv;
        for (let i = 0; i < pos.count; i++) {
          const u = (pos.getX(i) + w / 2) / w;
          const v = (pos.getY(i) + h / 2) / h;
          uv.setXY(i, u, v);
        }
        uv.needsUpdate = true;
      };

      const cardW = 3.4;
      const cardH = 2.138;
      const cardR = 0.17;
      const cardShape = createRoundedShape(cardW, cardH, cardR);

      // Physical Card Group
      const cardGroup = new THREE.Group();
      scene.add(cardGroup);

      // Core Lime-Green Polycarbonate Edge Body
      const coreGeo = new THREE.ExtrudeGeometry(cardShape, {
        depth: 0.044,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        curveSegments: 24
      });
      coreGeo.center();
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#98FF4B'),
        emissive: new THREE.Color('#358800'),
        emissiveIntensity: 0.25,
        metalness: 0.25,
        roughness: 0.28,
        clearcoat: 0.85
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      cardGroup.add(coreMesh);

      // Dynamic Front & Back Textures
      const frontCanvas = document.createElement('canvas');
      const backCanvas = document.createElement('canvas');
      const chipCanvas = document.createElement('canvas');

      paintCardFrontCanvas(frontCanvas, SHOWCASE_MODELS.debit);
      paintCardBackCanvas(backCanvas, SHOWCASE_MODELS.debit, false);
      paintChipCanvas(chipCanvas, false);

      const frontTex = new THREE.CanvasTexture(frontCanvas);
      frontTex.colorSpace = THREE.SRGBColorSpace;
      frontTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const backTex = new THREE.CanvasTexture(backCanvas);
      backTex.colorSpace = THREE.SRGBColorSpace;
      backTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const chipTex = new THREE.CanvasTexture(chipCanvas);
      chipTex.colorSpace = THREE.SRGBColorSpace;

      const faceGeo = new THREE.ShapeGeometry(cardShape, 24);
      normalizeShapeUVs(faceGeo, cardW, cardH);

      const frontMat = new THREE.MeshPhysicalMaterial({
        map: frontTex,
        metalness: 0.16,
        roughness: 0.3,
        clearcoat: 0.9,
        clearcoatRoughness: 0.15,
        iridescence: 0.45,
        iridescenceIOR: 1.35
      });
      const frontMesh = new THREE.Mesh(faceGeo, frontMat);
      frontMesh.position.z = 0.0315;
      cardGroup.add(frontMesh);

      const backMat = new THREE.MeshPhysicalMaterial({
        map: backTex,
        metalness: 0.14,
        roughness: 0.34,
        clearcoat: 0.75,
        clearcoatRoughness: 0.2
      });
      const backMesh = new THREE.Mesh(faceGeo, backMat);
      backMesh.position.z = -0.0315;
      backMesh.rotation.y = Math.PI;
      cardGroup.add(backMesh);

      // Raised 3D Metallic EMV Chip
      const chipW = 0.42;
      const chipH = 0.31;
      const chipShape = createRoundedShape(chipW, chipH, 0.045);
      const chipGeo = new THREE.ExtrudeGeometry(chipShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        curveSegments: 10
      });
      chipGeo.center();
      const chipFaceGeo = new THREE.ShapeGeometry(chipShape, 12);
      normalizeShapeUVs(chipFaceGeo, chipW, chipH);

      const chipEdgeMat = new THREE.MeshStandardMaterial({
        color: 0xd4d4d8,
        metalness: 0.92,
        roughness: 0.22
      });
      const chipFaceMat = new THREE.MeshStandardMaterial({
        map: chipTex,
        metalness: 0.88,
        roughness: 0.24
      });

      const chipGroup = new THREE.Group();
      chipGroup.add(new THREE.Mesh(chipGeo, chipEdgeMat));
      const chipTop = new THREE.Mesh(chipFaceGeo, chipFaceMat);
      chipTop.position.z = 0.0075;
      chipGroup.add(chipTop);
      chipGroup.position.set(-1.27, -0.02, 0.036);
      cardGroup.add(chipGroup);

      // Orbit & Inertia State
      let targetRotX = 0.12;
      let targetRotY = -0.26;
      let currentRotX = 0.12;
      let currentRotY = -0.26;
      let spinOffsetY = 0;
      let isDragging = false;
      let prevX = 0;
      let prevY = 0;
      let autoSpin = false;

      const setCameraPreset = (preset) => {
        autoSpin = false;
        if (autoSpinBtn) autoSpinBtn.setAttribute('aria-pressed', 'false');
        camBtns.forEach((b) =>
          b.classList.toggle('is-active', b.dataset.camAngle === preset)
        );
        if (preset === 'front') {
          targetRotX = 0.12;
          targetRotY = spinOffsetY - 0.26;
        } else if (preset === 'edge') {
          targetRotX = 0.16;
          targetRotY = spinOffsetY + 1.32;
        } else if (preset === 'back') {
          targetRotX = 0.12;
          targetRotY = spinOffsetY + Math.PI - 0.2;
        }
      };

      webglCanvas.addEventListener('pointerdown', (e) => {
        isDragging = true;
        autoSpin = false;
        if (autoSpinBtn) autoSpinBtn.setAttribute('aria-pressed', 'false');
        camBtns.forEach((b) => b.classList.remove('is-active'));
        prevX = e.clientX;
        prevY = e.clientY;
        webglCanvas.setPointerCapture(e.pointerId);
      });

      webglCanvas.addEventListener('pointermove', (e) => {
        const rect = webglCanvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        keyLight.position.x = 2.5 + nx * 4;
        keyLight.position.y = 3.5 - ny * 3;

        if (!isDragging) return;
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;
        targetRotY += dx * 0.011;
        targetRotX = Math.max(-0.9, Math.min(0.9, targetRotX + dy * 0.009));
      });

      const stopDrag = () => {
        isDragging = false;
      };
      webglCanvas.addEventListener('pointerup', stopDrag);
      webglCanvas.addEventListener('pointercancel', stopDrag);

      webglCanvas.addEventListener('keydown', (e) => {
        const step = 0.18;
        if (e.key === 'ArrowLeft') { e.preventDefault(); targetRotY -= step; }
        if (e.key === 'ArrowRight') { e.preventDefault(); targetRotY += step; }
        if (e.key === 'ArrowUp') { e.preventDefault(); targetRotX = Math.max(-0.9, targetRotX - step); }
        if (e.key === 'ArrowDown') { e.preventDefault(); targetRotX = Math.min(0.9, targetRotX + step); }
      });

      webglApi = {
        updateCard: (key, triggerSpin) => {
          const data = SHOWCASE_MODELS[key];
          if (!data) return;
          paintCardFrontCanvas(frontCanvas, data);
          paintCardBackCanvas(backCanvas, data, show3dCvv);
          paintChipCanvas(chipCanvas, data.chipGold);
          coreMat.color.set(data.rimHex);
          chipEdgeMat.color.set(data.chipGold ? 0xe5b84b : 0xd4d4dc);
          frontTex.needsUpdate = true;
          backTex.needsUpdate = true;
          chipTex.needsUpdate = true;

          if (triggerSpin && !prefersReducedMotion()) {
            spinOffsetY += Math.PI * 2;
            targetRotY = spinOffsetY - 0.26;
            targetRotX = 0.12;
          }
          camBtns.forEach((b) =>
            b.classList.toggle('is-active', b.dataset.camAngle === 'front')
          );
        },
        updateCvv: () => {
          paintCardBackCanvas(backCanvas, SHOWCASE_MODELS[activeKey], show3dCvv);
          backTex.needsUpdate = true;
          if (show3dCvv) setCameraPreset('back');
        },
        setPreset: setCameraPreset,
        setAutoSpin: (enabled) => {
          autoSpin = Boolean(enabled);
          if (autoSpin) {
            camBtns.forEach((b) => b.classList.remove('is-active'));
          }
        }
      };

      const resize = () => {
        const w = showcaseStage.clientWidth || 420;
        const h = showcaseStage.clientHeight || 320;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z =
          camera.aspect < 1.25
            ? Math.max(5.7, 5.7 * (1.28 / Math.max(0.7, camera.aspect)))
            : 5.7;
        camera.updateProjectionMatrix();
      };
      resize();
      if ('ResizeObserver' in window) {
        new ResizeObserver(resize).observe(showcaseStage);
      } else {
        window.addEventListener('resize', resize);
      }

      let isVisible = true;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(
          (entries) => {
            isVisible = entries[0].isIntersecting;
          },
          { threshold: 0.05 }
        ).observe(showcaseStage);
      }

      const clock = new THREE.Clock();
      const renderLoop = () => {
        requestAnimationFrame(renderLoop);
        if (document.hidden || !isVisible) return;

        const t = clock.getElapsedTime();
        if (autoSpin && !isDragging && !prefersReducedMotion()) {
          targetRotY += 0.014;
        }
        currentRotX += (targetRotX - currentRotX) * 0.09;
        currentRotY += (targetRotY - currentRotY) * 0.09;

        cardGroup.rotation.x = currentRotX;
        cardGroup.rotation.y = currentRotY;
        cardGroup.position.y = prefersReducedMotion()
          ? 0
          : Math.sin(t * 1.6) * 0.055;

        renderer.render(scene, camera);
      };
      renderLoop();
    })();

    // Showcase Camera Preset Controls
    camBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const angle = btn.dataset.camAngle;
        if (webglApi) {
          webglApi.setPreset(angle);
        } else if (showcaseCard && cardInner) {
          fallbackFlipped = angle === 'back';
          syncCardFlipA11y(showcaseCard, fallbackFlipped);
          cardInner.style.transform = `rotateY(${fallbackSpinDeg + (fallbackFlipped ? 180 : 0)}deg)`;
          camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        }
      });
    });

    if (autoSpinBtn) {
      autoSpinBtn.addEventListener('click', () => {
        const next = autoSpinBtn.getAttribute('aria-pressed') !== 'true';
        autoSpinBtn.setAttribute('aria-pressed', String(next));
        if (webglApi) {
          webglApi.setAutoSpin(next);
        }
      });
    }

    if (cvv3dBtn) {
      cvv3dBtn.addEventListener('click', () => {
        show3dCvv = !show3dCvv;
        cvv3dBtn.setAttribute('aria-pressed', String(show3dCvv));
        cvv3dBtn.textContent = show3dCvv ? 'Скрыть CVV' : 'Показать CVV';
        if (webglApi) {
          webglApi.updateCvv();
        } else {
          updateFallbackCard(SHOWCASE_MODELS[activeKey]);
        }
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextKey = tab.dataset.showcaseTab;
        if (!nextKey || nextKey === activeKey) return;
        activeKey = nextKey;

        tabs.forEach((t) => {
          const selected = t.dataset.showcaseTab === nextKey;
          t.classList.toggle('is-active', selected);
          t.setAttribute('aria-selected', String(selected));
        });

        if (webglApi) {
          webglApi.updateCard(nextKey, true);
        }

        fallbackFlipped = false;
        if (!prefersReducedMotion()) {
          fallbackSpinDeg += 360;
          if (cardInner) {
            cardInner.style.transform = `rotateY(${fallbackSpinDeg}deg)`;
          }
          detailsPanel.classList.add('is-updating');
          setTimeout(() => {
            renderMetadata(nextKey);
            detailsPanel.classList.remove('is-updating');
          }, 160);
        } else {
          renderMetadata(nextKey);
        }
      });
    });

    renderMetadata('debit');
  }

  /* ========================================================================
     9. Interactive Cashback Calculator + Yearly Equivalents
     ======================================================================== */
  function initCalculator() {
    const range = document.getElementById('spendRange');
    const spendOutput = document.getElementById('spendOutput');
    const monthlyEl = document.getElementById('monthlyCashback');
    const yearlyEl = document.getElementById('yearlyCashback');
    const rateBadge = document.getElementById('effectiveRateBadge');
    const eqDelivery = document.getElementById('eqDelivery');
    const eqMobile = document.getElementById('eqMobile');

    const valMarket = document.getElementById('valMarket');
    const valPartners = document.getElementById('valPartners');
    const valBase = document.getElementById('valBase');

    const barMarket = document.getElementById('barMarket');
    const barPartners = document.getElementById('barPartners');
    const barBase = document.getElementById('barBase');

    const presetChips = Array.from(
      document.querySelectorAll('.preset-chip[data-spend]')
    );
    const profilePills = Array.from(
      document.querySelectorAll('.profile-pill[data-profile]')
    );

    if (!range || !spendOutput || !monthlyEl || !yearlyEl) return;

    const PROFILES = {
      balanced: { market: 0.25, partners: 0.35, base: 0.4 },
      market: { market: 0.5, partners: 0.25, base: 0.25 },
      daily: { market: 0.15, partners: 0.4, base: 0.45 }
    };

    let activeProfile = 'balanced';

    const update = () => {
      const spend = Number(range.value) || 7500000;
      const min = Number(range.min) || 500000;
      const max = Number(range.max) || 50000000;
      const progressPct = ((spend - min) / (max - min)) * 100;
      range.style.setProperty('--range-progress', `${progressPct.toFixed(2)}%`);

      const weights = PROFILES[activeProfile] || PROFILES.balanced;
      const earnMarket = spend * weights.market * 0.2;
      const earnPartners = spend * weights.partners * 0.1;
      const earnBase = spend * weights.base * 0.02;
      const monthlyTotal = earnMarket + earnPartners + earnBase;
      const yearlyTotal = monthlyTotal * 12;
      const effectiveRate = (monthlyTotal / spend) * 100;

      spendOutput.textContent = formatUZS(spend);
      monthlyEl.textContent = `+${formatUZS(monthlyTotal)}`;
      yearlyEl.textContent = `+${formatUZS(yearlyTotal)}`;
      rateBadge.textContent = `Эффективная ставка: ${effectiveRate.toFixed(1)}%`;

      valMarket.textContent = `+${formatUZS(earnMarket)}`;
      valPartners.textContent = `+${formatUZS(earnPartners)}`;
      valBase.textContent = `+${formatUZS(earnBase)}`;

      barMarket.style.width = `${((earnMarket / monthlyTotal) * 100).toFixed(1)}%`;
      barPartners.style.width = `${((earnPartners / monthlyTotal) * 100).toFixed(1)}%`;
      barBase.style.width = `${((earnBase / monthlyTotal) * 100).toFixed(1)}%`;

      if (eqDelivery) {
        const orders = Math.max(1, Math.round(yearlyTotal / 200000));
        eqDelivery.textContent = `~${orders} заказов в Uzum Tezkor`;
      }
      if (eqMobile) {
        eqMobile.textContent =
          yearlyTotal >= 12000000
            ? 'Новый смартфон в Uzum Market'
            : 'Связь и интернет на весь год';
      }

      presetChips.forEach((chip) => {
        chip.classList.toggle('is-active', Number(chip.dataset.spend) === spend);
      });
    };

    range.addEventListener('input', update);
    presetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        range.value = chip.dataset.spend;
        update();
      });
    });

    profilePills.forEach((pill) => {
      pill.addEventListener('click', () => {
        activeProfile = pill.dataset.profile;
        profilePills.forEach((p) => p.classList.toggle('is-active', p === pill));
        update();
      });
    });

    update();
  }

  /* ========================================================================
     10. Security Interactive Toggles & FAQ Accordion
     ======================================================================== */
  function initSecurityAndFaq() {
    const freezeBtn = document.getElementById('demoFreezeBtn');
    const freezeLabel = document.getElementById('demoFreezeLabel');
    if (freezeBtn && freezeLabel) {
      freezeBtn.addEventListener('click', () => {
        const frozen = freezeBtn.getAttribute('aria-pressed') !== 'true';
        freezeBtn.setAttribute('aria-pressed', String(frozen));
        freezeLabel.textContent = frozen ? 'Карта заморожена' : 'Карта активна';
        showToast(
          frozen
            ? 'Карта временно заморожена — списания заблокированы'
            : 'Карта снова активна'
        );
      });
    }

    const dynBtn = document.getElementById('dynCvvBtn');
    const dynDisplay = document.getElementById('dynCvvDisplay');
    if (dynBtn && dynDisplay) {
      dynBtn.addEventListener('click', () => {
        const code = Math.floor(100 + Math.random() * 900);
        dynDisplay.textContent = String(code);
        showToast(`Сгенерирован новый динамический CVV: ${code}`);
      });
    }

    const faqTriggers = document.querySelectorAll('.faq-trigger');
    faqTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        const panelId = trigger.getAttribute('aria-controls');
        const panel = panelId && document.getElementById(panelId);
        trigger.setAttribute('aria-expanded', String(!expanded));
        if (panel) panel.hidden = expanded;
      });
    });
  }

  /* ========================================================================
     11. Order Modal (with UZ Phone Mask) & Store Badge Feedback
     ======================================================================== */
  function initModalAndToasts() {
    const modal = document.getElementById('orderModal');
    const closeBtn = document.getElementById('modalCloseBtn');
    const doneBtn = document.getElementById('modalDoneBtn');
    const form = document.getElementById('orderForm');
    const formState = document.getElementById('modalFormState');
    const successState = document.getElementById('modalSuccessState');
    const successText = document.getElementById('modalSuccessText');
    const cardSelect = document.getElementById('cardSelect');
    const nameInput = document.getElementById('fullName');
    const phoneInput = document.getElementById('phoneInput');
    const formError = document.getElementById('formError');

    let lastTrigger = null;

    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        let digits = phoneInput.value.replace(/\D/g, '');
        if (digits.startsWith('998')) digits = digits.slice(3);
        digits = digits.slice(0, 9);
        if (!digits.length) {
          phoneInput.value = '';
          return;
        }
        let formatted = '+998';
        if (digits.length > 0) formatted += ' ' + digits.slice(0, 2);
        if (digits.length > 2) formatted += ' ' + digits.slice(2, 5);
        if (digits.length > 5) formatted += ' ' + digits.slice(5, 7);
        if (digits.length > 7) formatted += ' ' + digits.slice(7, 9);
        phoneInput.value = formatted;
      });
    }

    if (modal && form) {
      const openModal = (presetCard) => {
        lastTrigger = document.activeElement;
        if (cardSelect && presetCard) {
          cardSelect.value = presetCard;
        }
        formError.hidden = true;
        formState.hidden = false;
        successState.hidden = true;
        modal.hidden = false;
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        setTimeout(() => nameInput && nameInput.focus(), 50);
      };

      const closeModal = () => {
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        if (lastTrigger && typeof lastTrigger.focus === 'function') {
          lastTrigger.focus();
        }
      };

      document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-open-modal]');
        if (!trigger) return;
        openModal(trigger.getAttribute('data-open-modal'));
      });

      closeBtn && closeBtn.addEventListener('click', closeModal);
      doneBtn && doneBtn.addEventListener('click', closeModal);

      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameVal = (nameInput.value || '').trim();
        const digits = (phoneInput.value || '').replace(/\D/g, '');

        if (nameVal.length < 2) {
          formError.textContent = 'Пожалуйста, укажите имя и фамилию.';
          formError.hidden = false;
          nameInput.focus();
          return;
        }
        if (digits.length < 9) {
          formError.textContent =
            'Введите корректный номер телефона (например, +998 90 123 45 67).';
          formError.hidden = false;
          phoneInput.focus();
          return;
        }

        const chosenLabel =
          cardSelect.options[cardSelect.selectedIndex]?.text || 'карта Uzum Bank';
        formError.hidden = true;
        formState.hidden = true;
        successText.textContent = `${nameVal}, заявка на «${chosenLabel}» принята. Мы отправили SMS для завершения MyID в приложении.`;
        successState.hidden = false;
        form.reset();
      });
    }

    document.querySelectorAll('.store-badge[data-store]').forEach((badge) => {
      badge.addEventListener('click', (e) => {
        e.preventDefault();
        showToast(
          `Отсканируйте QR-код справа или найдите «Uzum Bank» в ${badge.dataset.store}`
        );
      });
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initThemeAndScroll();
    initNavigation();
    initCvvToggles();
    initHeroCards();
    initHeroWebGL();
    initBentoInteractions();
    initCardShowcase();
    initCalculator();
    initSecurityAndFaq();
    initModalAndToasts();
  });
})();
