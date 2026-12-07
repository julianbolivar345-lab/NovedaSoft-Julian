from django.db import models
from django.conf import settings


class ReporteNovedad(models.Model):
    """Reporte de novedad generado por un instructor."""

    class NivelImpacto(models.TextChoices):
        BAJO = "bajo", "Bajo"
        MEDIO = "medio", "Medio"
        ALTO = "alto", "Alto"
        CRITICO = "critico", "Crítico"

    class EstadoReporte(models.TextChoices):
        REPORTADO = "reportado", "Reportado"
        EN_PROCESO = "en_proceso", "En proceso"
        RESUELTO = "resuelto", "Resuelto"
        CERRADO = "cerrado", "Cerrado"

    radicado = models.CharField("radicado", max_length=50, unique=True)
    instructor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="novedades_reportadas",
        verbose_name="instructor",
    )
    ambiente = models.ForeignKey(
        "ambientes.Ambiente",
        on_delete=models.CASCADE,
        related_name="novedades",
        verbose_name="ambiente",
    )
    equipo = models.ForeignKey(
        "inventario.Equipo",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="novedades",
        verbose_name="equipo",
    )
    ficha = models.CharField("ficha", max_length=50, blank=True)
    categoria = models.CharField("categoría", max_length=100, blank=True)
    placa_serial = models.CharField("placa / serial", max_length=100, blank=True)
    elemento_afectado = models.CharField("elemento afectado", max_length=200, blank=True)
    nivel_impacto = models.CharField(
        "nivel de impacto",
        max_length=20,
        choices=NivelImpacto.choices,
        default=NivelImpacto.MEDIO,
    )
    estado = models.CharField(
        "estado",
        max_length=20,
        choices=EstadoReporte.choices,
        default=EstadoReporte.REPORTADO,
    )
    descripcion = models.TextField("descripción")
    resolucion_texto = models.TextField("texto de resolución", blank=True)
    fecha_reporte = models.DateTimeField("fecha de reporte", auto_now_add=True)
    fecha_resolucion = models.DateTimeField("fecha de resolución", null=True, blank=True)

    class Meta:
        verbose_name = "reporte de novedad"
        verbose_name_plural = "reportes de novedad"
        ordering = ("-fecha_reporte",)

    def __str__(self):
        return f"Radicado {self.radicado} - {self.estado}"


class EvidenciaNovedad(models.Model):
    """Archivo o imagen de evidencia de una novedad."""

    novedad = models.ForeignKey(
        "novedades.ReporteNovedad",
        on_delete=models.CASCADE,
        related_name="evidencias",
        verbose_name="novedad",
    )
    archivo = models.ImageField("archivo / imagen", upload_to="novedades/evidencias/")
    subido_en = models.DateTimeField("subido en", auto_now_add=True)

    class Meta:
        verbose_name = "evidencia de novedad"
        verbose_name_plural = "evidencias de novedad"
        ordering = ("-subido_en",)

    def __str__(self):
        return f"Evidencia de {self.novedad.radicado}"


class HistorialNovedad(models.Model):
    """Trazabilidad de cambios de estado de una novedad."""

    novedad = models.ForeignKey(
        "novedades.ReporteNovedad",
        on_delete=models.CASCADE,
        related_name="historial",
        verbose_name="novedad",
    )
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="historial_novedades",
        verbose_name="usuario",
    )
    estado_anterior = models.CharField("estado anterior", max_length=20, blank=True)
    estado_nuevo = models.CharField("estado nuevo", max_length=20)
    comentario = models.TextField("comentario", blank=True)
    fecha_cambio = models.DateTimeField("fecha de cambio", auto_now_add=True)

    class Meta:
        verbose_name = "historial de novedad"
        verbose_name_plural = "historiales de novedad"
        ordering = ("-fecha_cambio",)

    def __str__(self):
        return f"{self.novedad.radicado}: {self.estado_anterior} -> {self.estado_nuevo}"


class Diagnostico(models.Model):
    """Diagnóstico técnico de una novedad."""

    novedad = models.OneToOneField(
        "novedades.ReporteNovedad",
        on_delete=models.CASCADE,
        related_name="diagnostico",
        verbose_name="novedad",
    )
    tecnico = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="diagnosticos",
        verbose_name="técnico",
    )
    hallazgos = models.TextField("hallazgos")
    sla_restante = models.CharField("SLA restante", max_length=50, blank=True)
    fecha_diagnostico = models.DateTimeField("fecha de diagnóstico", auto_now_add=True)

    class Meta:
        verbose_name = "diagnóstico"
        verbose_name_plural = "diagnósticos"

    def __str__(self):
        return f"Diagnóstico de {self.novedad.radicado}"


class Autorizacion(models.Model):
    """Autorización de una novedad por un aprobador."""

    class EstadoAutorizacion(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        APROBADA = "aprobada", "Aprobada"
        RECHAZADA = "rechazada", "Rechazada"

    novedad = models.ForeignKey(
        "novedades.ReporteNovedad",
        on_delete=models.CASCADE,
        related_name="autorizaciones",
        verbose_name="novedad",
    )
    aprobador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="autorizaciones_aprobadas",
        verbose_name="aprobador",
    )
    estado = models.CharField(
        "estado",
        max_length=20,
        choices=EstadoAutorizacion.choices,
        default=EstadoAutorizacion.PENDIENTE,
    )
    comentario = models.TextField("comentario", blank=True)
    fecha_decision = models.DateTimeField("fecha de decisión", null=True, blank=True)

    class Meta:
        verbose_name = "autorización"
        verbose_name_plural = "autorizaciones"
        ordering = ("-fecha_decision",)

    def __str__(self):
        return f"Autorización {self.novedad.radicado} - {self.estado}"


class Mantenimiento(models.Model):
    """Mantenimiento ejecutado sobre una novedad."""

    novedad = models.ForeignKey(
        "novedades.ReporteNovedad",
        on_delete=models.CASCADE,
        related_name="mantenimientos",
        verbose_name="novedad",
    )
    responsable = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="mantenimientos_ejecutados",
        verbose_name="responsable",
    )
    tipo = models.CharField("tipo", max_length=100, blank=True)
    accion_realizada = models.TextField("acción realizada")
    repuestos_utilizados = models.TextField("repuestos utilizados", blank=True)
    fecha_inicio = models.DateTimeField("fecha de inicio")
    fecha_cierre = models.DateTimeField("fecha de cierre", null=True, blank=True)

    class Meta:
        verbose_name = "mantenimiento"
        verbose_name_plural = "mantenimientos"
        ordering = ("-fecha_inicio",)

    def __str__(self):
        return f"Mantenimiento de {self.novedad.radicado} ({self.fecha_inicio})"
