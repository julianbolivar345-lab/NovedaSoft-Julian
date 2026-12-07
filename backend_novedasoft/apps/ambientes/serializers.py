from rest_framework import serializers
from .models import Ambiente, MallaHoraria


class AmbienteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ambiente
        fields = [
            "id", "codigo", "nombre", "tipo", "bloque", "piso",
            "aforo_maximo", "estado", "responsable",
        ]


class MallaHorariaSerializer(serializers.ModelSerializer):
    class Meta:
        model = MallaHoraria
        fields = [
            "id", "ambiente", "instructor", "ficha", "programa",
            "competencia", "trimestre", "jornada", "dia_semana",
            "hora_inicio", "hora_fin", "aprendices_convocados",
        ]
