"""Señales de auditoría automática sobre los modelos clave del sistema."""
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from apps.comun.mixins import get_usuario_actual, set_usuario_actual, limpiar_usuario_actual
from apps.comun.models import Auditoria, Notificacion

# Modelos de negocio que se auditan automáticamente.
# Se excluyen explícitamente Auditoria y Notificacion para evitar recursión infinita.
MODELOS_AUDITADOS = [
    "apps.usuarios.models.Usuario",
    "apps.usuarios.models.Perfil",
    "apps.personas.models.Persona",
    "apps.personas.models.RolPermiso",
    "apps.ambientes.models.Ambiente",
    "apps.ambientes.models.MallaHoraria",
    "apps.inventario.models.Placa",
    "apps.inventario.models.Equipo",
    "apps.inventario.models.ActaCorresponsabilidad",
    "apps.novedades.models.ReporteNovedad",
    "apps.novedades.models.EvidenciaNovedad",
    "apps.novedades.models.HistorialNovedad",
    "apps.novedades.models.Diagnostico",
    "apps.novedades.models.Autorizacion",
    "apps.novedades.models.Mantenimiento",
]


def _obtener_modelo(ruta_app_modelo):
    # Ruta como "apps.usuarios.models.Usuario" -> app_label="usuarios", model="Usuario"
    partes = ruta_app_modelo.split(".")
    nombre_modelo = partes[-1]
    app_label = partes[-3]  # apps.<app_label>.models.<Modelo>
    from django.apps import apps as django_apps

    return django_apps.get_model(app_label, nombre_modelo)


def _registrar(sender, instancia, accion, detalle=""):
    """Registra la operación en Auditoria si el modelo es auditable."""
    if sender in (Auditoria, Notificacion):
        return
    modelo = instancia.__class__
    if modelo in (Auditoria, Notificacion):
        return
    modulo = sender._meta.app_label
    nombre = modelo._meta.verbose_name
    Auditoria.objects.create(
        usuario=get_usuario_actual(),
        modulo=modulo,
        accion=accion,
        detalle=f"{accion.upper()} {nombre} id={instancia.pk}. {detalle}".strip(),
    )


def _conectar_senales():
    for ruta in MODELOS_AUDITADOS:
        modelo = _obtener_modelo(ruta)

        @receiver(post_save, sender=modelo, dispatch_uid=f"auditoria_save_{ruta}")
        def handler_save(sender, instance, created, **kwargs):
            accion = "crear" if created else "actualizar"
            _registrar(sender, instance, accion)

        @receiver(post_delete, sender=modelo, dispatch_uid=f"auditoria_delete_{ruta}")
        def handler_delete(sender, instance, **kwargs):
            _registrar(sender, instance, "eliminar")


# Evitar doble conexión en recargas (runserver con autoreload).
_conectado = False


def conectar_senales_auditoria():
    global _conectado
    if not _conectado:
        _conectar_senales()
        _conectado = True
