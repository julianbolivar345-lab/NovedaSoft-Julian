from django.db import models
from django.conf import settings


class Placa(models.Model):
    """Placa de identificación de un activo."""

    numero_placa = models.CharField("número de placa", max_length=50, unique=True)
    serial_fabricante = models.CharField("serial de fabricante", max_length=100, blank=True)
    marca = models.CharField("marca", max_length=100, blank=True)
    modelo = models.CharField("modelo", max_length=100, blank=True)
    fecha_registro = models.DateField("fecha de registro")

    class Meta:
        verbose_name = "placa"
        verbose_name_plural = "placas"
        ordering = ("numero_placa",)

    def __str__(self):
        return self.numero_placa


class Equipo(models.Model):
    """Equipo de inventario asignado a un ambiente y cuentadante."""

    codigo_activo = models.CharField("código de activo", max_length=50, unique=True)
    placa = models.OneToOneField(
        "inventario.Placa",
        on_delete=models.CASCADE,
        related_name="equipo",
        verbose_name="placa",
    )
    ambiente = models.ForeignKey(
        "ambientes.Ambiente",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="equipos",
        verbose_name="ambiente",
    )
    cuentadante = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="equipos_asignados",
        verbose_name="cuentadante",
    )
    nombre = models.CharField("nombre", max_length=200)
    descripcion = models.TextField("descripción", blank=True)
    categoria = models.CharField("categoría", max_length=100, blank=True)
    puesto_ubicacion = models.CharField("puesto / ubicación", max_length=200, blank=True)
    estado_operativo = models.CharField("estado operativo", max_length=100, blank=True)
    especificaciones = models.JSONField("especificaciones", default=dict, blank=True)
    observaciones = models.TextField("observaciones", blank=True)

    class Meta:
        verbose_name = "equipo"
        verbose_name_plural = "equipos"
        ordering = ("codigo_activo",)

    def __str__(self):
        return f"{self.codigo_activo} - {self.nombre}"


class ActaCorresponsabilidad(models.Model):
    """Acta de entrega de equipos entre responsables."""

    numero_acta = models.CharField("número de acta", max_length=50, unique=True)
    ambiente = models.ForeignKey(
        "ambientes.Ambiente",
        on_delete=models.PROTECT,
        related_name="actas_corresponsabilidad",
        verbose_name="ambiente",
    )
    responsable_entrega = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="actas_entregadas",
        verbose_name="responsable de entrega",
    )
    responsable_recibe = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="actas_recibidas",
        verbose_name="responsable de recepción",
    )
    equipos = models.ManyToManyField("inventario.Equipo", related_name="actas", verbose_name="equipos")
    fecha_acta = models.DateField("fecha de acta")
    observaciones = models.TextField("observaciones", blank=True)
    firmada = models.BooleanField("firmada", default=False)

    class Meta:
        verbose_name = "acta de corresponsabilidad"
        verbose_name_plural = "actas de corresponsabilidad"
        ordering = ("-fecha_acta",)

    def __str__(self):
        return f"Acta {self.numero_acta} ({self.fecha_acta})"
