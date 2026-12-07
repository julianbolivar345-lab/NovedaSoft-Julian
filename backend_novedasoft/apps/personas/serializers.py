from rest_framework import serializers
from .models import Persona, RolPermiso


class PersonaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Persona
        fields = [
            "id", "usuario", "tipo_documento", "numero_documento", "nombres",
            "apellidos", "correo_institucional", "tipo_vinculacion", "cargo",
            "dependencia", "activo",
        ]


class RolPermisoSerializer(serializers.ModelSerializer):
    class Meta:
        model = RolPermiso
        fields = ["id", "rol", "codigo_permiso", "descripcion", "habilitado"]
