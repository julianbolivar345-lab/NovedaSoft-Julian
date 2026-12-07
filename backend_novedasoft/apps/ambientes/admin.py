from django.contrib import admin
from .models import Ambiente, MallaHoraria


@admin.register(Ambiente)
class AmbienteAdmin(admin.ModelAdmin):
    list_display = ("codigo", "nombre", "tipo", "bloque", "piso", "aforo_maximo", "estado", "responsable")
    list_filter = ("tipo", "estado", "bloque", "piso")
    search_fields = ("codigo", "nombre")
    ordering = ("bloque", "piso", "codigo")


@admin.register(MallaHoraria)
class MallaHorariaAdmin(admin.ModelAdmin):
    list_display = ("ambiente", "instructor", "ficha", "programa", "dia_semana", "hora_inicio", "hora_fin")
    list_filter = ("dia_semana", "programa", "trimestre", "jornada")
    search_fields = ("ambiente__codigo", "instructor__email", "ficha", "programa")
    ordering = ("dia_semana", "hora_inicio")
