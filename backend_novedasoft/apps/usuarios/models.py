from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models


class Rol(models.TextChoices):
    INSTRUCTOR = "instructor", "Instructor"
    CUENTADANTE = "cuentadante", "Cuentadante"
    FACILITADOR = "facilitador", "Facilitador"
    COORDINADORA = "coordinadora", "Coordinadora"
    ADMIN_EDIFICIO = "admin_edificio", "Admin. Edificio"
    SOPORTE_TECNICO = "soporte_tecnico", "Soporte Técnico"


class Usuario(AbstractUser):
    """Usuario personalizado con email institucional como identificador y roles de NovedaSoft."""

    email_validator = RegexValidator(
        regex=r"^[^@\s]+@sena\.edu\.co$",
        message="El correo debe ser institucional del dominio @sena.edu.co",
    )

    email = models.EmailField(
        "correo electrónico",
        unique=True,
        validators=[email_validator],
        help_text="Correo institucional @sena.edu.co",
    )
    rol = models.CharField("rol", max_length=20, choices=Rol.choices, default=Rol.INSTRUCTOR)
    fecha_ultimo_acceso = models.DateTimeField("último acceso", null=True, blank=True)
    telefono = models.CharField("teléfono", max_length=20, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username", "rol"]

    class Meta:
        verbose_name = "usuario"
        verbose_name_plural = "usuarios"
        ordering = ("email",)

    def __str__(self):
        return f"{self.email} ({self.get_rol_display()})"

    @property
    def es_coordinacion(self):
        return self.rol in (Rol.COORDINADORA, Rol.ADMIN_EDIFICIO)

    @property
    def es_tecnico(self):
        return self.rol == Rol.SOPORTE_TECNICO

    @property
    def email_dominio_valido(self):
        return self.email.endswith("@sena.edu.co")


class Perfil(models.Model):
    """Perfil extendido del usuario con datos personales y de sede."""

    usuario = models.OneToOneField(
        "usuarios.Usuario",
        on_delete=models.CASCADE,
        related_name="perfil",
        verbose_name="usuario",
    )
    documento = models.CharField("documento", max_length=20, blank=True)
    telefono = models.CharField("teléfono", max_length=20, blank=True)
    sede = models.CharField("sede", max_length=100, default="SENA CIDE Soacha")
    especialidad = models.CharField("especialidad", max_length=100, blank=True)
    foto = models.ImageField("foto", upload_to="perfiles/fotos/", null=True, blank=True)

    class Meta:
        verbose_name = "perfil"
        verbose_name_plural = "perfiles"

    def __str__(self):
        return f"Perfil de {self.usuario.email}"
