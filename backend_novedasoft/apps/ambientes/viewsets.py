from rest_framework import viewsets
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from apps.comun.permissions import IsCoordinacion, IsSoporteTecnico
from .models import Ambiente, MallaHoraria
from .serializers import AmbienteSerializer, MallaHorariaSerializer


class AmbienteViewSet(viewsets.ModelViewSet):
    queryset = Ambiente.objects.all()
    serializer_class = AmbienteSerializer
    permission_classes = [IsCoordinacion, IsSoporteTecnico]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["codigo", "tipo", "bloque", "piso", "estado", "responsable"]
    search_fields = ["codigo", "nombre", "bloque", "piso"]
    ordering_fields = ["codigo", "nombre", "tipo", "bloque", "piso", "aforo_maximo", "estado"]
    ordering = ["bloque", "piso", "codigo"]


class MallaHorariaViewSet(viewsets.ModelViewSet):
    queryset = MallaHoraria.objects.all()
    serializer_class = MallaHorariaSerializer
    permission_classes = [IsCoordinacion]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["ambiente", "instructor", "ficha", "programa", "competencia", "trimestre", "jornada", "dia_semana"]
    search_fields = ["ficha", "programa", "competencia", "trimestre", "jornada"]
    ordering_fields = ["dia_semana", "hora_inicio", "hora_fin", "aprendices_convocados"]
    ordering = ["dia_semana", "hora_inicio"]
