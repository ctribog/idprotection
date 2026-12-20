import json

from .models import SiteText


def site_texts(request):
    texts = {}
    js_texts = {}
    for t in SiteText.objects.all():
        texts[t.key] = t.text
        if t.group == 'js':
            js_texts[t.key] = t.text
    return {
        'texts': texts,
        'texts_js_json': json.dumps(js_texts, ensure_ascii=False),
    }
