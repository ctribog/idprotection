from django import template

register = template.Library()


@register.filter
def fill(value, arg):
    """Подставляет значение вместо {count} в тексте из админки."""
    return str(value).replace('{count}', str(arg))
