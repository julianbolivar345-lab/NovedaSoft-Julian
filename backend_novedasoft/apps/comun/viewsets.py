from rest_framework import viewsets
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from apps.comun.permissions import IsCoordinacion
from .models import Notificacion, Auditoria
from .serializers import NotificacionSerializer, AuditoriaSerializer


class NotificacionViewSet(viewsets.ModelViewSet):
    queryset = Notificacion.objects.all()
    serializer_class = NotificacionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["usuario", "leida", "enviada_correo", "creado_en"]
    search_fields = ["usuario__email", "titulo", "mensaje"]
    ordering_fields = ["creado_en", "leida"]
    ordering = ["-creado_en"]


class AuditoriaViewSet(viewsets.ModelViewSet):
    queryset = Auditoria.objects.all()
    serializer_class = AuditoriaSerializer
    permission_classes = [IsCoordinacion]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["usuario", "modulo", "accion", "creado_en"]
    search_fields = ["usuario__email", "modulo", "accion", "detalle"]
    ordering_fields = ["creado_en", "modulo", "accion"]
    ordering = ["-creado_en"]
