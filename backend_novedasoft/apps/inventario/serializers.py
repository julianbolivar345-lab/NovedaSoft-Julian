from rest_framework import serializers
from .models import Placa, Equipo, ActaCorresponsabilidad


class PlacaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Placa
        fields = [
            "id", "numero_placa", "serial_fabricante", "marca",
            "modelo", "fecha_registro",
        ]


class EquipoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Equipo
        fields = [
            "id", "codigo_activo", "placa", "ambiente", "cuentadante",
            "nombre", "descripcion", "categoria", "puesto_ubicacion",
            "estado_operativo", "especificaciones", "observaciones",
        ]


class ActaCorresponsabilidadSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActaCorresponsabilidad
        fields = [
            "id", "numero_acta", "ambiente", "responsable_entrega",
            "responsable_recibe", "equipos", "fecha_acta", "observaciones",
            "firmada",
        ]
