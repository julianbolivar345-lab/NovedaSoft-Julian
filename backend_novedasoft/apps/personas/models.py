from django.db import models
from django.conf import settings


class Persona(models.Model):
    """Persona vinculada opcionalmente a un Usuario del sistema."""

    class TipoVinculacion(models.TextChoices):
        PLANTA = "PLANTA", "Planta"
        CONTRATISTA = "CONTRATISTA", "Contratista"
        APRENDIZ = "APRENDIZ", "Aprendiz"

    usuario = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="persona",
        verbose_name="usuario",
    )
    tipo_documento = models.CharField("tipo de documento", max_length=20)
    numero_documento = models.CharField("número de documento", max_length=30, unique=True)
    nombres = models.CharField("nombres", max_length=100)
    apellidos = models.CharField("apellidos", max_length=100)
    correo_institucional = models.EmailField("correo institucional", blank=True)
    tipo_vinculacion = models.CharField(
        "tipo de vinculación",
        max_length=20,
        choices=TipoVinculacion.choices,
        default=TipoVinculacion.APRENDIZ,
    )
    cargo = models.CharField("cargo", max_length=100, blank=True)
    dependencia = models.CharField("dependencia", max_length=100, blank=True)
    activo = models.BooleanField("activo", default=True)

    class Meta:
        verbose_name = "persona"
        verbose_name_plural = "personas"
        ordering = ("apellidos", "nombres")

    def __str__(self):
        return f"{self.nombres} {self.apellidos} ({self.numero_documento})"


class RolPermiso(models.Model):
    """Permisos asociados a un rol del sistema."""

    rol = models.CharField("rol", max_length=50)
    codigo_permiso = models.CharField("código de permiso", max_length=100)
    descripcion = models.TextField("descripción", blank=True)
    habilitado = models.BooleanField("habilitado", default=True)

    class Meta:
        verbose_name = "rol permiso"
        verbose_name_plural = "rol permisos"
        ordering = ("rol", "codigo_permiso")
        unique_together = ("rol", "codigo_permiso")

    def __str__(self):
        return f"{self.rol} - {self.codigo_permiso}"
