from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Persona, RolPermiso
from .serializers import PersonaSerializer, RolPermisoSerializer


class PersonaViewSet(viewsets.ModelViewSet):
    queryset = Persona.objects.all()
    serializer_class = PersonaSerializer
    permission_classes = [IsAuthenticated]


class RolPermisoViewSet(viewsets.ModelViewSet):
    queryset = RolPermiso.objects.all()
    serializer_class = RolPermisoSerializer
    permission_classes = [IsAuthenticated]
