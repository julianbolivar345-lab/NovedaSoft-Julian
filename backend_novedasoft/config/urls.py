"""Configuración de URLs de NovedaSoft."""
from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/", include("apps.usuarios.urls")),
    path("api/", include("apps.personas.urls")),
    path("api/", include("apps.ambientes.urls")),
    path("api/", include("apps.inventario.urls")),
    path("api/", include("apps.novedades.urls")),
    path("api/", include("apps.comun.urls")),
]
