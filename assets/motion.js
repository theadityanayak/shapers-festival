/* Motion for the Shapers Festival page.
   Quiet and consistent: sections ease in, the headline rises in sequence,
   the map drifts slower than the page, the feathers parallax by plane, and
   the RSVP envelope opens once and ends in a usable form.

   Everything degrades: with reduced motion or no JS the page is complete
   and still. Nothing here is required to read or to RSVP. */
(function () {
  'use strict';

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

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

  /* ---------- headline ---------- */
  var line = document.querySelector('.hero-line');
  if (line) {
    requestAnimationFrame(function () { line.classList.add('in'); });
  }

  /* ---------- sections easing in ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  if (hasIO && reveals.length) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  if (!('requestAnimationFrame' in window)) { return; }

  /* ---------- parallax: feathers by plane, and the map slower ---------- */
  var AMPLITUDE = { fg: 34, mid: 16, bg: 6 };
  var map = document.querySelector('.hero-art img');

  var items = [].slice.call(document.querySelectorAll('.feather')).map(function (el) {
    var amp = el.classList.contains('fg') ? AMPLITUDE.fg
      : el.classList.contains('mid') ? AMPLITUDE.mid : AMPLITUDE.bg;
    return { el: el, amp: amp, prop: '--py', pageY: 0 };
  });
  if (map) { items.push({ el: map, amp: -26, prop: '--mapy', pageY: 0 }); }
  if (!items.length) { return; }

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
