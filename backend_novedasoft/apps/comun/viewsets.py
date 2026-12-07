from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Notificacion, Auditoria
from .serializers import NotificacionSerializer, AuditoriaSerializer


class NotificacionViewSet(viewsets.ModelViewSet):
    queryset = Notificacion.objects.all()
    serializer_class = NotificacionSerializer
    permission_classes = [IsAuthenticated]


class AuditoriaViewSet(viewsets.ModelViewSet):
    queryset = Auditoria.objects.all()
    serializer_class = AuditoriaSerializer
    permission_classes = [IsAuthenticated]
