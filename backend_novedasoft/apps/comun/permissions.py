from rest_framework.permissions import BasePermission


class RolUsuarioPermission(BasePermission):
    """Permiso base que verifica el rol del usuario autenticado."""

    roles_permitidos = ()

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.rol in self.roles_permitidos


class IsInstructor(RolUsuarioPermission):
    roles_permitidos = ("instructor",)


class IsCuentadante(RolUsuarioPermission):
    roles_permitidos = ("cuentadante",)


class IsFacilitador(RolUsuarioPermission):
    roles_permitidos = ("facilitador",)


class IsCoordinacion(RolUsuarioPermission):
    roles_permitidos = ("coordinadora", "admin_edificio")


class IsAdminEdificio(RolUsuarioPermission):
    roles_permitidos = ("admin_edificio",)


class IsSoporteTecnico(RolUsuarioPermission):
    roles_permitidos = ("soporte_tecnico",)


class CualquierRolPermitido(BasePermission):
    """Permiso que permite acceso si el usuario tiene cualquiera de los roles listados."""
    roles_permitidos = ()

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.rol in self.roles_permitidos


class PuedeReportarNovedad(CualquierRolPermitido):
    roles_permitidos = ("instructor", "coordinadora", "admin_edificio")


class PuedeGestionarEvidencia(CualquierRolPermitido):
    roles_permitidos = ("soporte_tecnico", "coordinadora", "admin_edificio")


class PuedeGestionarDiagnostico(CualquierRolPermitido):
    roles_permitidos = ("soporte_tecnico", "coordinadora", "admin_edificio")


class PuedeGestionarAutorizacion(CualquierRolPermitido):
    roles_permitidos = ("coordinadora", "admin_edificio")


class PuedeVerAutorizacion(CualquierRolPermitido):
    roles_permitidos = ("instructor", "coordinadora", "admin_edificio")


class PuedeGestionarMantenimiento(CualquierRolPermitido):
    roles_permitidos = ("soporte_tecnico", "coordinadora", "admin_edificio")
