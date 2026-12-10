from rest_framework import viewsets
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from apps.comun.permissions import IsCoordinacion
from .models import Usuario, Perfil
from .serializers import UsuarioSerializer, PerfilSerializer


class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all()
    serializer_class = UsuarioSerializer
    permission_classes = [IsCoordinacion]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["email", "rol", "fecha_ultimo_acceso", "telefono"]
    search_fields = ["email", "username", "first_name", "last_name", "telefono"]
    ordering_fields = ["email", "rol", "fecha_ultimo_acceso", "telefono"]
    ordering = ["email"]


class PerfilViewSet(viewsets.ModelViewSet):
    queryset = Perfil.objects.all()
    serializer_class = PerfilSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["usuario", "documento", "sede", "especialidad"]
    search_fields = ["usuario__email", "documento", "sede", "especialidad"]
    ordering_fields = ["documento", "sede", "especialidad"]
    ordering = ["sede", "documento"]
