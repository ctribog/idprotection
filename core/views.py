from django.shortcuts import render, get_object_or_404
from .models import (
    Platform, ChecklistItem, Question, ThreatMethod,
    Recommendation, InfographicStage, SecurityRule, Page
)


def index(request):
    platforms_count = Platform.objects.filter(is_active=True).count()
    checklist_count = ChecklistItem.objects.count()
    questions_count = Question.objects.filter(is_active=True).count()

    recommendations = Recommendation.objects.filter(is_active=True).order_by('order')
    stage_icons = {
        1: 'bi-eye',
        2: 'bi-link-45deg',
        3: 'bi-box-arrow-in-right',
        4: 'bi-lock-fill',
    }
    infographic_stages = [
        {'stage': s, 'icon': stage_icons.get(s.order, 'bi-arrow-right-circle')}
        for s in InfographicStage.objects.all().order_by('order')
    ]
    security_rules = SecurityRule.objects.all().order_by('order')

    return render(request, 'index.html', {
        'platforms_count': platforms_count,
        'checklist_count': checklist_count,
        'questions_count': questions_count,
        'recommendations': recommendations,
        'infographic_stages': infographic_stages,
        'security_rules': security_rules,
    })


def platforms(request):
    platforms_qs = Platform.objects.filter(is_active=True).order_by('order')
    cat_counts = {
        key: platforms_qs.filter(category=key).count()
        for key, _ in Platform.CATEGORY_CHOICES
    }
    return render(request, 'platforms.html', {
        'platforms': platforms_qs,
        'page': Page.objects.filter(slug='platforms').first(),
        'total_items': ChecklistItem.objects.filter(platform__is_active=True).count(),
        'cat_counts': cat_counts,
        'questions_count': Question.objects.filter(is_active=True).count(),
    })


def platform_detail(request, slug):
    platform = get_object_or_404(Platform, slug=slug, is_active=True)
    items = platform.checklist_items.all().order_by('order')
    checklist = [
        {
            'item': item,
            'steps': [s.strip() for s in item.steps.splitlines() if s.strip()],
        }
        for item in items
    ]
    next_platform = Platform.objects.filter(
        is_active=True, order__gt=platform.order,
    ).order_by('order', 'name').first()
    return render(request, 'platform_detail.html', {
        'platform': platform,
        'checklist': checklist,
        'items_count': items.count(),
        'next_platform': next_platform,
    })


def instruction(request):
    return render(request, 'instruction.html', {
        'page': Page.objects.filter(slug='instruction').first(),
    })


def test(request):
    questions = Question.objects.filter(is_active=True).order_by('order')
    return render(request, 'test.html', {
        'page': Page.objects.filter(slug='test').first(),
        'questions': questions,
        'questions_count': questions.count(),
    })


def about(request):
    return render(request, 'about.html', {
        'page': Page.objects.filter(slug='about').first(),
        'platforms_count': Platform.objects.filter(is_active=True).count(),
        'checklist_count': ChecklistItem.objects.filter(platform__is_active=True).count(),
        'questions_count': Question.objects.filter(is_active=True).count(),
        'threats_count': ThreatMethod.objects.count(),
    })


def threats(request):
    threats_qs = ThreatMethod.objects.prefetch_related('platforms').order_by('-severity', 'title')
    category_icons = {
        'deception': 'bi-chat-square-text',
        'technical': 'bi-cpu',
        'infra': 'bi-hdd-network',
        'physical': 'bi-phone',
    }
    methods = [
        {
            'm': t,
            'icon': category_icons.get(t.category, 'bi-exclamation-triangle'),
            'signs': [s.strip() for s in t.signs.splitlines() if s.strip()],
            'countermeasures': [s.strip() for s in t.countermeasures.splitlines() if s.strip()],
        }
        for t in threats_qs
    ]
    cat_counts = {
        key: threats_qs.filter(category=key).count()
        for key, _ in ThreatMethod.CATEGORY_CHOICES
    }
    return render(request, 'threats.html', {
        'page': Page.objects.filter(slug='threats').first(),
        'methods': methods,
        'threats_count': threats_qs.count(),
        'critical_count': threats_qs.filter(severity=3).count(),
        'cat_counts': cat_counts,
    })
