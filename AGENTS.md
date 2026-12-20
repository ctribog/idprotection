# AGENTS.md — гид для разработчиков и ИИ-агентов

Быстрый контекст по проекту ID-Защита (Django). Прочитайте перед внесением изменений.

## Что это

Сайт с рекомендациями по безопасности аккаунтов в соцсетях: чек-листы с отметками в localStorage, каталог угроз, тест знаний, инфографика, инструкция. Один проект `idprotection`, одно приложение `core`. Весь контент — в БД, управляется через админку.

## Команды (Windows, cmd)

Используйте Python из venv: `venv\Scripts\python.exe`.

```
venv\Scripts\python.exe manage.py check
venv\Scripts\python.exe manage.py runserver
venv\Scripts\python.exe manage.py makemigrations core && venv\Scripts\python.exe manage.py migrate
venv\Scripts\python.exe manage.py seed_data     # пересоздаёт ВЕСЬ контент (destructive)
venv\Scripts\python.exe manage.py seed_texts    # тексты интерфейса, get_or_create (безопасно)
```

Проверка рендеринга без браузера (тестовый клиент требует временный ALLOWED_HOSTS):

```
venv\Scripts\python.exe manage.py shell -c "from django.conf import settings; settings.ALLOWED_HOSTS=['testserver']; from django.test import Client; c=Client(); print(c.get('/platforms/').status_code)"
```

Все 12 страниц должны отдавать 200: `/`, `/platforms/`, `/test/`, `/instruction/`, `/threats/`, `/about/`, `/platform/{vk,telegram,youtube,dzen,github,tiktok}/`.

## Архитектура и ключевые паттерны

- **Модели** (`core/models.py`): `Platform` (есть `logo` ImageField), `ChecklistItem` (`screenshot`, `steps` построчно), `Question`, `ThreatMethod` (`signs`/`countermeasures` построчно, M2M platforms), `Recommendation`, `InfographicStage`, `SecurityRule`, `Page` (заголовок+лид страниц), `SiteText` (key→text, группы).
- **Тексты интерфейса**: модель `SiteText` → контекст-процессор `core/context_processors.py::site_texts` отдаёт dict `texts` во все шаблоны и `texts_js_json` (группа `js`) → `base.html` публикует `window.IDTEXTS`. В шаблонах: `{{ texts.ключ|default:"fallback" }}`. В JS: `var T = window.IDTEXTS || {}; T.ключ || 'fallback'`. Динамические числа: фильтр `fill` (`core/templatetags/core_tags.py`) заменяет `{count}`; в JS — `.replace('{done}', …)` и т.п.
- **Новый текст** = добавить ключ в `seed_texts.py` + использовать в шаблоне/JS с fallback + создать запись в БД (запустить `seed_texts`).
- **CSS**: `common.css` — общие компоненты (навбар, футер, `head-panel`, `info-tile`, `head-stats`, `total-panel`, `toolbar`, `cta-card`, `pf-empty`, reveal). На каждую страницу — свой CSS. Не дублируйте общие компоненты в страничных CSS.
- **JS**: `common.js` — навбар/скролл/reveal/тосты (`window.idToast`), подключён в `base.html` до `extra_js`. Страничные JS самодостаточны (IIFE, 'use strict', ES5-стиль).
- **Кэш-версии**: ссылки на статику в шаблонах имеют `?v=N`. **При изменении CSS/JS файла поднимайте N** в соответствующем шаблоне, иначе браузер пользователя покажет старую версию.
- **localStorage**: `idprotection_progress` — отметки чек-листов, ключ `slug-порядковый_номер` (1-based, соответствует `ChecklistItem.order`); `idprotection_test` — `{answers: {order: idx}}`. `platforms.js` и `platform_detail.js` обязаны использовать одинаковые ключи.
- **Админка**: все модели зарегистрированы в `core/admin.py`; новые модели регистрируйте там же.

## Правила контента и дизайна (согласованы с владельцем)

1. Тексты сайта — как у готового публичного ресурса. **Запрещены** слова «учебный», «студенческий» и проектно-отчётные формулировки. На странице «О проекте» не должно быть секций про техстек («Как устроен ресурс») и «Критерии качества».
2. Иконки платформ: есть `logo` → показывать логотип; нет → иконка (`icon_class`) на фоне цвета акцента (`color`). Действует везде: карточки платформ, легенда прогресса, теги в каталоге угроз.
3. Вступительные секции страниц — визуальные блоки (`head-panel`), не текст на фоне.
4. Ряды плиток-свойств — равной ширины: компонент `head-stats` (CSS grid), не Bootstrap-колонки.
5. Бегущая строка на главной при наведении **замедляется** (rAF в `index.js`), не останавливается.

## Подводные камни среды

- Git установлен в `C:\Program Files\Git`; терминалы со старым PATH не видят `git` — вызывайте `"C:\Program Files\Git\bin\git.exe"`.
- Файлы UTF-8 с кириллицей; инструменты, читающие в кодировке Windows (cp1251), падают. Запускайте с `set PYTHONUTF8=1&& …` (например, djhtml).
- Форматирование шаблонов: `djhtml` (ставить временно, `pip install djhtml`, затем удалить). Отступы: Python — 4 пробела, CSS/HTML — 2 пробела.
- `db.sqlite3` и `venv/` в `.gitignore`; `media/` **коммитится намеренно** (скриншоты/логотипы нужны в репозитории).
- Node.js в системе нет — синтаксис JS проверяется только в браузере.

## Верификация изменений

1. `manage.py check` — без проблем.
2. Тестовый клиент: все затронутые страницы 200, новые тексты/элементы присутствуют в HTML.
3. При изменении моделей: `makemigrations` + `migrate`, при необходимости обновить `seed_data`/`seed_texts`.
4. При изменении статики: поднять `?v=N`.
5. Интерактив (localStorage, фильтры) — финальная проверка в браузере владельцем.
