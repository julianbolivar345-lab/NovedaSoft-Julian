"""Rutas de la app comun."""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .viewsets import NotificacionViewSet, AuditoriaViewSet

router = DefaultRouter()
router.register(r"notificaciones", NotificacionViewSet, basename="notificaciones")
router.register(r"auditoria", AuditoriaViewSet, basename="auditoria")

urlpatterns = [
    path("", include(router.urls)),
]
