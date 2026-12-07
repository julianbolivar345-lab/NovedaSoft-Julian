"""Vistas de autenticación para la app usuarios."""
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import LoginSerializer


class LoginView(TokenObtainPairView):
    """Obtener access y refresh token usando email como username."""
    serializer_class = LoginSerializer
    permission_classes = [AllowAny]


class LogoutView(APIView):
    """Invalidar el refresh token (logout)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if not refresh_token:
                return Response(
                    {"detail": "Se requiere el refresh token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(status=status.HTTP_205_RESET_CONTENT)
        except Exception:
            return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    """Perfil del usuario autenticado."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        data = {
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "rol": user.rol,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "telefono": user.telefono,
            "fecha_ultimo_acceso": user.fecha_ultimo_acceso,
            "is_staff": user.is_staff,
            "is_active": user.is_active,
            "es_coordinacion": user.es_coordinacion,
            "es_tecnico": user.es_tecnico,
        }
        return Response(data)
