# AGENTS.md — гид для разработчиков и ИИ-агентов

Полный контекст по проекту ID-Защита (Django). Прочитайте перед внесением изменений.
Инструкция по установке для людей — в README.md, раздел «Установка и запуск (с коробки)».

## 1. Проект в двух словах

Сайт с практическими рекомендациями по безопасности аккаунтов в соцсетях: интерактивные
чек-листы настроек (отметки в localStorage), каталог методов атак с признаками и контрмерами,
тест знаний, инфографика «Как уводят аккаунт», инструкция и FAQ. Один проект `idprotection`,
одно приложение `core`. **Весь контент — в БД и управляется через админку**, в шаблонах только
вёрстка и fallback-тексты.

Текущий объём контента (восстанавливается сидами): 6 платформ; 48 пунктов чек-листов
(vk 9, telegram 8, youtube 8, dzen 7, github 9, tiktok 7), из них 15 со скриншотами и подписями;
6 логотипов; 15 вопросов теста по 6 темам; 14 угроз (9 общих + 5 платформенных); 10 рекомендаций
бегущей строки; 4 стадии инфографики; 3 правила безопасности; 5 записей Page; 200 ключей SiteText.

## 2. Среда и команды (Windows, cmd)

Python из venv: `venv\Scripts\python.exe` (Python 3.14, Django 6.1, SQLite, Pillow).
Node.js в системе нет — JS проверяется только в браузере владельцем.

```
venv\Scripts\python.exe manage.py check
venv\Scripts\python.exe manage.py runserver
venv\Scripts\python.exe manage.py makemigrations core && venv\Scripts\python.exe manage.py migrate
venv\Scripts\python.exe manage.py seed_data     # пересоздаёт ВЕСЬ контент (destructive)
venv\Scripts\python.exe manage.py seed_texts    # тексты интерфейса, get_or_create (безопасно)
venv\Scripts\python.exe manage.py createsuperuser
```

Развёртывание с нуля: clone → venv → activate → pip install -r requirements.txt → migrate →
seed_data → seed_texts → createsuperuser → runserver. Чистая установка восстанавливает сайт
полностью, включая логотипы, скриншоты и подписи из `media/` (файлы коммитятся).

Проверка рендеринга без браузера (тестовый клиент требует временный ALLOWED_HOSTS):

```
venv\Scripts\python.exe manage.py shell -c "from django.conf import settings; settings.ALLOWED_HOSTS=['testserver']; from django.test import Client; c=Client(); print(c.get('/platforms/').status_code)"
```

Все 12 страниц должны отдавать 200: `/`, `/platforms/`, `/test/`, `/instruction/`, `/threats/`,
`/about/`, `/platform/{vk,telegram,youtube,dzen,github,tiktok}/`.

Проверка сидов без порчи рабочей БД — переключите имя базы на временный файл до первого запроса:
`settings.DATABASES['default']['NAME'] = settings.BASE_DIR / '.qwen' / 'tmp' / 'verify.sqlite3'`,
затем `call_command('migrate'/'seed_data'/'seed_texts')`; после проверки временный файл удалить.

## 3. URL, представления, шаблоны

| URL | name | view | шаблон | CSS / JS страницы |
|---|---|---|---|---|
| `/` | index | index | index.html | index.css?v=7 / index.js?v=4 |
| `/platforms/` | platforms | platforms | platforms.html | platforms.css?v=6 / platforms.js?v=4 |
| `/platform/<slug>/` | platform_detail | platform_detail | platform_detail.html | platform_detail.css?v=2 / platform_detail.js?v=2 |
| `/test/` | test | test | test.html | test.css (без версии) / test.js?v=2 |
| `/threats/` | threats | threats | threats.html | threats.css?v=3 / threats.js?v=3 |
| `/instruction/` | instruction | instruction | instruction.html | instruction.css (без версии) |
| `/about/` | about | about | about.html | своих CSS/JS нет |

Маршруты в `core/urls.py`, подключены в `idprotection/urls.py`; там же в DEBUG отдаётся media.
`base.html` — каркас: блоки `title`, `nav_index`/`nav_platforms`/… (класс active), `extra_css`,
`content`, `extra_js`. Навбар и футер общие; у ссылок «Главная» и «Инфографика» есть `data-sec`
для scrollspy (работает только на главной, см. index.js).

## 4. Модели (core/models.py)

- **Platform**: slug, name, subtitle, description, `icon_class` (bi-…), `logo` (ImageField,
  upload_to='logos/', blank/null), `color` (HEX акцента), category (social/messenger/media/dev),
  order, is_active. related_name чек-листов: `checklist_items`. Правило: есть logo → показываем
  его; нет → icon_class на фоне color (карточки, легенда прогресса, теги угроз).
- **ChecklistItem**: platform FK, order (1-based), title, description, setting_path,
  `steps` (по шагу на строку), `screenshot` (upload_to='screens/%Y/%m/'), `screenshot_caption`.
- **Question**: category (passwords/twofa/phishing/access/recovery/privacy), order,
  question_text, option_a…option_d, correct_answer (0–3), explanation, is_active.
- **ThreatMethod**: title, subtitle, description, severity (1 средняя / 2 высокая / 3 критично),
  category (deception/technical/infra/physical), `signs` и `countermeasures` (по строке на пункт),
  platforms M2M (related_name `threats`; пустое/полное — общие, subset — платформенные), keywords.
- **Recommendation**: icon_class, text, order, is_active — бегущая строка главной.
- **InfographicStage**: order (1–4), title, description, countermeasure — карточки главной.
- **SecurityRule**: order, title, description — полоса «три правила» на главной.
- **Page**: slug (platforms/test/threats/instruction/about), title, lead — шапки страниц.
- **SiteText**: key (SlugField unique), group (common/index/platforms/platform_detail/test/
  threats/instruction/about/js), text, description («где используется»).

Миграции 0001–0005 применены. Новая модель = makemigrations + migrate + регистрация в
`core/admin.py` + при необходимости данные в seed_data/seed_texts.

## 5. Представления и контекст (core/views.py)

- **index**: platforms_count, checklist_count, questions_count, recommendations,
  `infographic_stages` = [{'stage': s, 'icon': …}] (карта иконок по order: bi-eye, bi-link-45deg,
  bi-box-arrow-in-right, bi-lock-fill), security_rules.
- **platforms**: platforms (is_active, order), page, total_items, cat_counts, questions_count.
- **platform_detail**: platform, `checklist` = [{'item': …, 'steps': [строки]}], items_count,
  next_platform (следующая по order).
- **test**: page, questions (is_active, order), questions_count.
- **threats**: page, `methods` = [{'m': …, 'icon': …, 'signs': [...], 'countermeasures': [...]}]
  (карта иконок по category), threats_count, critical_count (severity=3), cat_counts.
- **about**: page + platforms_count, checklist_count, questions_count, threats_count.
- **instruction**: page.

## 6. Тексты интерфейса (SiteText) — главный паттерн

Модель SiteText → контекст-процессор `core/context_processors.py::site_texts` отдаёт во все
шаблоны dict `texts` и `texts_js_json` (только группа `js`) → `base.html` публикует
`window.IDTEXTS` до common.js.

- В шаблонах: `{{ texts.ключ|default:"fallback" }}` — fallback обязателен.
- В JS: `var T = window.IDTEXTS || {}; T.ключ || 'fallback'`.
- Плейсхолдеры `{count}`, `{done}`, `{total}`, `{name}`: в шаблонах фильтр `fill`
  (`core/templatetags/core_tags.py`, `{% load core_tags %}`), в JS — `.replace('{done}', …)`.
- **Новый текст** = ключ в `seed_texts.py` + использование с fallback + запуск `seed_texts`.
  Ключи не переименовывать; правки владельцем в админке сиды не затирают (get_or_create).

## 7. CSS

`common.css` — общие компоненты, не дублировать в страничных CSS: навбар (site-nav, nav-progress),
to-top, тосты (toast-box/toast-x), `head-panel` (вступительный блок страницы), `head-stats`
(grid равных плиток, вариант `--3`), `total-panel`, `toolbar`/фильтры, `cta-card`, `pf-empty`,
`section-head`, `block-title`, футер (footer-grid/footer-cols), reveal/is-in, кнопки btn-soft.

Страничные CSS: index (hero, ticker, attack-flow/flow-card/flow-1…4, rule-list, feature-card),
platforms (pf-card, кольца прогресса, легенда, фильтры/сортировка), platform_detail (cl-item,
cl-path, cl-shot), test (q-card, панель результата), threats (th-card, th-ptag), instruction
(ins-step, ins-q). У about своего CSS нет.

**Кэш-версии**: каждая ссылка на статику имеет `?v=N` (актуальные значения — в таблице §3).
**При изменении CSS/JS поднимайте N** в шаблоне, иначе браузер покажет старую версию.
test.css и instruction.css сейчас без `?v` — при их изменении добавьте `?v=1`.

## 8. JS

Стиль: IIFE, 'use strict', ES5-совместимый код, без фреймворков и сборки.

- **common.js** (в base.html до extra_js): навбар/тень/прогресс скролла, кнопка «наверх»,
  reveal через IntersectionObserver, тосты `window.idToast(msg)`, закрытие мобильного меню.
- **index.js**: scrollspy навбара (ссылки `[data-sec]`, секции #top/#infographic, rootMargin
  '-45% 0px -50% 0px'; вне секций акцент возвращается на «Главная»); бегущая строка на rAF —
  при наведении **замедляется** до base/4 с плавным easing, не останавливается; `equalizeFixes` —
  выравнивает высоту `.flow-fix` по максимуму при ширине ≥768px (resize/load/fonts.ready).
- **platforms.js**: прогресс из localStorage, кольца (длина окружности 119.4), легенда с логотипами
  (`data-logo`), фильтры по категории, сортировка, переключение вида, сброс с confirm+тост.
- **platform_detail.js**: чекбоксы `data-key="slug-order"`, запись прогресса, подсказки и тосты из T.
- **test.js**: ответы `{answers: {order: idx}}` в localStorage, панель результата, вердикты по
  порогам 90/70/50 из T, разбор по темам.
- **threats.js**: фильтры категории/критичности и поиск по карточкам.

## 9. localStorage (контракт)

- `idprotection_progress` — отметки чек-листов: ключ `slug-порядковый_номер` (1-based,
  равен ChecklistItem.order), значение true.
- `idprotection_test` — `{answers: {order: idx}}`.
- `platforms.js` и `platform_detail.js` обязаны использовать одинаковые ключи — иначе прогресс
  на карточках и на странице платформы разойдётся.

## 10. Админка и сиды

Все модели зарегистрированы в `core/admin.py` (SiteText: list key/group/short_text/description,
фильтр по group, поиск). Новые модели регистрируйте там же.

`seed_data.py` (destructive): весь контент + модульные таблицы привязок и дополнений —
`PLATFORM_THREATS` (5 платформенных угроз с platform_slugs), `PLATFORM_LOGOS` (slug → путь в
media/logos/), `ITEM_SCREENSHOTS` ((slug, order) → (путь, подпись)). Привязки применяются
после создания чек-листов; файлы картинок лежат в `media/` репозитория.
`seed_texts.py`: 200 ключей, get_or_create — безопасно повторять.

Правки владельца в админке живут только в его `db.sqlite3` (файла нет в репозитории). Чтобы
изменение контента попало к другим — переносите его в сиды (как PLATFORM_THREATS) или коммитьте
файлы media; саму БД не коммитить.

## 11. Правила контента и дизайна (согласованы с владельцем)

1. Тексты — как у готового публичного ресурса. **Запрещены** «учебный», «студенческий» и
   проектно-отчётные формулировки; на «О проекте» нет секций про техстек и «критерии качества».
2. Логотип платформы везде, где есть иконка платформы; fallback — icon_class на фоне color.
3. Вступительные секции страниц — визуальные блоки `head-panel`, не текст на фоне.
4. Ряды плиток-свойств — равной ширины (`head-stats`, CSS grid), не Bootstrap-колонки.
5. Бегущая строка при наведении замедляется, не останавливается.
6. Инфографика: просторные карточки на всю ширину контейнера с цветовой эскалацией
   (--primary → --warn-dark → --danger → --danger-dark), не бледно и не ужато; блоки рекомендаций
   (.flow-fix) одинаковой высоты; правила — горизонтальной полосой под карточками.
7. Футер компактный: бренд+описание, разделы в две колонки, блок «О данных»; без колонки платформ.
8. Блоки и плитки в одном ряду — одинаковых размеров (ширина и высота).

## 12. Подводные камни среды

- Git в `C:\Program Files\Git`; терминалы со старым PATH не видят `git` — вызывайте
  `"C:\Program Files\Git\bin\git.exe"`.
- Файлы UTF-8 с кириллицей; инструменты в cp1251 падают — запускайте с `set PYTHONUTF8=1&& …`.
- Форматирование шаблонов: djhtml (ставить временно и удалять). Отступы: Python — 4 пробела,
  CSS/HTML — 2 пробела.
- Тестовый клиент без `settings.ALLOWED_HOSTS=['testserver']` даёт 400 DisallowedHost.
- `db.sqlite3`, `venv/`, `staticfiles/` в .gitignore; `media/` коммитится намеренно;
  `Скриншоты/` игнорируется (в Dzen-2 виден реальный пароль приложения — никогда не коммитить).
- AGENTS.md правится только по явной просьбе владельца (политика защищает файл от самоизменения).

## 13. Верификация изменений

1. `manage.py check` — без проблем.
2. Тестовый клиент: все затронутые страницы 200; новые тексты/элементы присутствуют в HTML.
3. Изменение моделей: makemigrations + migrate; при необходимости обновить сиды.
4. Изменение статики: поднять `?v=N` в шаблоне.
5. Изменение сидов: прогнать на временной БД (§2) и сверить counts/привязки с рабочей.
6. Интерактив (localStorage, фильтры, scrollspy, тикер) — финальная проверка в браузере владельцем.

## 14. Git

Remote origin: https://github.com/ctribog/idprotection, ветка main; автор коммитов
ctribog <ctribog@users.noreply.github.com>. Сообщения коммитов — по-русски, описывают суть.
Коммитить: код, шаблоны, статику, media/, документацию. Не коммитить: db.sqlite3, venv/,
Скриншоты/. Пуш — по просьбе владельца.
