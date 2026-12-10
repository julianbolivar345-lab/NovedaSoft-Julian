from rest_framework import viewsets
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from apps.comun.permissions import (
    PuedeAccederReportesNovedad,
    PuedeAccederEvidencias,
    PuedeAccederHistorialNovedad,
    PuedeAccederDiagnosticos,
    PuedeAccederAutorizaciones,
    PuedeAccederMantenimientos,
)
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
    permission_classes = [PuedeAccederReportesNovedad]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["radicado", "instructor", "ambiente", "equipo", "nivel_impacto", "estado", "fecha_reporte", "fecha_resolucion"]
    search_fields = ["radicado", "instructor__email", "ambiente__codigo", "categoria", "placa_serial", "elemento_afectado", "descripcion", "resolucion_texto"]
    ordering_fields = ["radicado", "fecha_reporte", "fecha_resolucion", "nivel_impacto", "estado"]
    ordering = ["-fecha_reporte"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "instructor":
            return qs.filter(instructor=user)
        if rol == "cuentadante":
            return qs.filter(equipo__cuentadante=user)
        return qs

    def perform_create(self, serializer):
        serializer.save(instructor=self.request.user)


class EvidenciaNovedadViewSet(viewsets.ModelViewSet):
    queryset = EvidenciaNovedad.objects.all()
    serializer_class = EvidenciaNovedadSerializer
    permission_classes = [PuedeAccederEvidencias]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["novedad", "subido_en"]
    search_fields = ["novedad__radicado", "archivo"]
    ordering_fields = ["subido_en"]
    ordering = ["-subido_en"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "instructor":
            return qs.filter(novedad__instructor=user)
        if rol == "cuentadante":
            return qs.filter(novedad__equipo__cuentadante=user)
        return qs


class HistorialNovedadViewSet(viewsets.ModelViewSet):
    queryset = HistorialNovedad.objects.all()
    serializer_class = HistorialNovedadSerializer
    permission_classes = [PuedeAccederHistorialNovedad]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["novedad", "usuario", "estado_anterior", "estado_nuevo", "fecha_cambio"]
    search_fields = ["novedad__radicado", "usuario__email", "estado_anterior", "estado_nuevo", "comentario"]
    ordering_fields = ["fecha_cambio", "estado_anterior", "estado_nuevo"]
    ordering = ["-fecha_cambio"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "instructor":
            return qs.filter(novedad__instructor=user)
        if rol == "cuentadante":
            return qs.filter(novedad__equipo__cuentadante=user)
        return qs


class DiagnosticoViewSet(viewsets.ModelViewSet):
    queryset = Diagnostico.objects.all()
    serializer_class = DiagnosticoSerializer
    permission_classes = [PuedeAccederDiagnosticos]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["novedad", "tecnico", "fecha_diagnostico"]
    search_fields = ["novedad__radicado", "tecnico__email", "hallazgos", "sla_restante"]
    ordering_fields = ["fecha_diagnostico"]
    ordering = ["-fecha_diagnostico"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "instructor":
            return qs.filter(novedad__instructor=user)
        if rol == "cuentadante":
            return qs.filter(novedad__equipo__cuentadante=user)
        return qs


class AutorizacionViewSet(viewsets.ModelViewSet):
    queryset = Autorizacion.objects.all()
    serializer_class = AutorizacionSerializer
    permission_classes = [PuedeAccederAutorizaciones]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["novedad", "aprobador", "estado", "fecha_decision"]
    search_fields = ["novedad__radicado", "aprobador__email", "estado", "comentario"]
    ordering_fields = ["fecha_decision", "estado"]
    ordering = ["-fecha_decision"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "instructor":
            return qs.filter(novedad__instructor=user)
        if rol == "cuentadante":
            return qs.filter(novedad__equipo__cuentadante=user)
        return qs


class MantenimientoViewSet(viewsets.ModelViewSet):
    queryset = Mantenimiento.objects.all()
    serializer_class = MantenimientoSerializer
    permission_classes = [PuedeAccederMantenimientos]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["novedad", "responsable", "tipo", "fecha_inicio", "fecha_cierre"]
    search_fields = ["novedad__radicado", "responsable__email", "tipo", "accion_realizada", "repuestos_utilizados"]
    ordering_fields = ["fecha_inicio", "fecha_cierre", "tipo"]
    ordering = ["-fecha_inicio"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "instructor":
            return qs.filter(novedad__instructor=user)
        if rol == "cuentadante":
            return qs.filter(novedad__equipo__cuentadante=user)
        return qs
