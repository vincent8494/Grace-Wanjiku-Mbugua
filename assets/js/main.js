/* ═══════════════════════════════════════════════════════════
   Grace Wanjiku Mbugua — Portfolio interactions
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const $  = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ─────────── Preloader ─────────── */
  (function preloader() {
    const el = $('#preloader');
    if (!el) return;
    const bar = $('.preloader__bar span', el);
    let pct = 0;

    const tick = setInterval(() => {
      pct = Math.min(pct + Math.random() * 18, 100);
      if (bar) bar.style.width = pct + '%';
      if (pct === 100) clearInterval(tick);
    }, 130);

    const finish = () => {
      if (bar) bar.style.width = '100%';
      setTimeout(() => {
        el.classList.add('is-done');
        document.body.classList.add('is-loaded');
        startTyping();
      }, 380);
    };

    window.addEventListener('load', finish);
    // Never leave a visitor staring at the loader if an asset stalls.
    setTimeout(finish, 3500);
  })();

  /* ─────────── Scroll progress + sticky nav + back-to-top ─────────── */
  const nav = $('#nav');
  const bar = $('#scrollBar');
  const toTop = $('#toTop');

  // Separate on/off thresholds. With a single threshold the header flipped
  // state every time a mobile browser's URL bar nudged the scroll position
  // across it, so the bar visibly grew and shrank on every small scroll.
  const STUCK_ON = 72;
  const STUCK_OFF = 24;
  let stuck = false;
  let topShown = false;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';

    if (nav) {
      if (!stuck && y > STUCK_ON) { stuck = true; nav.classList.add('is-stuck'); }
      else if (stuck && y < STUCK_OFF) { stuck = false; nav.classList.remove('is-stuck'); }
    }

    if (toTop) {
      if (!topShown && y > 640) { topShown = true; toTop.classList.add('is-on'); }
      else if (topShown && y < 520) { topShown = false; toTop.classList.remove('is-on'); }
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
    );
  }

  /* ─────────── Mobile menu ─────────── */
  (function menu() {
    const burger = $('#navBurger');
    const links = $('#navLinks');
    if (!burger || !links) return;

    let savedScroll = 0;

    // Freeze the page behind the drawer. Pinning body with a negative offset
    // (rather than overflow:hidden alone) is what actually holds the position
    // on iOS, which otherwise keeps scrolling underneath the open menu.
    const lock = () => {
      savedScroll = window.scrollY;
      document.body.style.top = -savedScroll + 'px';
      document.body.classList.add('nav-open');
    };

    const unlock = () => {
      if (!document.body.classList.contains('nav-open')) return;
      document.body.classList.remove('nav-open');
      document.body.style.top = '';
      window.scrollTo(0, savedScroll);
    };

    const setOpen = (open) => {
      links.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      if (open) lock(); else unlock();
    };

    const close = () => setOpen(false);

    burger.addEventListener('click', () => setOpen(!links.classList.contains('is-open')));

    $$('a', links).forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && close());

    // Rotating to landscape or crossing back to the desktop nav must not
    // leave a half-open drawer or a locked page behind.
    let lastWidth = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastWidth) return; // ignore URL-bar height changes
      lastWidth = window.innerWidth;
      close();
    });
  })();

  /* ─────────── Scroll-spy ─────────── */
  (function scrollSpy() {
    const sections = $$('main section[id]');
    const links = $$('#navLinks a[href^="#"]');
    if (!sections.length || !links.length) return;

    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          links.forEach((a) =>
            a.classList.toggle('is-active', a.getAttribute('href') === '#' + id)
          );
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((s) => spy.observe(s));
  })();

  /* ─────────── Reveal on scroll ─────────── */
  (function reveals() {
    const items = $$('.reveal, .comp');
    if (!items.length) return;

    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const show = (el) => {
      // Stagger siblings within the same group for a softer cascade.
      const group = el.parentElement ? Array.from(el.parentElement.children) : [el];
      const idx = Math.max(0, group.indexOf(el));
      el.style.transitionDelay = Math.min(idx * 90, 540) + 'ms';
      el.classList.add('is-in');
    };

    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          show(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    items.forEach((el) => {
      // Anything already on screen is shown right away rather than waiting
      // on the first observer callback — the fold must never sit blank.
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) show(el);
      else io.observe(el);
    });
  })();

  /* ─────────── Hand-drawn SVG strokes ─────────── */
  (function strokes() {
    $$('.draw').forEach((path) => {
      try {
        const len = path.getTotalLength();
        path.style.setProperty('--len', len);
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = reduced ? 0 : len;
      } catch (e) {
        /* getTotalLength is unavailable on hidden SVGs in some browsers */
      }
    });
  })();

  /* ─────────── Rotating job-title typewriter ─────────── */
  let typingStarted = false;
  function startTyping() {
    if (typingStarted || reduced) {
      const t = $('#typeTarget');
      if (t && !t.textContent) t.textContent = 'Finance Professional.';
      typingStarted = true;
      return;
    }
    typingStarted = true;

    const target = $('#typeTarget');
    if (!target) return;

    // Each entry follows "I'm a ", so every one has to read as a singular
    // noun phrase — "I'm a Banking Operations Support." does not.
    const words = [
      'Finance Assistant.',
      'Focus System Trainer.',
      'Financial Analyst.',
      'Banking Operations Assistant.',
      'Detail-Oriented Team Player.',
      'Customer-Focused Professional.'
    ];

    let w = 0, c = 0, deleting = false;

    (function loop() {
      const word = words[w];
      c += deleting ? -1 : 1;
      target.textContent = word.slice(0, c);

      let wait = deleting ? 45 : 85;
      if (!deleting && c === word.length) {
        wait = 1900;
        deleting = true;
      } else if (deleting && c === 0) {
        deleting = false;
        w = (w + 1) % words.length;
        wait = 320;
      }
      setTimeout(loop, wait);
    })();
  }
  // Fallback in case `load` already fired before this script ran.
  if (document.readyState === 'complete') startTyping();

  /* ─────────── Counting stats ─────────── */
  (function counters() {
    const nums = $$('.stat__num');
    if (!nums.length) return;

    const run = (el) => {
      const end = parseFloat(el.dataset.count) || 0;
      if (reduced) { el.textContent = end; return; }
      const dur = 1500;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        // ease-out-cubic
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          run(e.target);
          obs.unobserve(e.target);
        });
      },
      { threshold: 0.5 }
    );
    nums.forEach((n) => io.observe(n));
  })();

  /* ─────────── Experience cards: expand + pointer glow ─────────── */
  (function cards() {
    $$('.card').forEach((card) => {
      const btn = $('.card__more', card);

      const toggle = () => {
        const open = card.classList.toggle('is-open');
        if (btn) {
          btn.setAttribute('aria-expanded', String(open));
          btn.textContent = open ? 'Show less' : 'Learn more';
        }
      };

      if (btn) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggle();
        });
      }

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });

      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
      });
    });
  })();

  /* ─────────── Cursor glow + portrait parallax ─────────── */
  (function pointerFX() {
    const glow = $('#cursorGlow');
    const photo = $('#heroPhoto');
    if (reduced || window.matchMedia('(pointer: coarse)').matches) return;

    let tx = 0, ty = 0, cx = 0, cy = 0, nx = 0, ny = 0;

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      nx = (e.clientX / window.innerWidth - 0.5) * 2;
      ny = (e.clientY / window.innerHeight - 0.5) * 2;
      if (glow) glow.classList.add('is-on');
    });

    (function raf() {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      if (glow) glow.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (photo) {
        photo.style.transform =
          `translate3d(${nx * 12}px, ${ny * 12}px, 0) rotate(${nx * 2}deg)`;
      }
      requestAnimationFrame(raf);
    })();
  })();

  /* ─────────── Drifting petals ─────────── */
  (function petals() {
    const canvas = $('#petals');
    if (!canvas || reduced) return;

    const ctx = canvas.getContext('2d');
    const colors = ['rgba(197,155,39,', 'rgba(167,127,28,', 'rgba(100,116,139,'];
    let w, h, items = [];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = w < 700 ? 16 : 34;
      items = Array.from({ length: count }, () => spawn(true));
    }

    function spawn(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -20,
        r: 1.2 + Math.random() * 2.8,
        vy: 0.18 + Math.random() * 0.55,
        vx: -0.24 + Math.random() * 0.48,
        a: 0.18 + Math.random() * 0.42,
        c: colors[(Math.random() * colors.length) | 0],
        phase: Math.random() * Math.PI * 2
      };
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      items.forEach((p, i) => {
        p.y += p.vy;
        p.phase += 0.012;
        p.x += p.vx + Math.sin(p.phase) * 0.4;
        if (p.y > h + 20 || p.x < -20 || p.x > w + 20) items[i] = spawn(false);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c + p.a + ')';
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.c + '0.6)';
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      requestAnimationFrame(frame);
    }

    // Mobile browsers fire resize every time the URL bar slides in or out.
    // Rebuilding the field on each one made the background visibly twitch, so
    // only a real width change (or a settled height change) rebuilds it.
    let lastW = 0, t;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastW) return;
      clearTimeout(t);
      t = setTimeout(() => { lastW = window.innerWidth; resize(); }, 150);
    });
    resize();
    lastW = window.innerWidth;
    frame();
  })();

  /* ─────────── Contact form → POSTs to /api/contact (Resend) ─────────── */
  (function form() {
    const f = $('#contactForm');
    if (!f) return;
    const note = $('#formNote');
    const submit = $('#formSubmit');

    const say = (msg, kind) => {
      if (!note) return;
      note.textContent = msg;
      note.className = 'form-note' + (kind ? ' is-' + kind : '');
    };

    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#cName').value.trim();
      const email = $('#cEmail').value.trim();
      const subject = $('#cSubject').value.trim();
      const message = $('#cMessage').value.trim();

      let bad = false;
      [['#cName', name], ['#cEmail', email], ['#cMessage', message]].forEach(([sel, val]) => {
        const field = $(sel).parentElement;
        const empty = !val;
        field.classList.toggle('is-error', empty);
        if (empty) bad = true;
      });

      if (!bad && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        $('#cEmail').parentElement.classList.add('is-error');
        say('That email address does not look right.', 'bad');
        return;
      }

      if (bad) {
        say('Please fill in your name, email and message.', 'bad');
        return;
      }

      if (submit) {
        submit.disabled = true;
        submit.textContent = 'Sending…';
      }
      say('Sending your message…');

      const done = (msg, kind) => {
        say(msg, kind);
        if (submit) {
          submit.disabled = false;
          submit.textContent = 'Send message';
        }
      };

      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name,
          email: email,
          subject: subject,
          message: message,
          company: $('#cCompany') ? $('#cCompany').value : ''
        })
      })
        .then((res) =>
          res.json().catch(() => ({})).then((data) => ({ ok: res.ok, status: res.status, data }))
        )
        .then(({ ok, status, data }) => {
          if (ok) {
            done("Thank you — your message is on its way. I'll reply soon.", 'ok');
            f.reset();
            return;
          }
          // A static preview (no serverless runtime) has no /api route.
          if (status === 404 || status === 405) {
            done(
              'The form only sends on the live site. Meanwhile, email mbuguagrace433@gmail.com directly.',
              'bad'
            );
            return;
          }
          done(data.error || 'Something went wrong. Please try again in a moment.', 'bad');
        })
        .catch(() =>
          done(
            'Could not reach the server. Please check your connection, or email mbuguagrace433@gmail.com.',
            'bad'
          )
        );
    });

    $$('input, textarea', f).forEach((el) =>
      el.addEventListener('input', () => el.parentElement.classList.remove('is-error'))
    );
  })();

  /* ─────────── Theme toggle (light / dark) ─────────── */
  (function theme() {
    const root = document.documentElement;
    const btn = $('#themeToggle');
    const meta = $('meta[name="theme-color"]');
    const COLORS = { light: '#F8FAFC', dark: '#0B1120' };

    const current = () => (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

    const apply = (t) => {
      root.setAttribute('data-theme', t);
      if (meta) meta.setAttribute('content', COLORS[t]);
      if (btn) btn.setAttribute('aria-label', 'Switch to ' + (t === 'dark' ? 'light' : 'dark') + ' mode');
    };

    // Sync button label with whatever the head script resolved.
    apply(current());

    if (btn) {
      btn.addEventListener('click', () => {
        const next = current() === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', next); } catch (e) {}
        apply(next);
      });
    }

    // Follow the system setting live, unless the visitor has chosen explicitly.
    const mq = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
    if (mq && mq.addEventListener) {
      mq.addEventListener('change', (e) => {
        let saved = null;
        try { saved = localStorage.getItem('theme'); } catch (_) {}
        if (saved === 'light' || saved === 'dark') return;
        apply(e.matches ? 'dark' : 'light');
      });
    }
  })();

  /* ─────────── Footer year ─────────── */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
