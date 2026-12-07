from rest_framework import serializers
from .models import (
    ReporteNovedad, EvidenciaNovedad, HistorialNovedad,
    Diagnostico, Autorizacion, Mantenimiento,
)


class ReporteNovedadSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReporteNovedad
        fields = [
            "id", "radicado", "instructor", "ambiente", "equipo", "ficha",
            "categoria", "placa_serial", "elemento_afectado", "nivel_impacto",
            "estado", "descripcion", "resolucion_texto", "fecha_reporte",
            "fecha_resolucion",
        ]
        read_only_fields = ["id", "radicado", "fecha_reporte"]


class EvidenciaNovedadSerializer(serializers.ModelSerializer):
    class Meta:
        model = EvidenciaNovedad
        fields = ["id", "novedad", "archivo", "subido_en"]


class HistorialNovedadSerializer(serializers.ModelSerializer):
    class Meta:
        model = HistorialNovedad
        fields = [
            "id", "novedad", "usuario", "estado_anterior", "estado_nuevo",
            "comentario", "fecha_cambio",
        ]


class DiagnosticoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Diagnostico
        fields = [
            "id", "novedad", "tecnico", "hallazgos", "sla_restante",
            "fecha_diagnostico",
        ]


class AutorizacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Autorizacion
        fields = [
            "id", "novedad", "aprobador", "estado", "comentario",
            "fecha_decision",
        ]


class MantenimientoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mantenimiento
        fields = [
            "id", "novedad", "responsable", "tipo", "accion_realizada",
            "repuestos_utilizados", "fecha_inicio", "fecha_cierre",
        ]
