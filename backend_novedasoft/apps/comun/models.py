"""Modelos base compartidos por todas las apps de NovedaSoft."""
from django.db import models
from django.conf import settings


class ModeloBase(models.Model):
    """Clase base abstracta con campos de auditoría compartidos."""

    creado_en = models.DateTimeField("creado en", auto_now_add=True)
    actualizado_en = models.DateTimeField("actualizado en", auto_now=True)
    activo = models.BooleanField("activo", default=True)

    class Meta:
        abstract = True

    def __str__(self):
        return f"{self.__class__.__name__} (id={self.pk})"


class Notificacion(ModeloBase):
    """Notificación enviada a un usuario."""

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notificaciones",
        verbose_name="usuario",
    )
    titulo = models.CharField("título", max_length=200)
    mensaje = models.TextField("mensaje")
    leida = models.BooleanField("leída", default=False)
    enviada_correo = models.BooleanField("enviada por correo", default=False)

    class Meta:
        verbose_name = "notificación"
        verbose_name_plural = "notificaciones"
        ordering = ("-creado_en",)

    def __str__(self):
        return f"Notificación para {self.usuario.email}: {self.titulo}"


class Auditoria(ModeloBase):
    """Registro de auditoría de acciones del sistema."""

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="auditorias",
        verbose_name="usuario",
    )
    modulo = models.CharField("módulo", max_length=100)
    accion = models.CharField("acción", max_length=100)
    detalle = models.TextField("detalle", blank=True)

    class Meta:
        verbose_name = "auditoría"
        verbose_name_plural = "auditorías"
        ordering = ("-creado_en",)

    def __str__(self):
        return f"Auditoría {self.modulo} - {self.accion} ({self.creado_en})"
