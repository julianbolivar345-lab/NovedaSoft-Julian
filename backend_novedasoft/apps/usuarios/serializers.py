from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import Usuario, Perfil


class UsuarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Usuario
        fields = [
            "id", "email", "username", "rol", "fecha_ultimo_acceso",
            "telefono", "first_name", "last_name", "is_staff", "is_active",
        ]
        read_only_fields = ["id", "fecha_ultimo_acceso"]


class PerfilSerializer(serializers.ModelSerializer):
    email = serializers.ReadOnlyField(source="usuario.email")
    rol = serializers.ReadOnlyField(source="usuario.rol")

    class Meta:
        model = Perfil
        fields = [
            "id", "usuario", "email", "rol", "documento", "telefono",
            "sede", "especialidad", "foto",
        ]


class LoginSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UsuarioSerializer(self.user).data
        return data
