from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Placa, Equipo, ActaCorresponsabilidad
from .serializers import PlacaSerializer, EquipoSerializer, ActaCorresponsabilidadSerializer


class PlacaViewSet(viewsets.ModelViewSet):
    queryset = Placa.objects.all()
    serializer_class = PlacaSerializer
    permission_classes = [IsAuthenticated]


class EquipoViewSet(viewsets.ModelViewSet):
    queryset = Equipo.objects.all()
    serializer_class = EquipoSerializer
    permission_classes = [IsAuthenticated]


class ActaCorresponsabilidadViewSet(viewsets.ModelViewSet):
    queryset = ActaCorresponsabilidad.objects.all()
    serializer_class = ActaCorresponsabilidadSerializer
    permission_classes = [IsAuthenticated]
