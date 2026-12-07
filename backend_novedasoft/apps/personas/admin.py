from django.contrib import admin
from .models import Persona, RolPermiso


@admin.register(Persona)
class PersonaAdmin(admin.ModelAdmin):
    list_display = ("nombres", "apellidos", "numero_documento", "tipo_vinculacion", "cargo", "dependencia", "activo")
    list_filter = ("tipo_vinculacion", "activo", "dependencia")
    search_fields = ("nombres", "apellidos", "numero_documento", "correo_institucional")
    ordering = ("apellidos", "nombres")


@admin.register(RolPermiso)
class RolPermisoAdmin(admin.ModelAdmin):
    list_display = ("rol", "codigo_permiso", "descripcion", "habilitado")
    list_filter = ("rol", "habilitado")
    search_fields = ("rol", "codigo_permiso", "descripcion")
    ordering = ("rol", "codigo_permiso")
