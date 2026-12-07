from django.contrib import admin
from .models import Placa, Equipo, ActaCorresponsabilidad


@admin.register(Placa)
class PlacaAdmin(admin.ModelAdmin):
    list_display = ("numero_placa", "serial_fabricante", "marca", "modelo", "fecha_registro")
    list_filter = ("marca",)
    search_fields = ("numero_placa", "serial_fabricante", "marca", "modelo")
    ordering = ("numero_placa",)


@admin.register(Equipo)
class EquipoAdmin(admin.ModelAdmin):
    list_display = ("codigo_activo", "nombre", "categoria", "ambiente", "cuentadante", "estado_operativo")
    list_filter = ("categoria", "estado_operativo", "ambiente")
    search_fields = ("codigo_activo", "nombre", "marca", "modelo")
    ordering = ("codigo_activo",)


@admin.register(ActaCorresponsabilidad)
class ActaCorresponsabilidadAdmin(admin.ModelAdmin):
    list_display = ("numero_acta", "ambiente", "responsable_entrega", "responsable_recibe", "fecha_acta", "firmada")
    list_filter = ("firmada", "fecha_acta", "ambiente")
    search_fields = ("numero_acta", "observaciones")
    ordering = ("-fecha_acta",)
