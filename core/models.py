from django.db import models
from django.urls import reverse


class Platform(models.Model):
    """Платформа (ВКонтакте, Telegram, YouTube и т.д.)."""

    CATEGORY_CHOICES = [
        ('social', 'Соцсеть'),
        ('messenger', 'Мессенджер'),
        ('media', 'Медиа'),
        ('dev', 'Разработка'),
    ]

    slug = models.SlugField(
        max_length=50, unique=True, verbose_name='Слаг (URL)',
        help_text='Используется в адресе: /platform/vk/',
    )
    name = models.CharField(max_length=100, verbose_name='Название')
    subtitle = models.CharField(max_length=150, blank=True, verbose_name='Подзаголовок')
    description = models.TextField(verbose_name='Описание')
    icon_class = models.CharField(
        max_length=50, verbose_name='CSS-класс иконки',
        help_text='Например: bi-chat-dots, bi-telegram. Используется, если логотип не загружен.',
    )
    logo = models.ImageField(
        upload_to='logos/', blank=True, null=True,
        verbose_name='Логотип платформы',
        help_text='PNG/SVG с прозрачным фоном. Если не загружен — показывается иконка на фоне цвета акцента.',
    )
    color = models.CharField(
        max_length=20, verbose_name='Цвет акцента',
        help_text='HEX-код, например: #2563eb',
    )
    category = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, verbose_name='Категория',
    )
    order = models.PositiveIntegerField(default=0, verbose_name='Порядок сортировки')
    is_active = models.BooleanField(default=True, verbose_name='Активна')

    class Meta:
        verbose_name = 'Платформа'
        verbose_name_plural = 'Платформы'
        ordering = ['order', 'name']

    def __str__(self):
        return self.name

    def get_absolute_url(self):
        return reverse('platform_detail', kwargs={'slug': self.slug})

    @property
    def items_count(self):
        return self.checklist_items.count()


class ChecklistItem(models.Model):
    """Пункт чек-листа безопасности для конкретной платформы."""

    platform = models.ForeignKey(
        Platform, on_delete=models.CASCADE,
        related_name='checklist_items', verbose_name='Платформа',
    )
    order = models.PositiveIntegerField(default=0, verbose_name='Порядок')
    title = models.CharField(max_length=255, verbose_name='Заголовок пункта')
    description = models.TextField(verbose_name='Описание')
    setting_path = models.CharField(
        max_length=255, blank=True, verbose_name='Путь к настройке',
        help_text='Например: VK ID → Безопасность и вход → Пароль',
    )
    steps = models.TextField(
        blank=True, verbose_name='Шаги выполнения',
        help_text='По одному шагу на строку',
    )
    screenshot = models.ImageField(
        upload_to='screens/%Y/%m/', blank=True, null=True,
        verbose_name='Скриншот настройки',
    )
    screenshot_caption = models.CharField(
        max_length=255, blank=True, verbose_name='Подпись к скриншоту',
    )

    class Meta:
        verbose_name = 'Пункт чек-листа'
        verbose_name_plural = 'Пункты чек-листа'
        ordering = ['platform', 'order']

    def __str__(self):
        return f'{self.platform.name} · {self.order:02d}. {self.title}'


class Question(models.Model):
    """Вопрос для тестирования знаний."""

    CATEGORY_CHOICES = [
        ('passwords', 'Пароли'),
        ('twofa', 'Второй фактор'),
        ('phishing', 'Фишинг'),
        ('access', 'Сеансы и доступы'),
        ('recovery', 'Восстановление'),
        ('privacy', 'Приватность'),
    ]

    ANSWER_CHOICES = [
        (0, 'A'),
        (1, 'B'),
        (2, 'C'),
        (3, 'D'),
    ]

    category = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, verbose_name='Тема',
    )
    order = models.PositiveIntegerField(default=0, verbose_name='Порядок')
    question_text = models.TextField(verbose_name='Текст вопроса')
    option_a = models.CharField(max_length=255, verbose_name='Вариант A')
    option_b = models.CharField(max_length=255, verbose_name='Вариант B')
    option_c = models.CharField(max_length=255, verbose_name='Вариант C')
    option_d = models.CharField(max_length=255, verbose_name='Вариант D')
    correct_answer = models.IntegerField(
        choices=ANSWER_CHOICES, verbose_name='Правильный ответ',
    )
    explanation = models.TextField(verbose_name='Пояснение')
    is_active = models.BooleanField(default=True, verbose_name='Активен')

    class Meta:
        verbose_name = 'Вопрос теста'
        verbose_name_plural = 'Вопросы теста'
        ordering = ['order']

    def __str__(self):
        return f'Вопрос {self.order}: {self.question_text[:50]}...'


class ThreatMethod(models.Model):
    """Метод деструктивного воздействия."""

    SEVERITY_CHOICES = [
        (1, 'Средняя'),
        (2, 'Высокая'),
        (3, 'Критично'),
    ]

    CATEGORY_CHOICES = [
        ('deception', 'Обман'),
        ('technical', 'Технические'),
        ('infra', 'Инфраструктура'),
        ('physical', 'Физический доступ'),
    ]

    title = models.CharField(max_length=200, verbose_name='Название метода')
    subtitle = models.CharField(max_length=200, blank=True, verbose_name='Подзаголовок')
    description = models.TextField(verbose_name='Описание')
    severity = models.IntegerField(
        choices=SEVERITY_CHOICES, default=2, verbose_name='Критичность',
    )
    category = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, verbose_name='Категория',
    )
    signs = models.TextField(
        verbose_name='Признаки', help_text='По одному признаку на строку',
    )
    countermeasures = models.TextField(
        verbose_name='Контрмеры', help_text='По одной контрмере на строку',
    )
    platforms = models.ManyToManyField(
        Platform, blank=True, related_name='threats',
        verbose_name='Платформы',
    )
    keywords = models.CharField(
        max_length=255, blank=True, verbose_name='Ключевые слова',
        help_text='Через запятую, для поиска',
    )

    class Meta:
        verbose_name = 'Метод воздействия'
        verbose_name_plural = 'Методы воздействия'
        ordering = ['-severity', 'title']

    def __str__(self):
        return self.title


class Recommendation(models.Model):
    """Рекомендация для бегущей строки на главной."""

    icon_class = models.CharField(
        max_length=50, verbose_name='CSS-класс иконки',
        help_text='Например: bi-key, bi-shield-lock',
    )
    text = models.CharField(max_length=255, verbose_name='Текст рекомендации')
    order = models.PositiveIntegerField(default=0, verbose_name='Порядок')
    is_active = models.BooleanField(default=True, verbose_name='Активна')

    class Meta:
        verbose_name = 'Рекомендация'
        verbose_name_plural = 'Рекомендации'
        ordering = ['order']

    def __str__(self):
        return self.text[:50] + '...'


class InfographicStage(models.Model):
    """Стадия инфографики 'Как уводят аккаунт'."""

    order = models.PositiveIntegerField(verbose_name='Порядок (номер стадии)')
    title = models.CharField(max_length=100, verbose_name='Название стадии')
    description = models.TextField(verbose_name='Описание')
    countermeasure = models.CharField(
        max_length=255, verbose_name='Контрмера',
        help_text='Что делать на этой стадии',
    )

    class Meta:
        verbose_name = 'Стадия инфографики'
        verbose_name_plural = 'Стадии инфографики'
        ordering = ['order']

    def __str__(self):
        return f'{self.order}. {self.title}'


class SecurityRule(models.Model):
    """Правило безопасности (три правила на главной)."""

    order = models.PositiveIntegerField(verbose_name='Порядок (01, 02, 03)')
    title = models.CharField(max_length=100, verbose_name='Заголовок правила')
    description = models.CharField(max_length=255, verbose_name='Описание')

    class Meta:
        verbose_name = 'Правило безопасности'
        verbose_name_plural = 'Правила безопасности'
        ordering = ['order']

    def __str__(self):
        return f'{self.order:02d}. {self.title}'


class Page(models.Model):
    """Контент страниц (заголовки, лиды)."""

    slug = models.SlugField(max_length=50, unique=True, verbose_name='Слаг')
    title = models.CharField(max_length=255, verbose_name='Заголовок')
    lead = models.TextField(verbose_name='Описание (лид)')

    class Meta:
        verbose_name = 'Страница'
        verbose_name_plural = 'Страницы'
        ordering = ['slug']

    def __str__(self):
        return self.title


class SiteText(models.Model):
    """Текст сайта, редактируемый через админку (ключ → текст)."""

    GROUP_CHOICES = [
        ('common', 'Общие'),
        ('index', 'Главная'),
        ('platforms', 'Платформы'),
        ('platform_detail', 'Страница платформы'),
        ('test', 'Тест'),
        ('threats', 'Угрозы'),
        ('instruction', 'Инструкция'),
        ('about', 'О проекте'),
        ('js', 'JS-строки'),
    ]

    key = models.SlugField(
        max_length=100, unique=True, verbose_name='Ключ',
        help_text='Например: index_hero_title. Не меняйте без необходимости.',
    )
    group = models.CharField(
        max_length=20, choices=GROUP_CHOICES, verbose_name='Группа',
    )
    text = models.TextField(verbose_name='Текст')
    description = models.CharField(
        max_length=255, blank=True, verbose_name='Где используется',
    )

    class Meta:
        verbose_name = 'Текст сайта'
        verbose_name_plural = 'Тексты сайта'
        ordering = ['group', 'key']

    def __str__(self):
        return self.key