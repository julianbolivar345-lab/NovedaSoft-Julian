"""Rutas de la app personas."""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .viewsets import PersonaViewSet, RolPermisoViewSet

router = DefaultRouter()
router.register(r"personas", PersonaViewSet, basename="personas")
router.register(r"rol-permisos", RolPermisoViewSet, basename="rol-permisos")

urlpatterns = [
    path("", include(router.urls)),
]
