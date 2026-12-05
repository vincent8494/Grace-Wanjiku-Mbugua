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
  // Below 981px the links live in a small panel under the header, opened by
  // the three-line button. It is a dropdown, not a drawer: the page is never
  // locked, and the panel simply closes when the visitor moves on.
  (function menu() {
    const burger = $('#navBurger');
    const links = $('#navLinks');
    if (!burger || !links) return;

    const isOpen = () => links.classList.contains('is-open');
    let openedAt = 0;

    const setOpen = (open) => {
      if (open === isOpen()) return;
      links.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) openedAt = window.scrollY;
    };
    const close = () => setOpen(false);

    burger.addEventListener('click', (e) => {
      const open = !isOpen();
      setOpen(open);
      // Opened from the keyboard (a click with no pointer): step into the
      // list, which sits before the button in the tab order.
      if (open && e.detail === 0) {
        const first = $('a', links);
        if (first) first.focus();
      }
    });

    $$('a', links).forEach((a) => a.addEventListener('click', close));

    // Dismissal: a tap anywhere else, Escape, or scrolling the page away.
    document.addEventListener('pointerdown', (e) => {
      if (isOpen() && !links.contains(e.target) && !burger.contains(e.target)) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      const inside = links.contains(document.activeElement);
      close();
      if (inside) burger.focus();
    });
    window.addEventListener('scroll', () => {
      if (isOpen() && Math.abs(window.scrollY - openedAt) > 40) close();
    }, { passive: true });

    // Rotating or crossing back to the desktop nav must not leave it open.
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
      el.style.transitionDelay = Math.min(idx * 60, 240) + 'ms';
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

  /* ─────────── Experience swipe row: position dots (phones) ─────────── */
  // On phones the cards become a horizontal, snap-scrolling row. The dots show
  // which card is in view and jump to a card when tapped. CSS hides them
  // wherever the cards are a grid, so nothing here needs to know the layout.
  (function cardDots() {
    const track = $('.cards');
    const cards = track ? $$('.card', track) : [];
    if (cards.length < 2) return;

    const nav = document.createElement('div');
    nav.className = 'cards__dots';
    const dots = cards.map((card, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show experience ' + (i + 1) + ' of ' + cards.length);
      b.addEventListener('click', () => {
        track.scrollTo({
          left: card.offsetLeft - cards[0].offsetLeft,
          behavior: reduced ? 'auto' : 'smooth'
        });
      });
      nav.appendChild(b);
      return b;
    });
    track.after(nav);

    let pending = 0;
    const sync = () => {
      pending = 0;
      const x = track.scrollLeft;
      let current = 0, best = Infinity;
      cards.forEach((card, i) => {
        const d = Math.abs(card.offsetLeft - cards[0].offsetLeft - x);
        if (d < best) { best = d; current = i; }
      });
      // The last card can never reach the start edge, so the end of the
      // row counts as the last card.
      const scrollable = track.scrollWidth > track.clientWidth + 4;
      if (scrollable && x + track.clientWidth >= track.scrollWidth - 4) current = cards.length - 1;
      dots.forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
    };
    track.addEventListener('scroll', () => {
      if (!pending) pending = requestAnimationFrame(sync);
    }, { passive: true });
    window.addEventListener('resize', sync);
    sync();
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
