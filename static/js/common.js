/* ============================================
   ID-Защита — Общий JS (common.js)
   Навбар, прогресс скролла, кнопка «наверх»,
   появление блоков (.reveal), тосты.
   Подключается на всех страницах в base.html.
   ============================================ */
(function () {
'use strict';
var $ = function (s, c) {
  return (c || document).querySelector(s);
};
var $$ = function (s, c) {
  return Array.prototype.slice.call((c || document).querySelectorAll(s));
};
var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var T = window.IDTEXTS || {};

/* ---- тосты ---- */
var toastBox = $('#toastBox');
function toast(msg) {
  if (!toastBox) return;
  var el = document.createElement('div');
  el.className = 'toast-x';
  el.innerHTML = '<i class="bi bi-info-circle-fill"></i><span></span>';
  el.querySelector('span').textContent = msg;
  toastBox.appendChild(el);
  requestAnimationFrame(function () {
    el.classList.add('is-on');
  });
  setTimeout(function () {
    el.classList.remove('is-on');
    setTimeout(function () {
      el.remove();
    }, 300);
  }, 3600);
  while (toastBox.children.length > 2) {
    toastBox.firstChild.remove();
  }
}
window.idToast = toast;

function closeMenu() {
  var collapse = $('#mainMenu');
  if (collapse && collapse.classList.contains('show') && window.bootstrap) {
    window.bootstrap.Collapse.getOrCreateInstance(collapse).hide();
  }
}

document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-soon]');
  if (!t) return;
  e.preventDefault();
  toast((T.js_soon_toast || '«{name}» — следующий лист карты сайта. Сейчас утверждаем главную.')
    .replace('{name}', t.getAttribute('data-soon')));
  closeMenu();
});

/* ---- навбар: тень, прогресс скролла, кнопка «наверх» ---- */
var nav = $('#siteNav');
var bar = $('#navProgress');
var toTop = $('#toTop');
var ticking = false;

function onScroll() {
  var y = window.pageYOffset || document.documentElement.scrollTop;
  var h = document.documentElement.scrollHeight - window.innerHeight;
  if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  if (nav) nav.classList.toggle('is-scrolled', y > 12);
  if (toTop) toTop.classList.toggle('is-on', y > 600);
  ticking = false;
}

window.addEventListener('scroll', function () {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(onScroll);
  }
}, { passive: true });

onScroll();

if (toTop) {
  toTop.addEventListener('click', function () {
    window.scrollTo({
      top: 0,
      behavior: REDUCE ? 'auto' : 'smooth'
    });
  });
}

$$('#mainMenu a[href^="#"]').forEach(function (a) {
  a.addEventListener('click', closeMenu);
});

/* ---- появление блоков ---- */
if ('IntersectionObserver' in window && !REDUCE) {
  var revObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        revObs.unobserve(en.target);
      }
    });
  }, { threshold: .1, rootMargin: '0px 0px -40px 0px' });

  $$('.reveal').forEach(function (el) {
    revObs.observe(el);
  });
} else {
  $$('.reveal').forEach(function (el) {
    el.classList.add('is-in');
  });
}
})();
