from rest_framework import serializers
from .models import Notificacion, Auditoria


class NotificacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notificacion
        fields = [
            "id", "usuario", "titulo", "mensaje", "leida",
            "enviada_correo", "creado_en", "actualizado_en", "activo",
        ]


class AuditoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Auditoria
        fields = [
            "id", "usuario", "modulo", "accion", "detalle",
            "creado_en", "actualizado_en", "activo",
        ]
