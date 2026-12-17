/* Motion for the Shapers Festival page.
   Quiet and consistent: the wordmark settles, section labels slide in, body
   copy rises line by line, the facts and project cards stagger, each photo
   settles into its feather eye, the map and feathers drift, and the RSVP
   envelope opens once and ends in a usable form.

   Everything degrades: with reduced motion or no JS the page is complete
   and still. Nothing here is required to read or to RSVP. */
(function () {
  'use strict';

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* tells the safety net in <head> that this file ran */
  document.documentElement.classList.add('motion-ready');

  /* ---------- the RSVP envelope ---------- */
  var env = document.getElementById('rsvp-env');
  var letter = env && env.querySelector('.env-letter');

  function openEnvelope() {
    if (env && !env.classList.contains('is-open')) { env.classList.add('is-open'); }
  }

  function tuckLetter() {
    if (!env || !letter) { return; }
    /* the closed letter sits fully behind the envelope body, so it is
       pushed down by its own height before the sequence starts */
    env.style.setProperty('--tuck', Math.round(letter.offsetHeight + 8) + 'px');
  }

  if (env && letter) {
    if (reduced || !hasIO) {
      openEnvelope();
    } else {
      tuckLetter();
      env.classList.add('env-anim');
      window.addEventListener('resize', tuckLetter);
      var envObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            openEnvelope();
            envObserver.disconnect();
          }
        });
      }, { threshold: 0.28 });
      envObserver.observe(env);
      /* a section this far down may already be on screen on a tall display */
      if (env.getBoundingClientRect().top < window.innerHeight * 0.72) { openEnvelope(); }
    }
  }

  if (reduced) { return; }

  /* ---------- one observer helper ---------- */
  var watched = [];
  function watch(el, cls, opts) {
    if (!el) { return; }
    if (!hasIO) { el.classList.add(cls); return; }
    watched.push({ el: el, cls: cls, opts: opts });
  }
  function runWatchers() {
    if (!watched.length) { return; }
    if (!hasIO) {
      watched.forEach(function (w) { w.el.classList.add(w.cls); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add(entry.target.getAttribute('data-in-class'));
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    watched.forEach(function (w) {
      w.el.setAttribute('data-in-class', w.cls);
      observer.observe(w.el);
    });
  }

  /* ---------- hero: wordmark settles, lines rise ---------- */
  var lockup = document.querySelector('.lockup');
  var heroLine = document.querySelector('.hero-line');
  requestAnimationFrame(function () {
    if (lockup) { lockup.classList.add('in'); }
    if (heroLine) { heroLine.classList.add('in'); }
  });

  /* ---------- body copy: split into lines, rise in sequence ---------- */
  function splitLines(el) {
    if (!el || el.getAttribute('data-split')) { return; }
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) { return; }
    el.setAttribute('data-split', '1');
    var words = text.split(' ');
    var frag = document.createDocumentFragment();
    words.forEach(function (word, i) {
      var span = document.createElement('span');
      span.className = 'w';
      span.textContent = word;
      frag.appendChild(span);
      if (i < words.length - 1) { frag.appendChild(document.createTextNode(' ')); }
    });
    el.textContent = '';
    el.appendChild(frag);
    el.classList.add('split');

    /* group words into visual lines so each line rises together */
    var spans = el.querySelectorAll('.w');
    var line = -1, prevTop = null;
    for (var i = 0; i < spans.length; i++) {
      var top = spans[i].offsetTop;
      if (prevTop === null || Math.abs(top - prevTop) > 3) { line++; prevTop = top; }
      spans[i].style.setProperty('--ln', line);
    }
  }

  var copy = [].slice.call(document.querySelectorAll('.statement.reveal, .kicker.reveal'));
  copy.forEach(function (el) {
    el.classList.remove('reveal');
    splitLines(el);
    watch(el, 'in');
  });

  /* ---------- section labels: eyebrow then pill, from the side ---------- */
  [].slice.call(document.querySelectorAll('.pill')).forEach(function (pill) {
    var head = pill.closest('.section-head, .split-head, .day-copy, .rsvp-copy, .wrap') || pill.parentNode;
    var eyebrow = head.querySelector('.eyebrow');
    if (eyebrow) {
      eyebrow.classList.remove('reveal');
      watch(eyebrow, 'in');
    }
    pill.classList.remove('reveal');
    watch(pill, 'in');
    if (head.classList.contains('reveal')) { head.classList.remove('reveal'); }
  });

  /* ---------- hero facts rise in sequence ---------- */
  var facts = document.querySelector('.facts');
  if (facts) { watch(facts, 'in'); }

  /* ---------- each photo settles into its feather eye ---------- */
  [].slice.call(document.querySelectorAll('.feather')).forEach(function (f) {
    watch(f, 'eye-in');
  });

  /* ---------- everything else that just eases in ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  reveals.forEach(function (el) { watch(el, 'in'); });

  runWatchers();

  if (!('requestAnimationFrame' in window)) { return; }

  /* ---------- scroll: parallax, map drift, progress bar ---------- */
  /* the feathers are a third of their desktop size on a phone, so the same
     travel would read as no movement at all */
  var narrow = window.innerWidth <= 720;
  var AMPLITUDE = narrow ? { fg: 52, mid: 30, bg: 14 } : { fg: 34, mid: 16, bg: 6 };
  var map = document.querySelector('.hero-art img');
  var bar = document.querySelector('.progress span');

  var items = [].slice.call(document.querySelectorAll('.feather')).map(function (el) {
    var amp = el.classList.contains('fg') ? AMPLITUDE.fg
      : el.classList.contains('mid') ? AMPLITUDE.mid : AMPLITUDE.bg;
    return { el: el, amp: amp, prop: '--py', pageY: 0 };
  });
  if (map) { items.push({ el: map, amp: -26, prop: '--mapy', pageY: 0 }); }

  function measure() {
    var scroll = window.scrollY || window.pageYOffset || 0;
    items.forEach(function (it) {
      it.pageY = it.el.getBoundingClientRect().top + scroll;
    });
  }

  var ticking = false;
  function frame() {
    var scroll = window.scrollY || window.pageYOffset || 0;
    var middle = scroll + window.innerHeight / 2;
    items.forEach(function (it) {
      var t = (middle - it.pageY) / (window.innerHeight * 0.9);
      if (t > 1) { t = 1; } else if (t < -1) { t = -1; }
      var v = (t * it.amp).toFixed(1) + 'px';
      if (it.prop === '--mapy') {
        it.el.style.transform = 'translate3d(0,' + v + ',0)';
      } else {
        it.el.style.setProperty(it.prop, v);
      }
    });
    if (bar) {
      var doc = document.documentElement;
      var max = (doc.scrollHeight - window.innerHeight);
      var pct = max > 0 ? (scroll / max) * 100 : 0;
      bar.style.width = (pct > 100 ? 100 : pct).toFixed(2) + '%';
    }
    ticking = false;
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }

  measure();
  frame();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); onScroll(); });
})();

/* ---------- the depth feather field ----------
   One page-height field of feathers, built from the feathers authored in
   the sections. It sits behind every block of copy (see the stacking note
   in styles.css), so the fall can run the length of the page.

   Two groups, 26 nodes in all:
   - six feathers loop through the hero view, so the effect is obvious on
     open and shows several depths at once;
   - the other twenty come out of the S in the wordmark and fall the whole
     page, small and soft at the start, big and sharp by the end. */
(function () {
  'use strict';

  var TOTAL = 26;       /* the field keeps about 26 feathers */
  var HERO_COUNT = 6;   /* six of them live in the hero view */

  function px(value) { return value.toFixed(1) + 'px'; }

  function startDepthFall() {
    if (document.getElementById('depth-feather-field')) { return; }

    var logo = document.querySelector('.hero .lockup-logo');
    var hero = document.querySelector('.hero');
    var authored = [].slice.call(document.querySelectorAll('.fall .feather'));
    if (!logo || !hero || !authored.length) { return; }

    var doc = document.documentElement;
    var mobile = window.innerWidth <= 720;

    var field = document.createElement('div');
    field.id = 'depth-feather-field';
    field.className = 'depth-feather-field';
    field.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(field, document.querySelector('main') || null);

    /* the authored feathers, then copies of them up to TOTAL */
    var feathers = authored.slice();
    for (var c = 0; feathers.length < TOTAL; c++) {
      feathers.push(authored[c % authored.length].cloneNode(true));
    }
    feathers.forEach(function (f) {
      f.classList.add('depth-feather', 'eye-in');
      [].slice.call(f.querySelectorAll('img')).forEach(function (img) {
        img.loading = 'eager';
      });
      field.appendChild(f);
    });

    /* the size ceiling is unchanged: 160px on a phone, 240px on a desktop */
    var HERO_SIZES = mobile ? [158, 138, 120, 104, 88, 74] : [240, 210, 186, 158, 132, 112];
    var HERO_LEFT = [-0.07, 0.63, -0.09, 0.69, -0.05, 0.66];  /* fractions of page width */
    var PAGE_SIZES = mobile ? [150, 124, 104, 86, 70] : [232, 200, 172, 148, 126];
    var PAGE_LANES = [0.02, 0.94, 0.5, 0.1, 0.78, 0.3, 0.6, 0.86, 0.2, 0.42];
    var FAN = [0.35, 0.65, 0.88];
    var HERO_FAN = [0.72, 0.86, 0.96];   /* the hero feathers reach the edges early */

    function place() {
      var width = doc.clientWidth || window.innerWidth;
      var height = Math.max(doc.scrollHeight, document.body.scrollHeight);
      field.style.width = width + 'px';
      field.style.height = height + 'px';

      var scrollX = window.scrollX || 0;
      var scrollY = window.scrollY || 0;
      var lr = logo.getBoundingClientRect();
      var hr = hero.getBoundingClientRect();
      var heroH = hr.height;
      var sourceX = scrollX + lr.left + lr.width * 0.16;
      var sourceY = scrollY + lr.top + lr.height * 0.5;
      var margin = 12;
      var widest = mobile ? 160 : 240;
      var maxLeft = Math.max(margin, width - widest - margin);

      feathers.forEach(function (f, i) {
        var isHero = i < HERO_COUNT;
        var size = isHero
          ? HERO_SIZES[i % HERO_SIZES.length]
          : PAGE_SIZES[(i - HERO_COUNT) % PAGE_SIZES.length];
        var img = f.querySelector('.feather-img');
        var ratio = img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
        var startLeft = sourceX - size / 2;
        var startTop = sourceY - (size * ratio) / 2;
        var endLeft;

        if (isHero) {
          endLeft = Math.round(HERO_LEFT[i % HERO_LEFT.length] * width);
          f.classList.add('hero-depth');
          f.style.setProperty('--hero-a', px(heroH * 0.15));
          f.style.setProperty('--hero-b', px(heroH * 0.36));
          f.style.setProperty('--hero-c', px(heroH * 0.58));
          f.style.setProperty('--hero-end', px(heroH + 150));
          /* its own cycle, and a phase of exactly i/HERO_COUNT, so the six
             stay evenly spread through the hero however long the page runs */
          var heroT = 34 + i * 1.7;
          f.style.setProperty('--fall-duration', heroT.toFixed(2) + 's');
          f.style.setProperty('--fall-delay', '-' + (heroT * i / HERO_COUNT).toFixed(2) + 's');
        } else {
          var n = i - HERO_COUNT;
          var lane = PAGE_LANES[n % PAGE_LANES.length];
          endLeft = Math.round(margin + lane * (maxLeft - margin));
          /* a different cycle length for each of the twenty, phased n/20 of
             the way through its own cycle: no two ever wrap on the same beat */
          var fall = 46 + n * 1.7;
          f.style.setProperty('--fall-duration', fall.toFixed(2) + 's');
          f.style.setProperty('--fall-delay', '-' + (fall * n / (TOTAL - HERO_COUNT)).toFixed(2) + 's');
        }

        f.style.setProperty('--depth-size', size + 'px');
        f.style.setProperty('--fall-start-left', px(startLeft));
        f.style.setProperty('--fall-start-y', px(startTop));
        f.style.setProperty('--fall-target-left', px(endLeft));
        (isHero ? HERO_FAN : FAN).forEach(function (k, n) {
          f.style.setProperty('--fall-fan-' + (n + 1), px(startLeft + (endLeft - startLeft) * k));
        });
        f.style.setProperty('--sway-duration', (3.8 + i * 0.31).toFixed(2) + 's');
        f.style.setProperty('--sway-delay', '-' + ((i * 1.61) % 5).toFixed(2) + 's');
        f.style.setProperty('--turn-duration', (8.5 + i * 0.53).toFixed(2) + 's');
        f.style.setProperty('--turn-delay', '-' + ((i * 2.37) % 9).toFixed(2) + 's');
      });
    }

    place();
    /* the page grows as images and fonts settle, so measure again */
    window.addEventListener('load', place);
    window.addEventListener('resize', place, { passive: true });
    field.classList.add('ready');
  }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.setTimeout(startDepthFall, reducedMotion ? 0 : 850);
})();
