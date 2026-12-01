/* ==========================================================================
   Designbyanup — Main JavaScript
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  /* ------------------------------------------------------------------------
     1. Sticky Navbar & Active Section Highlighting
     ------------------------------------------------------------------------ */
  const navbar = document.getElementById('navbar');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');
  const scrollTopBtn = document.getElementById('scrollTopBtn');

  const handleScroll = () => {
    const scrollY = window.scrollY;

    if (scrollY > 40) {
      navbar.classList.add('sticky');
    } else {
      navbar.classList.remove('sticky');
    }

    if (scrollY > 300) {
      scrollTopBtn.classList.add('visible');
    } else {
      scrollTopBtn.classList.remove('visible');
    }

    let currentId = 'home';
    sections.forEach((sec) => {
      const top = sec.offsetTop - 130;
      const height = sec.offsetHeight;
      if (scrollY >= top && scrollY < top + height) {
        currentId = sec.getAttribute('id');
      }
    });

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
    });
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ------------------------------------------------------------------------
     2. Mobile Navbar Toggle
     ------------------------------------------------------------------------ */
  const navbarToggler = document.getElementById('navbarToggler');
  const navbarNav = document.getElementById('navbarNav');

  navbarToggler.addEventListener('click', () => {
    const isOpen = navbarNav.classList.toggle('open');
    navbarToggler.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      navbarNav.classList.remove('open');
      navbarToggler.setAttribute('aria-expanded', 'false');
    });
  });

  /* ------------------------------------------------------------------------
     3. Hero Typewriter Animation
     ------------------------------------------------------------------------ */
  const typewriterEl = document.getElementById('typewriterText');
  let roles = [
    'GRAPHIC DESIGNER',
    'MOTION GRAPHIC DESIGNER',
    'CREATIVE DESIGNER',
    'E-COMMERCE DESIGNER'
  ];

  let roleIndex = 0;
  let charIndex = roles[0].length;
  let isDeleting = true;

  const typeTick = () => {
    const currentRole = roles[roleIndex] || roles[0];

    if (isDeleting) {
      charIndex--;
      typewriterEl.textContent = currentRole.substring(0, charIndex);
      if (charIndex === 0) {
        isDeleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        setTimeout(typeTick, 350);
        return;
      }
      setTimeout(typeTick, 45);
    } else {
      charIndex++;
      typewriterEl.textContent = currentRole.substring(0, charIndex);
      if (charIndex === currentRole.length) {
        isDeleting = true;
        setTimeout(typeTick, 1800);
        return;
      }
      setTimeout(typeTick, 85);
    }
  };

  setTimeout(typeTick, 1800);

  /* ------------------------------------------------------------------------
     4. Hero Particle Constellation Canvas
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('particlesCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let particles = [];
    const particleCount = 55;
    const maxDist = 140;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement.offsetWidth;
      canvas.height = canvas.parentElement.offsetHeight;
    };

    const createParticles = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.65,
          vy: (Math.random() - 0.5) * 0.65,
          r: Math.random() * 1.8 + 1
        });
      }
    };

    const drawParticles = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDist) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - dist / maxDist) * 0.16})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(drawParticles);
    };

    resizeCanvas();
    createParticles();
    drawParticles();

    window.addEventListener('resize', () => {
      resizeCanvas();
      createParticles();
    });
  }

  /* ------------------------------------------------------------------------
     5. Portfolio Category Filtering
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const portfolioEmptyMsg = document.getElementById('portfolioEmptyMsg');
  let currentFilter = 'all';

  const applyFilter = (filter) => {
    currentFilter = filter;
    let visibleCount = 0;
    document.querySelectorAll('.portfolio-item').forEach((item) => {
      const category = item.getAttribute('data-category');
      const showInAll = item.getAttribute('data-all') !== 'false';
      const visible = filter === 'all' ? showInAll : category === filter;
      item.classList.toggle('hidden', !visible);
      if (visible) visibleCount++;
    });
    if (portfolioEmptyMsg) {
      portfolioEmptyMsg.classList.toggle('visible', visibleCount === 0);
    }
  };

  applyFilter('all');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  /* ------------------------------------------------------------------------
     6. Project Preview Lightbox Slider
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('projectModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalClose = document.getElementById('modalClose');
  const modalPrev = document.getElementById('modalPrev');
  const modalNext = document.getElementById('modalNext');
  const modalMedia = document.getElementById('modalMedia');
  const modalSizePills = document.getElementById('modalSizePills');

  let activeSlides = [];
  let currentIndex = 0;
  let emailerWidth = 0; // 0 = Fit full height

  const applyEmailerWidth = () => {
    const img = modalMedia.querySelector('img');
    if (!img || !modalMedia.classList.contains('is-emailer')) return;
    if (emailerWidth <= 0) {
      modalMedia.classList.remove('is-zoomed');
      img.style.width = '';
    } else {
      modalMedia.classList.add('is-zoomed');
      img.style.width = `${emailerWidth}px`;
    }
  };

  const resetEmailerZoom = () => {
    emailerWidth = 0;
    modalMedia.scrollTop = 0;
    modalMedia.scrollLeft = 0;
    modalMedia.classList.remove('is-zoomed');
    applyEmailerWidth();
  };

  const renderSlide = (index) => {
    if (!activeSlides.length) return;
    currentIndex = (index + activeSlides.length) % activeSlides.length;
    const slide = activeSlides[currentIndex];

    modalMedia.innerHTML = '';
    const isEmailer = slide.type === 'emailer';
    modalMedia.classList.toggle('is-emailer', isEmailer);
    resetEmailerZoom();

    if (slide.type === 'video' && slide.src) {
      const video = document.createElement('video');
      video.src = slide.src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      modalMedia.appendChild(video);
    } else if (slide.src) {
      const img = document.createElement('img');
      img.src = slide.src;
      img.alt = slide.title || slide.label || 'Project preview';
      if (isEmailer) {
        img.addEventListener('click', (e) => {
          e.stopPropagation();
          if (emailerWidth <= 0) {
            const rect = img.getBoundingClientRect();
            const clickRatioY = rect.height ? (e.clientY - rect.top) / rect.height : 0;
            emailerWidth = Math.min(820, Math.round(window.innerWidth * 0.82));
            applyEmailerWidth();
            requestAnimationFrame(() => {
              modalMedia.scrollTop = Math.max(0, img.offsetHeight * clickRatioY - modalMedia.clientHeight / 2);
            });
          } else {
            resetEmailerZoom();
          }
        });
      }
      modalMedia.appendChild(img);
    }

    modalSizePills.querySelectorAll('.modal-size-pill').forEach((pill, i) => {
      pill.classList.toggle('active', i === currentIndex);
    });
  };

  // Ctrl+Wheel (or trackpad pinch) zooms actual native image width without pixelation or horizontal float
  modalMedia.addEventListener('wheel', (e) => {
    if (!modal.classList.contains('open') || !modalMedia.classList.contains('is-emailer')) return;
    if (!e.ctrlKey) return;
    const img = modalMedia.querySelector('img');
    if (!img) return;
    e.preventDefault();

    const maxW = Math.min(1080, Math.round(window.innerWidth * 0.86));
    const currentW = emailerWidth > 0 ? emailerWidth : Math.round(img.getBoundingClientRect().width);
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    const nextW = Math.round(currentW * factor);

    if (nextW <= Math.round(window.innerHeight * 0.22)) {
      resetEmailerZoom();
      return;
    }

    emailerWidth = Math.min(maxW, Math.max(200, nextW));
    applyEmailerWidth();
  }, { passive: false });

  const renderPills = (hasLabels) => {
    modalSizePills.innerHTML = '';
    if (!hasLabels) return;
    activeSlides.forEach((slide, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'modal-size-pill';
      btn.textContent = slide.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        renderSlide(i);
      });
      modalSizePills.appendChild(btn);
    });
  };

  const openModalFromTrigger = (trigger) => {
    const type = trigger.getAttribute('data-type');
    if (type === 'gallery') {
      try {
        activeSlides = JSON.parse(trigger.getAttribute('data-slides') || '[]').map((s) => ({
          type: s.type || (/\.(mp4|webm|mov)(\?|$)/i.test(s.src || '') ? 'video' : 'image'),
          src: s.src,
          label: s.label,
          title: trigger.getAttribute('data-title')
        }));
      } catch {
        activeSlides = [];
      }
      renderPills(true);
      renderSlide(0);
    } else {
      const visibleTriggers = Array.from(document.querySelectorAll('.portfolio-item:not(.hidden) .preview-trigger'));
      activeSlides = visibleTriggers.map((t) => ({
        type: t.getAttribute('data-type'),
        src: t.getAttribute('data-src'),
        title: t.getAttribute('data-title')
      }));
      renderPills(false);
      const idx = visibleTriggers.indexOf(trigger);
      renderSlide(idx >= 0 ? idx : 0);
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  };

  const closeModal = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modalMedia.innerHTML = '';
    modalMedia.classList.remove('is-emailer', 'is-zoomed', 'is-dragging');
    modalSizePills.innerHTML = '';
  };

  const bindPortfolioBoxes = () => {
    document.querySelectorAll('.portfolio-box').forEach((box) => {
      if (box.dataset.bound === 'true') return;
      box.dataset.bound = 'true';
      box.addEventListener('click', (e) => {
        e.preventDefault();
        const trigger = box.querySelector('.preview-trigger');
        if (trigger) openModalFromTrigger(trigger);
      });
    });
  };

  bindPortfolioBoxes();

  window.PortfolioApp = {
    setHeroRoles: (newRoles) => {
      if (Array.isArray(newRoles) && newRoles.length > 0) {
        roles = newRoles;
        roleIndex = 0;
      }
    },
    applyFilter: (filter) => applyFilter(filter),
    refreshPortfolio: () => {
      bindPortfolioBoxes();
      applyFilter(currentFilter);
    }
  };

  modalPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    renderSlide(currentIndex - 1);
  });

  modalNext.addEventListener('click', (e) => {
    e.stopPropagation();
    renderSlide(currentIndex + 1);
  });

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') renderSlide(currentIndex - 1);
    if (e.key === 'ArrowRight') renderSlide(currentIndex + 1);
  });

  /* ------------------------------------------------------------------------
     7. Contact Form Submission (Instant Save to Supabase + Email Relay)
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = contactForm.querySelector('.contact-btn');
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const subject = document.getElementById('contactSubject').value.trim();
    const message = document.getElementById('contactMessage').value.trim();

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    formStatus.textContent = '';

    try {
      let saved = false;
      if (window.supabase && window.SUPABASE_URL && window.SUPABASE_KEY) {
        const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
        const { error } = await sb.from('portfolio_items').insert({
          title: `${name} — ${subject}`,
          category: 'contact',
          media_type: 'contact_message',
          media_url: email,
          slides: [{ label: 'message', src: message }],
          show_in_all: false
        });
        if (!error) saved = true;
      }

      if (!saved) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 6000);
        const resp = await fetch('https://formsubmit.co/ajax/anupdesigner587@gmail.com', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name, email, subject, message }),
          signal: ctrl.signal
        });
        clearTimeout(t);
        if (!resp.ok) throw new Error('Failed');
      }

      formStatus.textContent = `Thank you${name ? `, ${name}` : ''}! Your message has been sent to Anup.`;
      contactForm.reset();
    } catch {
      formStatus.textContent = 'Could not send right now. Please email anupdesigner587@gmail.com directly.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Touch Here';
    }
  });

  /* ------------------------------------------------------------------------
     8. Custom Cursor
     ------------------------------------------------------------------------ */
  const cursor = document.getElementById('customCursor');
  if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('mousemove', (e) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    });

    document.querySelectorAll('a, button, input, textarea').forEach((el) => {
      el.addEventListener('mouseenter', () => cursor.classList.add('cursor-hover'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('cursor-hover'));
    });
  }

  /* ------------------------------------------------------------------------
     9. Mobile Services Auto-Slider (Horizontal Carousel + Indicator Dots)
     ------------------------------------------------------------------------ */
  const servicesGrid = document.querySelector('.services-grid');
  const serviceDotsEl = document.getElementById('serviceDots');
  if (servicesGrid) {
    const cards = Array.from(servicesGrid.querySelectorAll('.service-card'));
    let serviceSlideIdx = 0;
    let serviceTimer = null;

    if (serviceDotsEl && cards.length) {
      serviceDotsEl.innerHTML = '';
      cards.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `service-dot${i === 0 ? ' active' : ''}`;
        dot.setAttribute('aria-label', `Service ${i + 1}`);
        dot.addEventListener('click', () => {
          serviceSlideIdx = i;
          servicesGrid.scrollTo({
            left: cards[i].offsetLeft - servicesGrid.offsetLeft,
            behavior: 'smooth'
          });
          updateDots(i);
        });
        serviceDotsEl.appendChild(dot);
      });
    }

    const updateDots = (activeIdx) => {
      if (!serviceDotsEl) return;
      serviceDotsEl.querySelectorAll('.service-dot').forEach((d, idx) => {
        d.classList.toggle('active', idx === activeIdx);
      });
    };

    const advanceServiceSlider = () => {
      if (window.innerWidth > 767 || !cards.length) return;
      serviceSlideIdx = (serviceSlideIdx + 1) % cards.length;
      servicesGrid.scrollTo({
        left: cards[serviceSlideIdx].offsetLeft - servicesGrid.offsetLeft,
        behavior: 'smooth'
      });
      updateDots(serviceSlideIdx);
    };

    const startServiceSlider = () => {
      if (serviceTimer) clearInterval(serviceTimer);
      serviceTimer = setInterval(advanceServiceSlider, 3000);
    };

    startServiceSlider();
    servicesGrid.addEventListener('touchstart', () => clearInterval(serviceTimer), { passive: true });
    servicesGrid.addEventListener('touchend', startServiceSlider, { passive: true });
  }
});
