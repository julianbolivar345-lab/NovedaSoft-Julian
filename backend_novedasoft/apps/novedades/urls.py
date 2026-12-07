"""Rutas de la app novedades."""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .viewsets import (
    ReporteNovedadViewSet, EvidenciaNovedadViewSet, HistorialNovedadViewSet,
    DiagnosticoViewSet, AutorizacionViewSet, MantenimientoViewSet,
)

router = DefaultRouter()
router.register(r"reportes-novedad", ReporteNovedadViewSet, basename="reportes-novedad")
router.register(r"evidencias", EvidenciaNovedadViewSet, basename="evidencias")
router.register(r"historial-novedad", HistorialNovedadViewSet, basename="historial-novedad")
router.register(r"diagnosticos", DiagnosticoViewSet, basename="diagnosticos")
router.register(r"autorizaciones", AutorizacionViewSet, basename="autorizaciones")
router.register(r"mantenimientos", MantenimientoViewSet, basename="mantenimientos")

urlpatterns = [
    path("", include(router.urls)),
]
