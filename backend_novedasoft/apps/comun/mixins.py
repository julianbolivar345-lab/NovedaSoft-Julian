"""Mixin reutilizable para ViewSets que registra operaciones en Auditoria."""
import threading
from django.db.models import Model

from apps.comun.models import Auditoria


# Almacena el usuario de la petición actual por hilo (thread-local).
_thread_locals = threading.local()


def get_usuario_actual():
    return getattr(_thread_locals, "usuario", None)


def set_usuario_actual(usuario):
    _thread_locals.usuario = usuario


def limpiar_usuario_actual():
    _thread_locals.usuario = None


class AuditoriaMixin:
    """
    Mixin para ViewSets que registra automáticamente en Auditoria las
    operaciones de creación, actualización y eliminación.

    Excluye los modelos Auditoria y Notificacion para evitar recursión infinita.
    """

    auditoria_modulo = None  # Sobrescribir en cada ViewSet con el nombre del módulo
    auditoria_modelo = None  # Clase del modelo a auditar

    def _es_modelo_auditable(self, modelo):
        return modelo not in (Auditoria, __import__(
            "apps.comun.models", fromlist=["Notificacion"]
        ).Notificacion)

    def _registrar_auditoria(self, instancia, accion, detalle=""):
        modelo = instancia.__class__
        if not self._es_modelo_auditable(modelo):
            return
        modulo = self.auditoria_modulo or modelo._meta.app_label
        Auditoria.objects.create(
            usuario=get_usuario_actual(),
            modulo=modulo,
            accion=accion,
            detalle=detalle[:1000],
        )

    def perform_create(self, serializer):
        set_usuario_actual(self.request.user)
        try:
            instancia = serializer.save()
            self._registrar_auditoria(
                instancia,
                "crear",
                f"Creó {instancia.__class__._meta.verbose_name} id={instancia.pk}",
            )
        finally:
            limpiar_usuario_actual()
        return instancia

    def perform_update(self, serializer):
        set_usuario_actual(self.request.user)
        instancia_antes = serializer.instance
        detalle_antes = ""
        if instancia_antes is not None:
            detalle_antes = (
                f"{instancia_antes.__class__._meta.verbose_name} id={instancia_antes.pk} "
                f"antes de actualizar"
            )
        try:
            instancia = serializer.save()
            self._registrar_auditoria(
                instancia,
                "actualizar",
                f"Actualizó {instancia.__class__._meta.verbose_name} id={instancia.pk}. "
                f"{detalle_antes}",
            )
        finally:
            limpiar_usuario_actual()
        return instancia

    def perform_destroy(self, instance):
        set_usuario_actual(self.request.user)
        modelo = instance.__class__
        pk = instance.pk
        nombre = modelo._meta.verbose_name
        try:
            instance.delete()
            self._registrar_auditoria(
                instance,
                "eliminar",
                f"Eliminó {nombre} id={pk}",
            )
        finally:
            limpiar_usuario_actual()
