"""Servicio para crear notificaciones automáticas ante eventos clave del sistema."""
from django.db.models import Q

from apps.comun.models import Notificacion
from apps.usuarios.models import Usuario


_ROL_COORDINACION = ("coordinadora", "admin_edificio")


def _obtener_destinatarios_coordinacion():
    """Devuelve los usuarios activos de coordinación / administración de edificio."""
    return Usuario.objects.filter(
        rol__in=_ROL_COORDINACION,
        is_active=True,
    )


def crear_notificacion(usuario, titulo, mensaje):
    """Crea una Notificacion si el destinatario existe y no está duplicada."""
    if usuario is None:
        return None
    return Notificacion.objects.get_or_create(
        usuario=usuario,
        titulo=titulo,
        mensaje=mensaje,
        leida=False,
        enviada_correo=False,
        activo=True,
    )[0]


def notificar_a_coordinacion(titulo, mensaje, excluir_usuario=None):
    """Notifica a todos los usuarios de coordinación activa."""
    destinatarios = _obtener_destinatarios_coordinacion()
    if excluir_usuario is not None:
        destinatarios = destinatarios.exclude(pk=excluir_usuario.pk)
    for usuario in destinatarios:
        crear_notificacion(usuario, titulo, mensaje)


def notificar_creacion_novedad(novedad, usuario_creador):
    """Notifica a coordinación al crearse una novedad."""
    titulo = f"Nueva novedad reportada: {novedad.radicado}"
    mensaje = (
        f"El usuario {usuario_creador.email if usuario_creador else 'desconocido'} "
        f"reportó una novedad en el ambiente {novedad.ambiente.codigo if novedad.ambiente else 'N/A'} "
        f"con nivel de impacto {novedad.get_nivel_impacto_display()}."
    )
    notificar_a_coordinacion(titulo, mensaje, excluir_usuario=usuario_creador)


def notificar_autorizacion_pendiente(autorizacion, novedad, usuario_solicitante):
    """Notifica a coordinación cuando se requiere autorización (impacto ALTO/CRITICO)."""
    titulo = f"Autorización pendiente: {novedad.radicado}"
    mensaje = (
        f"La novedad {novedad.radicado} tiene nivel de impacto "
        f"{novedad.get_nivel_impacto_display()} y requiere autorización para continuar."
    )
    notificar_a_coordinacion(titulo, mensaje, excluir_usuario=usuario_solicitante)


def notificar_cambio_estado_novedad(novedad, estado_anterior, estado_nuevo, usuario_que_cambia):
    """Notifica al instructor y/o técnico cuando cambia el estado de una novedad."""
    destinatarios = set()

    # El instructor que reportó la novedad siempre se notifica.
    if novedad.instructor_id:
        destinatarios.add(novedad.instructor_id)

    # Si hay un técnico asignado (diagnostico o mantenimiento), se le notifica.
    diagnostico = getattr(novedad, "diagnostico", None)
    if diagnostico and diagnostico.tecnico_id:
        destinatarios.add(diagnostico.tecnico_id)

    for usuario_id in destinatarios:
        try:
            usuario = Usuario.objects.get(pk=usuario_id)
        except Usuario.DoesNotExist:
            continue
        if usuario == usuario_que_cambia:
            continue
        titulo = f"Cambio de estado: {novedad.radicado}"
        mensaje = (
            f"La novedad {novedad.radicado} cambió de estado "
            f"{estado_anterior} → {estado_nuevo}. "
            f"Usuario que realizó el cambio: {usuario_que_cambia.email if usuario_que_cambia else 'sistema'}."
        )
        crear_notificacion(usuario, titulo, mensaje)


def notificar_decision_autorizacion(autorizacion, estado_anterior, estado_nuevo, usuario_que_decide):
    """Notifica al instructor cuando su autorización es aprobada o rechazada."""
    novedad = autorizacion.novedad
    if not novedad or not novedad.instructor_id:
        return
    try:
        instructor = Usuario.objects.get(pk=novedad.instructor_id)
    except Usuario.DoesNotExist:
        return
    if instructor == usuario_que_decide:
        return
    verbo = "aprobada" if estado_nuevo == "aprobada" else "rechazada"
    titulo = f"Autorización {verbo}: {novedad.radicado}"
    mensaje = (
        f"La autorización para la novedad {novedad.radicado} fue {verbo} "
        f"por {usuario_que_decide.email if usuario_que_decide else 'el sistema'}."
    )
    crear_notificacion(instructor, titulo, mensaje)
