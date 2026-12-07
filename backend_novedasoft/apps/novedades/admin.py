from django.contrib import admin
from .models import (
    ReporteNovedad,
    EvidenciaNovedad,
    HistorialNovedad,
    Diagnostico,
    Autorizacion,
    Mantenimiento,
)


@admin.register(ReporteNovedad)
class ReporteNovedadAdmin(admin.ModelAdmin):
    list_display = ("radicado", "instructor", "ambiente", "categoria", "nivel_impacto", "estado", "fecha_reporte")
    list_filter = ("estado", "nivel_impacto", "categoria", "fecha_reporte")
    search_fields = ("radicado", "instructor__email", "ambiente__codigo", "descripcion")
    ordering = ("-fecha_reporte",)


@admin.register(EvidenciaNovedad)
class EvidenciaNovedadAdmin(admin.ModelAdmin):
    list_display = ("novedad", "archivo", "subido_en")
    list_filter = ("subido_en",)
    search_fields = ("novedad__radicado",)
    ordering = ("-subido_en",)


@admin.register(HistorialNovedad)
class HistorialNovedadAdmin(admin.ModelAdmin):
    list_display = ("novedad", "usuario", "estado_anterior", "estado_nuevo", "fecha_cambio")
    list_filter = ("estado_anterior", "estado_nuevo", "fecha_cambio")
    search_fields = ("novedad__radicado", "comentario")
    ordering = ("-fecha_cambio",)


@admin.register(Diagnostico)
class DiagnosticoAdmin(admin.ModelAdmin):
    list_display = ("novedad", "tecnico", "sla_restante", "fecha_diagnostico")
    list_filter = ("fecha_diagnostico",)
    search_fields = ("novedad__radicado", "tecnico__email", "hallazgos")
    ordering = ("-fecha_diagnostico",)


@admin.register(Autorizacion)
class AutorizacionAdmin(admin.ModelAdmin):
    list_display = ("novedad", "aprobador", "estado", "fecha_decision")
    list_filter = ("estado", "fecha_decision")
    search_fields = ("novedad__radicado", "aprobador__email", "comentario")
    ordering = ("-fecha_decision",)


@admin.register(Mantenimiento)
class MantenimientoAdmin(admin.ModelAdmin):
    list_display = ("novedad", "responsable", "tipo", "fecha_inicio", "fecha_cierre")
    list_filter = ("tipo", "fecha_inicio", "fecha_cierre")
    search_fields = ("novedad__radicado", "responsable__email", "accion_realizada")
    ordering = ("-fecha_inicio",)
