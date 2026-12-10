from rest_framework import viewsets
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from apps.comun.permissions import (
    PuedeAccederInventario,
    PuedeAccederActas,
)
from .models import Placa, Equipo, ActaCorresponsabilidad
from .serializers import PlacaSerializer, EquipoSerializer, ActaCorresponsabilidadSerializer


class PlacaViewSet(viewsets.ModelViewSet):
    queryset = Placa.objects.all()
    serializer_class = PlacaSerializer
    permission_classes = [PuedeAccederInventario]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["numero_placa", "marca", "modelo", "fecha_registro"]
    search_fields = ["numero_placa", "serial_fabricante", "marca", "modelo"]
    ordering_fields = ["numero_placa", "serial_fabricante", "marca", "modelo", "fecha_registro"]
    ordering = ["numero_placa"]


class EquipoViewSet(viewsets.ModelViewSet):
    queryset = Equipo.objects.all()
    serializer_class = EquipoSerializer
    permission_classes = [PuedeAccederInventario]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["codigo_activo", "placa", "ambiente", "cuentadante", "categoria", "estado_operativo"]
    search_fields = ["codigo_activo", "nombre", "descripcion", "categoria", "puesto_ubicacion", "estado_operativo"]
    ordering_fields = ["codigo_activo", "nombre", "categoria", "estado_operativo"]
    ordering = ["codigo_activo"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "cuentadante":
            return qs.filter(cuentadante=user)
        return qs


class ActaCorresponsabilidadViewSet(viewsets.ModelViewSet):
    queryset = ActaCorresponsabilidad.objects.all()
    serializer_class = ActaCorresponsabilidadSerializer
    permission_classes = [PuedeAccederActas]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["numero_acta", "ambiente", "responsable_entrega", "responsable_recibe", "fecha_acta", "firmada"]
    search_fields = ["numero_acta", "observaciones"]
    ordering_fields = ["numero_acta", "fecha_acta"]
    ordering = ["-fecha_acta"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        rol = getattr(user, "rol", None)
        if rol == "cuentadante":
            return qs.filter(Q(responsable_entrega=user) | Q(responsable_recibe=user))
        return qs
