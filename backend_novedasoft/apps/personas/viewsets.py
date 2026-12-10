from rest_framework import viewsets
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from apps.comun.permissions import (
    PuedeAccederPersonas,
    PuedeAccederRolPermiso,
)
from .models import Persona, RolPermiso
from .serializers import PersonaSerializer, RolPermisoSerializer


class PersonaViewSet(viewsets.ModelViewSet):
    queryset = Persona.objects.all()
    serializer_class = PersonaSerializer
    permission_classes = [PuedeAccederPersonas]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["tipo_documento", "numero_documento", "tipo_vinculacion", "cargo", "dependencia", "activo"]
    search_fields = ["numero_documento", "nombres", "apellidos", "correo_institucional", "cargo", "dependencia"]
    ordering_fields = ["apellidos", "nombres", "tipo_documento", "numero_documento", "tipo_vinculacion", "cargo", "dependencia", "activo"]
    ordering = ["apellidos", "nombres"]


class RolPermisoViewSet(viewsets.ModelViewSet):
    queryset = RolPermiso.objects.all()
    serializer_class = RolPermisoSerializer
    permission_classes = [PuedeAccederRolPermiso]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["rol", "codigo_permiso", "habilitado"]
    search_fields = ["rol", "codigo_permiso", "descripcion"]
    ordering_fields = ["rol", "codigo_permiso"]
    ordering = ["rol", "codigo_permiso"]
