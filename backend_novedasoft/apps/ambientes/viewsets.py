from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Ambiente, MallaHoraria
from .serializers import AmbienteSerializer, MallaHorariaSerializer


class AmbienteViewSet(viewsets.ModelViewSet):
    queryset = Ambiente.objects.all()
    serializer_class = AmbienteSerializer
    permission_classes = [IsAuthenticated]


class MallaHorariaViewSet(viewsets.ModelViewSet):
    queryset = MallaHoraria.objects.all()
    serializer_class = MallaHorariaSerializer
    permission_classes = [IsAuthenticated]
