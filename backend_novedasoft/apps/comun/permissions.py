from rest_framework.permissions import BasePermission


def _rol(usuario):
    return getattr(usuario, "rol", None) or ""


# ---------------------------------------------------------------------------
# Permiso por acción: lectura para roles_permitidos, escritura para roles_escritura
# Cada viewset define los atributos class-level `roles_permitidos` y `roles_escritura`.
# Si no se define roles_escritura, se usa roles_permitidos para todo.
# ---------------------------------------------------------------------------
class RolAccesoPorAccion(BasePermission):
    def _roles(self, view, accion):
        if accion in ("create", "update", "partial_update", "destroy"):
            return (
                getattr(view, "roles_escritura", None)
                or getattr(self, "roles_escritura", None)
                or getattr(view, "roles_permitidos", ())
                or getattr(self, "roles_permitidos", ())
            )
        return (
            getattr(view, "roles_permitidos", ())
            or getattr(self, "roles_permitidos", ())
        )

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        return _rol(user) in self._roles(view, getattr(view, "action", ""))

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


# ---------------------------------------------------------------------------
# Clases de rol único (compatibilidad)
# ---------------------------------------------------------------------------
class IsInstructor(RolAccesoPorAccion):
    roles_permitidos = ("instructor",)


class IsCuentadante(RolAccesoPorAccion):
    roles_permitidos = ("cuentadante",)


class IsFacilitador(RolAccesoPorAccion):
    roles_permitidos = ("facilitador",)


class IsCoordinacion(RolAccesoPorAccion):
    roles_permitidos = ("coordinadora", "admin_edificio")


class IsAdminEdificio(RolAccesoPorAccion):
    roles_permitidos = ("admin_edificio",)


class IsSoporteTecnico(RolAccesoPorAccion):
    roles_permitidos = ("soporte_tecnico",)


# ---------------------------------------------------------------------------
# Permisos funcionales compuestos (OR entre roles) - una clase por módulo
# ---------------------------------------------------------------------------

class PuedeAccederAmbientes(RolAccesoPorAccion):
    roles_permitidos = (
        "instructor",
        "coordinadora",
        "soporte_tecnico",
        "admin_edificio",
        "cuentadante",
        "facilitador",
    )
    roles_escritura = ("coordinadora", "admin_edificio", "soporte_tecnico", "facilitador")


class PuedeAccederMallasHorarias(RolAccesoPorAccion):
    roles_permitidos = ("facilitador", "coordinadora", "admin_edificio", "instructor", "soporte_tecnico")
    roles_escritura = ("facilitador", "coordinadora", "admin_edificio")


class PuedeAccederInventario(RolAccesoPorAccion):
    roles_permitidos = (
        "cuentadante",
        "coordinadora",
        "admin_edificio",
        "soporte_tecnico",
        "instructor",
        "facilitador",
    )
    roles_escritura = ("coordinadora", "admin_edificio", "soporte_tecnico", "cuentadante")


class PuedeAccederActas(RolAccesoPorAccion):
    roles_permitidos = ("cuentadante", "coordinadora", "admin_edificio", "soporte_tecnico")
    roles_escritura = ("cuentadante", "coordinadora", "admin_edificio")


class PuedeAccederAuditoria(RolAccesoPorAccion):
    roles_permitidos = (
        "coordinadora",
        "admin_edificio",
        "cuentadante",
        "soporte_tecnico",
        "facilitador",
    )


class PuedeAccederPersonas(RolAccesoPorAccion):
    roles_permitidos = (
        "instructor",
        "coordinadora",
        "soporte_tecnico",
        "admin_edificio",
        "cuentadante",
        "facilitador",
    )
    roles_escritura = ("admin_edificio", "coordinadora")


class PuedeAccederNotificaciones(RolAccesoPorAccion):
    roles_permitidos = (
        "instructor",
        "coordinadora",
        "soporte_tecnico",
        "admin_edificio",
        "cuentadante",
        "facilitador",
    )
    roles_escritura = ("admin_edificio", "coordinadora")


class PuedeAccederUsuarios(RolAccesoPorAccion):
    roles_permitidos = ("coordinadora", "admin_edificio", "soporte_tecnico")
    roles_escritura = ("coordinadora", "admin_edificio")


class PuedeAccederReportesNovedad(RolAccesoPorAccion):
    roles_permitidos = (
        "instructor",
        "coordinadora",
        "soporte_tecnico",
        "admin_edificio",
        "cuentadante",
        "facilitador",
    )
    roles_escritura = (
        "instructor",
        "coordinadora",
        "soporte_tecnico",
        "admin_edificio",
        "cuentadante",
    )


class PuedeAccederEvidencias(RolAccesoPorAccion):
    roles_permitidos = (
        "instructor",
        "coordinadora",
        "soporte_tecnico",
        "admin_edificio",
        "cuentadante",
        "facilitador",
    )
    roles_escritura = ("soporte_tecnico", "coordinadora", "admin_edificio", "instructor", "cuentadante")


class PuedeAccederAutorizaciones(RolAccesoPorAccion):
    roles_permitidos = ("instructor", "coordinadora", "admin_edificio", "cuentadante", "soporte_tecnico", "facilitador")
    roles_escritura = ("coordinadora", "admin_edificio")


class PuedeAccederDiagnosticos(RolAccesoPorAccion):
    roles_permitidos = (
        "soporte_tecnico",
        "coordinadora",
        "admin_edificio",
        "instructor",
        "cuentadante",
        "facilitador",
    )
    roles_escritura = ("soporte_tecnico", "coordinadora", "admin_edificio")


class PuedeAccederMantenimientos(RolAccesoPorAccion):
    roles_permitidos = (
        "soporte_tecnico",
        "coordinadora",
        "admin_edificio",
        "instructor",
        "cuentadante",
        "facilitador",
    )
    roles_escritura = ("soporte_tecnico", "coordinadora", "admin_edificio")


class PuedeAccederHistorialNovedad(RolAccesoPorAccion):
    roles_permitidos = (
        "coordinadora",
        "admin_edificio",
        "soporte_tecnico",
        "instructor",
        "cuentadante",
        "facilitador",
    )


class PuedeAccederRolPermiso(RolAccesoPorAccion):
    roles_permitidos = ("coordinadora", "admin_edificio", "soporte_tecnico")
    roles_escritura = ("coordinadora", "admin_edificio")


# ---------------------------------------------------------------------------
# Permisos de propiedad: el usuario solo toca sus propios objetos
# ---------------------------------------------------------------------------

class EsPropietarioOCoordinacion(BasePermission):
    """Permite si el objeto pertenece al usuario autenticado o el usuario es coordinación/admin_edificio."""

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        return _rol(user) in (
            "instructor",
            "coordinadora",
            "admin_edificio",
            "soporte_tecnico",
            "cuentadante",
            "facilitador",
        )

    def has_object_permission(self, request, view, obj):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        rol = _rol(user)
        if rol in ("coordinadora", "admin_edificio"):
            return True
        campo_usuario = (
            getattr(obj, "instructor", None)
            or getattr(obj, "cuentadante", None)
            or getattr(obj, "responsable_entrega", None)
            or getattr(obj, "responsable_recibe", None)
            or getattr(obj, "usuario", None)
        )
        return getattr(campo_usuario, "pk", None) == user.pk


class EsPropietarioUsuario(BasePermission):
    """Permite escribir solo al dueño del objeto Usuario o coordinación."""

    def has_permission(self, request, view):
        return True

    def has_object_permission(self, request, view, obj):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        if _rol(user) in ("coordinadora", "admin_edificio"):
            return True
        return obj.pk == user.pk


# Alias legible
EsPropietario = EsPropietarioOCoordinacion
