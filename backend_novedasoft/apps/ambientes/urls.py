"""Rutas de la app ambientes."""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .viewsets import AmbienteViewSet, MallaHorariaViewSet

router = DefaultRouter()
router.register(r"ambientes", AmbienteViewSet, basename="ambientes")
router.register(r"mallas-horarias", MallaHorariaViewSet, basename="mallas-horarias")

urlpatterns = [
    path("", include(router.urls)),
]
