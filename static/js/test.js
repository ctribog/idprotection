/* ============================================
   ID-Защита — JS страницы теста (test.js)
   Выбор ответа, мгновенное пояснение, прогресс,
   итоговый результат с разбором по темам.
   Ответы хранятся в localStorage браузера.
   ============================================ */
(function () {
'use strict';
var $ = function (s, c) {
  return (c || document).querySelector(s);
};
var $$ = function (s, c) {
  return Array.prototype.slice.call((c || document).querySelectorAll(s));
};

var STORAGE_KEY = 'idprotection_test';
var T = window.IDTEXTS || {};

function loadAnswers() {
  try {
    var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return (data && typeof data.answers === 'object' && data.answers) || {};
  } catch (e) {
    return {};
  }
}

function saveAnswers(answers) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ answers: answers }));
  } catch (e) {}
}

var cards = $$('.q-card');
var answers = loadAnswers();

function applyAnswer(card, idx) {
  var correct = parseInt(card.getAttribute('data-correct'), 10);
  var isRight = idx === correct;

  $$('.q-option', card).forEach(function (btn) {
    var i = parseInt(btn.getAttribute('data-idx'), 10);
    btn.disabled = true;
    var mark = btn.querySelector('.q-mark');
    if (i === correct) {
      btn.classList.add('is-correct');
      if (mark) mark.className = 'bi bi-check-circle-fill q-mark';
    } else if (i === idx) {
      btn.classList.add('is-wrong');
      if (mark) mark.className = 'bi bi-x-circle-fill q-mark';
    }
  });

  card.classList.add('is-answered', isRight ? 'is-correct' : 'is-wrong');
  var status = card.querySelector('.q-status');
  if (status) status.textContent = isRight ? (T.js_test_right || 'Верно') : (T.js_test_wrong || 'Неверно');
}

function clearCard(card) {
  card.classList.remove('is-answered', 'is-correct', 'is-wrong');
  $$('.q-option', card).forEach(function (btn) {
    btn.disabled = false;
    btn.classList.remove('is-correct', 'is-wrong');
    var mark = btn.querySelector('.q-mark');
    if (mark) mark.className = 'bi q-mark';
  });
  var status = card.querySelector('.q-status');
  if (status) status.textContent = '';
}

function updateProgress() {
  var total = cards.length;
  var done = Object.keys(answers).length;
  var pct = total > 0 ? Math.round((done / total) * 100) : 0;

  var doneEl = $('#answeredCount');
  var pctEl = $('#testPct');
  var bar = $('#testBar');
  var hint = $('#testHint');
  var resetBtn = $('#testReset');

  if (doneEl) doneEl.textContent = done;
  if (pctEl) pctEl.textContent = pct;
  if (bar) {
    bar.setAttribute('aria-valuenow', done);
    var span = bar.querySelector('span');
    if (span) span.style.width = pct + '%';
  }
  if (hint && done > 0 && done < total) {
    hint.textContent = (T.js_test_hint_progress || 'Отвечено {done} из {total}. Продолжайте — пояснение появляется после каждого ответа.')
      .replace('{done}', done).replace('{total}', total);
  }
  if (resetBtn) resetBtn.disabled = done === 0;
}

function buildResult() {
  var total = cards.length;
  var score = 0;
  var cats = {};
  var catOrder = [];

  cards.forEach(function (card) {
    var order = card.getAttribute('data-order');
    var cat = card.getAttribute('data-cat');
    var catName = card.getAttribute('data-cat-name');
    var correct = parseInt(card.getAttribute('data-correct'), 10);
    var picked = answers[order];

    if (!cats[cat]) {
      cats[cat] = { name: catName, total: 0, right: 0 };
      catOrder.push(cat);
    }
    cats[cat].total++;
    if (picked === correct) {
      score++;
      cats[cat].right++;
    }
  });

  var pct = total > 0 ? Math.round((score / total) * 100) : 0;

  var verdict;
  if (pct >= 90) {
    verdict = T.js_test_verdict_90 || 'Отличный результат — вы уверенно ориентируетесь в защите аккаунтов.';
  } else if (pct >= 70) {
    verdict = T.js_test_verdict_70 || 'Хороший результат. Освежите темы, в которых были ошибки.';
  } else if (pct >= 50) {
    verdict = T.js_test_verdict_50 || 'Средний результат. Пройдите чек-листы платформ и вернитесь к тесту.';
  } else {
    verdict = T.js_test_verdict_low || 'Стоит изучить материалы ресурса: начните с инструкции и чек-листов.';
  }

  var scoreEl = $('#resultScore');
  var pctEl = $('#resultPct');
  var verdictEl = $('#resultVerdict');
  var catsEl = $('#resultCats');

  if (scoreEl) scoreEl.textContent = score;
  if (pctEl) pctEl.textContent = pct;
  if (verdictEl) verdictEl.textContent = verdict;

  if (catsEl) {
    catsEl.innerHTML = '';
    catOrder.forEach(function (key) {
      var c = cats[key];
      var el = document.createElement('span');
      el.className = 'result-cat';
      if (c.right === c.total) el.classList.add('is-full');
      if (c.right === 0) el.classList.add('is-zero');

      var name = document.createElement('span');
      name.textContent = c.name;
      var num = document.createElement('b');
      num.textContent = c.right + '/' + c.total;

      el.appendChild(name);
      el.appendChild(num);
      catsEl.appendChild(el);
    });
  }

  var panel = $('#result');
  if (panel) panel.hidden = false;
}

function maybeFinish(scroll) {
  if (cards.length === 0 || Object.keys(answers).length < cards.length) return;
  buildResult();
  if (scroll) {
    var panel = $('#result');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.idToast) window.idToast(T.js_test_done_toast || 'Тест завершён — результат ниже.');
  }
}

function resetTest() {
  if (!confirm(T.js_test_reset_confirm || 'Начать тест заново? Текущие ответы будут удалены.')) return;
  answers = {};
  saveAnswers(answers);
  cards.forEach(clearCard);
  var panel = $('#result');
  if (panel) panel.hidden = true;
  var hint = $('#testHint');
  if (hint) hint.textContent = T.js_test_hint_initial || 'Выберите один вариант ответа в каждом вопросе — пояснение появится сразу.';
  updateProgress();
  var list = $('#qList');
  if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function init() {
  if (cards.length === 0) return;

  cards.forEach(function (card) {
    var order = card.getAttribute('data-order');

    if (Object.prototype.hasOwnProperty.call(answers, order)) {
      applyAnswer(card, answers[order]);
    }

    $$('.q-option', card).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (Object.prototype.hasOwnProperty.call(answers, order)) return;
        var idx = parseInt(btn.getAttribute('data-idx'), 10);
        answers[order] = idx;
        saveAnswers(answers);
        applyAnswer(card, idx);
        updateProgress();
        maybeFinish(true);
      });
    });
  });

  updateProgress();
  maybeFinish(false);

  var resetBtn = $('#testReset');
  if (resetBtn) resetBtn.addEventListener('click', resetTest);
  var retryBtn = $('#retryBtn');
  if (retryBtn) retryBtn.addEventListener('click', resetTest);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
})();
