from django.contrib import admin
from .models import Notificacion, Auditoria


@admin.register(Notificacion)
class NotificacionAdmin(admin.ModelAdmin):
    list_display = ("usuario", "titulo", "leida", "enviada_correo", "creado_en")
    list_filter = ("leida", "enviada_correo", "creado_en")
    search_fields = ("titulo", "mensaje", "usuario__email")
    ordering = ("-creado_en",)


@admin.register(Auditoria)
class AuditoriaAdmin(admin.ModelAdmin):
    list_display = ("usuario", "modulo", "accion", "creado_en")
    list_filter = ("modulo", "accion", "creado_en")
    search_fields = ("modulo", "accion", "detalle", "usuario__email")
    ordering = ("-creado_en",)
