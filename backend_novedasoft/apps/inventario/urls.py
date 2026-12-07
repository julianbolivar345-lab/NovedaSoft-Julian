"""Rutas de la app inventario."""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .viewsets import PlacaViewSet, EquipoViewSet, ActaCorresponsabilidadViewSet

router = DefaultRouter()
router.register(r"placas", PlacaViewSet, basename="placas")
router.register(r"equipos", EquipoViewSet, basename="equipos")
router.register(r"actas", ActaCorresponsabilidadViewSet, basename="actas")

urlpatterns = [
    path("", include(router.urls)),
]
