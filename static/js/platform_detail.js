/* ============================================
   ID-Защита — JS страницы платформы (platform_detail.js)
   Отметки чек-листа в localStorage (ключ slug-номер,
   общий с platforms.js), прогресс, сброс.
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

var list = $('#clList');
if (!list) return;

var slug = list.getAttribute('data-slug');
var name = list.getAttribute('data-name');
var inputs = $$('.cl-input', list);
var total = inputs.length;
var wasComplete = false;

function update() {
  var done = 0;
  inputs.forEach(function (input) {
    var item = input.closest('.cl-item');
    if (input.checked) {
      done++;
      if (item) item.classList.add('is-done');
    } else if (item) {
      item.classList.remove('is-done');
    }
  });

  var pct = total > 0 ? Math.round((done / total) * 100) : 0;

  var doneEl = $('#clDone');
  var pctEl = $('#clPct');
  var bar = $('#clBar');
  var hint = $('#clHint');
  var resetBtn = $('#clReset');

  if (doneEl) doneEl.textContent = done;
  if (pctEl) pctEl.textContent = pct;
  if (bar) {
    bar.setAttribute('aria-valuenow', done);
    var span = bar.querySelector('span');
    if (span) span.style.width = pct + '%';
  }
  if (hint) {
    if (done === 0) {
      hint.textContent = T.js_detail_hint_empty || 'Открывайте настройки площадки и отмечайте выполненные пункты.';
    } else if (done < total) {
      hint.textContent = (T.js_detail_hint_progress || 'Выполнено {done} из {total}. Продолжайте в том же темпе.')
        .replace('{done}', done).replace('{total}', total);
    } else {
      hint.textContent = T.js_detail_hint_done || 'Чек-лист пройден полностью. Отличная работа!';
    }
  }
  if (resetBtn) resetBtn.disabled = done === 0;

  var complete = total > 0 && done === total;
  if (complete && !wasComplete && window.idToast) {
    window.idToast((T.js_detail_complete_toast || 'Чек-лист «{name}» пройден полностью!')
      .replace('{name}', name));
  }
  wasComplete = complete;
}

function init() {
  var progress = getProgress();

  inputs.forEach(function (input) {
    var key = input.getAttribute('data-key');
    input.checked = !!progress[key];

    input.addEventListener('change', function () {
      var data = getProgress();
      if (input.checked) {
        data[key] = true;
      } else {
        delete data[key];
      }
      setProgress(data);
      update();
    });
  });

  wasComplete = total > 0 && inputs.every(function (input) {
    return input.checked;
  });
  update();

  var resetBtn = $('#clReset');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (!confirm((T.js_detail_reset_confirm || 'Сбросить отметки чек-листа «{name}»?')
        .replace('{name}', name))) return;
      var data = getProgress();
      Object.keys(data).forEach(function (key) {
        if (key.indexOf(slug + '-') === 0) delete data[key];
      });
      setProgress(data);
      inputs.forEach(function (input) {
        input.checked = false;
      });
      wasComplete = false;
      update();
      if (window.idToast) window.idToast(T.js_detail_reset_toast || 'Отметки чек-листа сброшены.');
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
})();
