/* ============================================
   ID-Защита — JS страницы угроз (threats.js)
   Фильтры по категории и критичности, поиск,
   счётчик и сброс.
   ============================================ */
(function () {
'use strict';
var $ = function (s, c) {
  return (c || document).querySelector(s);
};
var $$ = function (s, c) {
  return Array.prototype.slice.call((c || document).querySelectorAll(s));
};
var T = window.IDTEXTS || {};

var cards = $$('.th-card');
var filters = $$('.filter');
var countEl = $('#count');
var emptyEl = $('#empty');
var resetBtn = $('#resetFilters');
var searchInput = $('#search');
var sevSelect = $('#severity');

function applyFilters() {
  var activeFilter = $('.filter.is-active');
  var cat = activeFilter ? activeFilter.getAttribute('data-cat') : 'all';
  var sev = sevSelect ? sevSelect.value : 'all';
  var search = searchInput ? searchInput.value.toLowerCase().trim() : '';

  var visible = 0;

  cards.forEach(function (card) {
    var matchCat = cat === 'all' || card.getAttribute('data-cat') === cat;
    var matchSev = sev === 'all' || card.getAttribute('data-sev') === sev;
    var keys = (card.getAttribute('data-keys') || '').toLowerCase();
    var matchSearch = !search || keys.indexOf(search) !== -1;

    if (matchCat && matchSev && matchSearch) {
      card.style.display = '';
      visible++;
    } else {
      card.style.display = 'none';
    }
  });

  if (countEl) {
    countEl.innerHTML = (T.common_count_label || 'Показано') + ' <b>' + visible + '</b> ' +
      (T.common_count_of || 'из') + ' <b>' + cards.length + '</b>';
  }
  if (emptyEl) {
    emptyEl.classList.toggle('is-on', visible === 0 && cards.length > 0);
  }
  if (resetBtn) {
    resetBtn.disabled = cat === 'all' && sev === 'all' && !search;
  }
}

function init() {
  if (cards.length === 0) return;

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filters.forEach(function (b) {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
      applyFilters();
    });
  });

  if (searchInput) searchInput.addEventListener('input', applyFilters);
  if (sevSelect) sevSelect.addEventListener('change', applyFilters);

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      filters.forEach(function (b) {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      var allBtn = $('.filter[data-cat="all"]');
      if (allBtn) {
        allBtn.classList.add('is-active');
        allBtn.setAttribute('aria-pressed', 'true');
      }
      if (searchInput) searchInput.value = '';
      if (sevSelect) sevSelect.value = 'all';
      applyFilters();
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
})();
