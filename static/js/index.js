/* ============================================
   ID-Защита — JS главной страницы (index.js)
   Только специфика главной: активный раздел
   в навбаре по скроллу и бегущая строка.
   Общие функции (навбар, reveal, тосты) — в common.js.
   ============================================ */
(function () {
'use strict';
var $$ = function (s, c) {
  return Array.prototype.slice.call((c || document).querySelectorAll(s));
};
var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- активный раздел навбара по видимой секции ---- */
var links = {};
$$('[data-sec]').forEach(function (a) {
  links[a.getAttribute('data-sec')] = a;
});

var visible = {};

function applyActiveSec() {
  var id = visible.infographic ? 'infographic' : 'top';
  Object.keys(links).forEach(function (k) {
    links[k].classList.toggle('active', k === id);
  });
}

if ('IntersectionObserver' in window && Object.keys(links).length) {
  var secObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      visible[en.target.id] = en.isIntersecting;
    });
    applyActiveSec();
  }, { rootMargin: '-45% 0px -50% 0px' });

  ['top', 'infographic'].forEach(function (id) {
    var s = document.getElementById(id);
    if (s) secObs.observe(s);
  });
}

/* ---- одинаковая высота блоков рекомендаций в инфографике ---- */
var fixes = $$('.flow-fix');

function equalizeFixes() {
  if (!fixes.length) return;
  fixes.forEach(function (el) { el.style.minHeight = ''; });
  if (window.innerWidth < 768) return;
  var max = 0;
  fixes.forEach(function (el) { max = Math.max(max, el.offsetHeight); });
  fixes.forEach(function (el) { el.style.minHeight = max + 'px'; });
}

equalizeFixes();
window.addEventListener('resize', equalizeFixes);
window.addEventListener('load', equalizeFixes);
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(equalizeFixes);
}

/* ---- бегущая строка: плавное замедление при наведении ---- */
var strip = document.getElementById('tickerStrip');
var track = document.getElementById('tickerTrack');
if (strip && track) {
  var group = track.querySelector('.ticker-group');
  var clone = group.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  track.appendChild(clone);

  if (!REDUCE) {
    var half = track.scrollWidth / 2;
    var baseSpeed = half / 52;
    var slowSpeed = baseSpeed / 4;
    var speed = baseSpeed;
    var target = baseSpeed;
    var pos = 0;
    var last = null;

    var measure = function () {
      half = track.scrollWidth / 2;
      baseSpeed = half / 52;
      slowSpeed = baseSpeed / 4;
    };
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }

    strip.addEventListener('mouseenter', function () { target = slowSpeed; });
    strip.addEventListener('mouseleave', function () { target = baseSpeed; });

    var frame = function (t) {
      if (last === null) last = t;
      var dt = Math.min((t - last) / 1000, .05);
      last = t;
      speed += (target - speed) * Math.min(1, dt * 4);
      pos -= speed * dt;
      if (pos <= -half) pos += half;
      track.style.transform = 'translateX(' + pos + 'px)';
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
})();
