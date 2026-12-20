from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('platforms/', views.platforms, name='platforms'),
    path('platform/<slug:slug>/', views.platform_detail, name='platform_detail'),
    path('instruction/', views.instruction, name='instruction'),
    path('test/', views.test, name='test'),
    path('about/', views.about, name='about'),
    path('threats/', views.threats, name='threats'),
]