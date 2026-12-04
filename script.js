'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initConstellationBackground();
  initMobileNavigation();
  initActiveNavTracking();
  initOrbitInteraction();
  initProjectFilter();
  initResumePrint();
  initContactForm();
});

/**
 * Fine constellation / node network background rendered on canvas
 */
function initConstellationBackground() {
  const canvas = document.getElementById('constellation-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let nodes = [];
  let animationFrameId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = Math.max(24, Math.min(58, Math.floor((width * height) / 28000)));
    nodes = Array.from({ length: targetCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      radius: 1.1 + Math.random() * 1.4,
    }));
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);
    const maxDist = 145;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (!prefersReducedMotion) {
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;
      }

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);

        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * 0.22;
          ctx.strokeStyle = `rgba(244, 114, 182, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = 'rgba(255, 62, 165, 0.45)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!prefersReducedMotion) {
      animationFrameId = window.requestAnimationFrame(drawFrame);
    }
  }

  resize();
  drawFrame();

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resize();
      if (prefersReducedMotion) drawFrame();
    }, 140);
  });

  window.addEventListener('beforeunload', () => {
    if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId);
  });
}

/**
 * Accessible mobile navigation drawer toggle
 */
function initMobileNavigation() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (!toggleBtn || !drawer) return;

  const closeDrawer = () => {
    drawer.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-label', 'Open navigation menu');
  };

  toggleBtn.addEventListener('click', () => {
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    drawer.hidden = isExpanded;
    toggleBtn.setAttribute('aria-expanded', String(!isExpanded));
    toggleBtn.setAttribute(
      'aria-label',
      isExpanded ? 'Open navigation menu' : 'Close navigation menu'
    );
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeDrawer);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !drawer.hidden) {
      closeDrawer();
      toggleBtn.focus();
    }
  });
}

/**
 * Highlights active section in the top navigation bar while scrolling
 */
function initActiveNavTracking() {
  const navLinks = Array.from(document.querySelectorAll('.main-nav .nav-link'));
  const sections = navLinks
    .map((link) => {
      const targetId = link.getAttribute('href');
      return targetId ? document.querySelector(targetId) : null;
    })
    .filter(Boolean);

  if (!sections.length) return;

  const setActive = (id) => {
    navLinks.forEach((link) => {
      const matches = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', matches);
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      });
    },
    {
      rootMargin: '-35% 0px -55% 0px',
      threshold: 0.01,
    }
  );

  sections.forEach((section) => observer.observe(section));
}

/**
 * Interactive hover/click readout for hero orbital skill pills
 */
function initOrbitInteraction() {
  const pills = Array.from(document.querySelectorAll('.orbit-pill'));
  const readout = document.getElementById('orbit-focus-readout');
  if (!pills.length || !readout) return;

  const defaultText = readout.textContent || 'Analytical Core';

  const activatePill = (pill) => {
    pills.forEach((item) => item.classList.remove('is-active'));
    pill.classList.add('is-active');
    const info = pill.getAttribute('data-node-info');
    if (info) readout.textContent = info;
  };

  const resetPills = () => {
    pills.forEach((item) => item.classList.remove('is-active'));
    readout.textContent = defaultText;
  };

  pills.forEach((pill) => {
    pill.addEventListener('mouseenter', () => activatePill(pill));
    pill.addEventListener('focus', () => activatePill(pill));
    pill.addEventListener('click', () => activatePill(pill));
    pill.addEventListener('mouseleave', resetPills);
    pill.addEventListener('blur', resetPills);
  });
}

/**
 * Interactive domain filtering on Projects section
 */
function initProjectFilter() {
  const tabs = Array.from(document.querySelectorAll('.filter-tab'));
  const cards = Array.from(document.querySelectorAll('.project-card'));
  if (!tabs.length || !cards.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.getAttribute('data-filter') || 'all';

      tabs.forEach((item) => {
        const isSelected = item === tab;
        item.classList.toggle('active', isSelected);
        item.setAttribute('aria-selected', String(isSelected));
      });

      cards.forEach((card) => {
        const category = card.getAttribute('data-category');
        const visible = filter === 'all' || category === filter;
        card.classList.toggle('is-hidden', !visible);
      });
    });
  });
}

/**
 * Triggers native browser Print / Save as PDF with dedicated @media print styles
 */
function initResumePrint() {
  const printBtn = document.getElementById('print-resume-btn');
  if (!printBtn) return;

  printBtn.addEventListener('click', () => {
    window.print();
  });
}

/**
 * Validates contact form fields and displays an accessible confirmation message
 */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('form-feedback');
  if (!form || !feedback) return;

  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');
  const messageInput = document.getElementById('contact-message');

  const showFeedback = (type, text) => {
    feedback.className = `form-feedback ${type === 'success' ? 'is-success' : 'is-error'}`;
    feedback.textContent = text;
    feedback.hidden = false;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const message = messageInput ? messageInput.value.trim() : '';

    if (!name || !email || !message) {
      showFeedback('error', 'Please fill in your name, email address, and message before sending.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      showFeedback('error', 'Please enter a valid email address so Gowrishankar can reply.');
      if (emailInput) emailInput.focus();
      return;
    }

    showFeedback(
      'success',
      `Thank you, ${name}! Your message has been recorded for Gowrishankar H (sankergori181@gmail.com).`
    );
    form.reset();
  });
}
