from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import (
    ReporteNovedad, EvidenciaNovedad, HistorialNovedad,
    Diagnostico, Autorizacion, Mantenimiento,
)
from .serializers import (
    ReporteNovedadSerializer, EvidenciaNovedadSerializer, HistorialNovedadSerializer,
    DiagnosticoSerializer, AutorizacionSerializer, MantenimientoSerializer,
)


class ReporteNovedadViewSet(viewsets.ModelViewSet):
    queryset = ReporteNovedad.objects.all()
    serializer_class = ReporteNovedadSerializer
    permission_classes = [IsAuthenticated]


class EvidenciaNovedadViewSet(viewsets.ModelViewSet):
    queryset = EvidenciaNovedad.objects.all()
    serializer_class = EvidenciaNovedadSerializer
    permission_classes = [IsAuthenticated]


class HistorialNovedadViewSet(viewsets.ModelViewSet):
    queryset = HistorialNovedad.objects.all()
    serializer_class = HistorialNovedadSerializer
    permission_classes = [IsAuthenticated]


class DiagnosticoViewSet(viewsets.ModelViewSet):
    queryset = Diagnostico.objects.all()
    serializer_class = DiagnosticoSerializer
    permission_classes = [IsAuthenticated]


class AutorizacionViewSet(viewsets.ModelViewSet):
    queryset = Autorizacion.objects.all()
    serializer_class = AutorizacionSerializer
    permission_classes = [IsAuthenticated]


class MantenimientoViewSet(viewsets.ModelViewSet):
    queryset = Mantenimiento.objects.all()
    serializer_class = MantenimientoSerializer
    permission_classes = [IsAuthenticated]
