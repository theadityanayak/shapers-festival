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
