from django.db import models
from django.conf import settings


class Ambiente(models.Model):
    """Ambiente físico (aula, auditorio, laboratorio)."""

    class TipoAmbiente(models.TextChoices):
        AULA = "aula", "Aula"
        AUDITORIO = "auditorio", "Auditorio"
        LABORATORIO = "laboratorio", "Laboratorio"

    class EstadoAmbiente(models.TextChoices):
        DISPONIBLE = "disponible", "Disponible"
        OCUPADO = "ocupado", "Ocupado"
        MANTENIMIENTO = "mantenimiento", "Mantenimiento"

    codigo = models.CharField("código", max_length=30, unique=True)
    nombre = models.CharField("nombre", max_length=100)
    tipo = models.CharField("tipo", max_length=20, choices=TipoAmbiente.choices, default=TipoAmbiente.AULA)
    bloque = models.CharField("bloque", max_length=20, blank=True)
    piso = models.CharField("piso", max_length=10, blank=True)
    aforo_maximo = models.PositiveIntegerField("aforo máximo", default=0)
    estado = models.CharField(
        "estado",
        max_length=20,
        choices=EstadoAmbiente.choices,
        default=EstadoAmbiente.DISPONIBLE,
    )
    responsable = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ambientes_responsable",
        verbose_name="responsable",
    )

    class Meta:
        verbose_name = "ambiente"
        verbose_name_plural = "ambientes"
        ordering = ("bloque", "piso", "codigo")

    def __str__(self):
        return f"{self.codigo} - {self.nombre}"


class MallaHoraria(models.Model):
    """Malla horaria de uso de un ambiente."""

    ambiente = models.ForeignKey(
        "ambientes.Ambiente",
        on_delete=models.CASCADE,
        related_name="mallas_horarias",
        verbose_name="ambiente",
    )
    instructor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="mallas_horarias",
        verbose_name="instructor",
    )
    ficha = models.CharField("ficha", max_length=50, blank=True)
    programa = models.CharField("programa", max_length=100, blank=True)
    competencia = models.CharField("competencia", max_length=100, blank=True)
    trimestre = models.CharField("trimestre", max_length=20, blank=True)
    jornada = models.CharField("jornada", max_length=50, blank=True)
    dia_semana = models.PositiveIntegerField("día de la semana")
    hora_inicio = models.TimeField("hora inicio")
    hora_fin = models.TimeField("hora fin")
    aprendices_convocados = models.PositiveIntegerField("aprendices convocados", default=0)

    class Meta:
        verbose_name = "malla horaria"
        verbose_name_plural = "mallas horarias"
        ordering = ("dia_semana", "hora_inicio")

    def __str__(self):
        return f"{self.ambiente.codigo} - {self.dia_semana} {self.hora_inicio}-{self.hora_fin}"
