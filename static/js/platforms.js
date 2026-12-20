/* ============================================
   ID-Защита — JS страницы платформ (platforms.js)
   Прогресс из localStorage, фильтры, поиск,
   сортировка, переключение вида, сброс.
   ============================================ */
(function () {
'use strict';
var $ = function (s, c) {
  return (c || document).querySelector(s);
};
var $$ = function (s, c) {
  return Array.prototype.slice.call((c || document).querySelectorAll(s));
};

var STORAGE_KEY = 'idprotection_progress';
var T = window.IDTEXTS || {};

function getProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function setProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {}
}

function cardStats(card, progress) {
  var slug = card.getAttribute('data-slug');
  var items = parseInt(card.getAttribute('data-items'), 10) || 0;
  var done = 0;

  for (var i = 1; i <= items; i++) {
    if (progress[slug + '-' + i]) done++;
  }

  return {
    items: items,
    done: done,
    pct: items > 0 ? Math.round((done / items) * 100) : 0
  };
}

function updateCardProgress(card, progress) {
  var st = cardStats(card, progress);

  var ring = card.querySelector('.pf-ring .val');
  var label = card.querySelector('.pf-ring b');
  var state = card.querySelector('.pf-state');

  if (ring) {
    var circumference = 119.4;
    ring.style.strokeDashoffset = circumference - (st.pct / 100) * circumference;
  }

  if (label) label.textContent = st.pct + '%';
  if (state) state.textContent = st.done + ' / ' + st.items;

  card.classList.toggle('is-done', st.items > 0 && st.done === st.items);
}

function updateTotalProgress(progress) {
  var cards = $$('.pf-card');
  var totalItems = 0;
  var totalDone = 0;

  cards.forEach(function (card) {
    var st = cardStats(card, progress);
    totalItems += st.items;
    totalDone += st.done;
  });

  var pct = totalItems > 0 ? Math.round((totalDone / totalItems) * 100) : 0;

  var doneEl = $('#totalDone');
  var pctEl = $('#totalPct');
  var totalBar = $('#totalBar');
  var hintEl = $('#totalHint');

  if (doneEl) doneEl.textContent = totalDone;
  if (pctEl) pctEl.textContent = pct;
  if (totalBar) {
    totalBar.setAttribute('aria-valuenow', totalDone);
    var span = totalBar.querySelector('span');
    if (span) span.style.width = pct + '%';
  }
  if (hintEl && totalDone > 0) {
    hintEl.textContent = T.js_platforms_total_hint || 'Прогресс считается по отметкам на страницах платформ в этом браузере.';
  }

  var resetBtn = $('#resetAll');
  if (resetBtn) resetBtn.disabled = totalDone === 0;

  updateLegend(cards, progress);
}

function updateLegend(cards, progress) {
  var legend = $('#totalLegend');
  if (!legend) return;

  legend.innerHTML = '';
  cards.forEach(function (card) {
    var st = cardStats(card, progress);
    var el = document.createElement('span');
    el.className = 'lg-item';

    var logoUrl = card.getAttribute('data-logo');
    if (logoUrl) {
      var logo = document.createElement('img');
      logo.className = 'lg-logo';
      logo.src = logoUrl;
      logo.alt = '';
      el.appendChild(logo);
    } else {
      var dot = document.createElement('span');
      dot.className = 'lg-dot';
      dot.style.background = card.getAttribute('data-color') || 'var(--primary)';
      el.appendChild(dot);
    }

    var name = document.createElement('span');
    name.textContent = card.getAttribute('data-name');

    var num = document.createElement('b');
    num.textContent = st.done + '/' + st.items;

    el.appendChild(name);
    el.appendChild(num);
    legend.appendChild(el);
  });
}

function initFilters() {
  var filters = $$('.filter');
  var cards = $$('.pf-card');
  var countEl = $('#count');
  var emptyEl = $('#empty');
  var resetBtn = $('#resetFilters');

  function applyFilters() {
    var activeFilter = $('.filter.is-active');
    var cat = activeFilter ? activeFilter.getAttribute('data-cat') : 'all';
    var search = ($('#search') || {}).value || '';
    search = search.toLowerCase().trim();

    var visible = 0;

    cards.forEach(function (card) {
      var cardCat = card.getAttribute('data-cat');
      var keys = (card.getAttribute('data-keys') || '').toLowerCase();

      var matchCat = cat === 'all' || cardCat === cat;
      var matchSearch = !search || keys.indexOf(search) !== -1;

      if (matchCat && matchSearch) {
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
      resetBtn.disabled = (cat === 'all' && !search);
    }
  }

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

  var searchInput = $('#search');
  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
  }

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
      applyFilters();
    });
  }
}

function initSort() {
  var sel = $('#sort');
  var grid = $('#grid');
  if (!sel || !grid) return;

  sel.addEventListener('change', function () {
    var cards = $$('.pf-card', grid);
    var mode = sel.value;
    var progress = getProgress();

    cards.sort(function (a, b) {
      if (mode === 'az') {
        return a.getAttribute('data-name').localeCompare(b.getAttribute('data-name'), 'ru');
      }
      if (mode === 'progress') {
        return cardStats(b, progress).pct - cardStats(a, progress).pct;
      }
      if (mode === 'items') {
        return cardStats(b, progress).items - cardStats(a, progress).items;
      }
      return (parseInt(a.getAttribute('data-order'), 10) || 0) -
             (parseInt(b.getAttribute('data-order'), 10) || 0);
    });

    cards.forEach(function (card) {
      grid.appendChild(card);
    });
  });
}

function initViewToggle() {
  var grid = $('#grid');
  var gridBtn = $('#viewGrid');
  var listBtn = $('#viewList');

  if (!grid || !gridBtn || !listBtn) return;

  gridBtn.addEventListener('click', function () {
    grid.classList.remove('is-list');
    gridBtn.classList.add('is-active');
    listBtn.classList.remove('is-active');
    gridBtn.setAttribute('aria-pressed', 'true');
    listBtn.setAttribute('aria-pressed', 'false');
  });

  listBtn.addEventListener('click', function () {
    grid.classList.add('is-list');
    listBtn.classList.add('is-active');
    gridBtn.classList.remove('is-active');
    listBtn.setAttribute('aria-pressed', 'true');
    gridBtn.setAttribute('aria-pressed', 'false');
  });
}

function initResetAll() {
  var resetBtn = $('#resetAll');
  if (!resetBtn) return;

  resetBtn.addEventListener('click', function () {
    if (!confirm(T.js_platforms_reset_confirm || 'Сбросить весь прогресс? Это действие нельзя отменить.')) return;

    setProgress({});

    $$('.pf-card').forEach(function (card) {
      updateCardProgress(card, {});
    });

    updateTotalProgress({});

    if (window.idToast) {
      window.idToast(T.js_platforms_reset_toast || 'Весь прогресс сброшен.');
    }
  });
}

function init() {
  var progress = getProgress();

  $$('.pf-card').forEach(function (card) {
    updateCardProgress(card, progress);
  });

  updateTotalProgress(progress);
  initFilters();
  initSort();
  initViewToggle();
  initResetAll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
})();
