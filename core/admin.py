from django.contrib import admin
from .models import Platform, ChecklistItem, Question, ThreatMethod
from .models import Recommendation, InfographicStage, SecurityRule, Page, SiteText


@admin.register(Platform)
class PlatformAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'category', 'order', 'is_active', 'items_count')
    list_filter = ('category', 'is_active')
    search_fields = ('name', 'slug', 'description')
    prepopulated_fields = {'slug': ('name',)}
    list_editable = ('order', 'is_active')
    ordering = ('order', 'name')

    def items_count(self, obj):
        return obj.checklist_items.count()
    items_count.short_description = 'Пунктов'


@admin.register(ChecklistItem)
class ChecklistItemAdmin(admin.ModelAdmin):
    list_display = ('title', 'platform', 'order', 'has_screenshot')
    list_filter = ('platform',)
    search_fields = ('title', 'description', 'setting_path')
    list_editable = ('order',)
    ordering = ('platform', 'order')

    def has_screenshot(self, obj):
        return bool(obj.screenshot)
    has_screenshot.short_description = 'Скриншот'
    has_screenshot.boolean = True


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('short_question', 'category', 'order', 'correct_answer', 'is_active')
    list_filter = ('category', 'is_active')
    search_fields = ('question_text', 'explanation')
    list_editable = ('order', 'is_active')
    ordering = ('order',)

    def short_question(self, obj):
        return obj.question_text[:80] + ('...' if len(obj.question_text) > 80 else '')
    short_question.short_description = 'Вопрос'


@admin.register(ThreatMethod)
class ThreatMethodAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'severity', 'platforms_count')
    list_filter = ('category', 'severity')
    search_fields = ('title', 'subtitle', 'description', 'keywords')
    filter_horizontal = ('platforms',)
    ordering = ('-severity', 'title')

    def platforms_count(self, obj):
        return obj.platforms.count()
    platforms_count.short_description = 'Платформ'


@admin.register(Recommendation)
class RecommendationAdmin(admin.ModelAdmin):
    list_display = ('text', 'icon_class', 'order', 'is_active')
    list_editable = ('order', 'is_active')
    search_fields = ('text',)
    ordering = ('order',)


@admin.register(InfographicStage)
class InfographicStageAdmin(admin.ModelAdmin):
    list_display = ('order', 'title', 'description')
    list_display_links = ('title',)
    list_editable = ('order',)
    ordering = ('order',)


@admin.register(SecurityRule)
class SecurityRuleAdmin(admin.ModelAdmin):
    list_display = ('order', 'title', 'description')
    list_display_links = ('title',)
    list_editable = ('order',)
    ordering = ('order',)


@admin.register(Page)
class PageAdmin(admin.ModelAdmin):
    list_display = ('slug', 'title')
    search_fields = ('slug', 'title', 'lead')
    ordering = ('slug',)


@admin.register(SiteText)
class SiteTextAdmin(admin.ModelAdmin):
    list_display = ('key', 'group', 'short_text', 'description')
    list_filter = ('group',)
    search_fields = ('key', 'text', 'description')
    ordering = ('group', 'key')

    def short_text(self, obj):
        return obj.text[:80] + ('...' if len(obj.text) > 80 else '')
    short_text.short_description = 'Текст'