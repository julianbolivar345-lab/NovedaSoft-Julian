"""Rutas de la app usuarios."""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .viewsets import UsuarioViewSet, PerfilViewSet
from .auth_views import LoginView, LogoutView, MeView
from rest_framework_simplejwt.views import TokenRefreshView

router = DefaultRouter()
router.register(r"usuarios", UsuarioViewSet, basename="usuarios")
router.register(r"perfiles", PerfilViewSet, basename="perfiles")

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth_login"),
    path("auth/logout/", LogoutView.as_view(), name="auth_logout"),
    path("auth/me/", MeView.as_view(), name="auth_me"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="auth_token_refresh"),
    path("", include(router.urls)),
]
