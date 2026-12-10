from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.usuarios.models import Perfil

Usuario = get_user_model()

USUARIOS_PRUEBA = [
    {
        "email": "instructor@sena.edu.co",
        "username": "instructor",
        "rol": "instructor",
        "nombre": "Ing. Carlos Mendoza R.",
        "especialidad": "ADSO / Redes",
    },
    {
        "email": "coordinadora@sena.edu.co",
        "username": "coordinadora",
        "rol": "coordinadora",
        "nombre": "Coord. María Bustamante",
        "especialidad": "Coordinación Académica",
    },
    {
        "email": "soporte_tecnico@sena.edu.co",
        "username": "soporte_tecnico",
        "rol": "soporte_tecnico",
        "nombre": "Tec. Soporte TI",
        "especialidad": "Soporte Técnico - CIDE Soacha",
    },
    {
        "email": "admin_edificio@sena.edu.co",
        "username": "admin_edificio",
        "rol": "admin_edificio",
        "nombre": "Admin. Edificio",
        "especialidad": "Administrador de Edificio - CIDE Soacha",
    },
    {
        "email": "cuentadante@sena.edu.co",
        "username": "cuentadante",
        "rol": "cuentadante",
        "nombre": "Cuentadante de Bienes",
        "especialidad": "Cuentadante - CIDE Soacha",
    },
    {
        "email": "facilitador@sena.edu.co",
        "username": "facilitador",
        "rol": "facilitador",
        "nombre": "Facilitador Académico",
        "especialidad": "Facilitador - CIDE Soacha",
    },
]

PASSWORD = "Password123*"


class Command(BaseCommand):
    help = "Crea usuarios de prueba activos para todos los roles del sistema."

    def handle(self, *args, **options):
        creados = []
        for datos in USUARIOS_PRUEBA:
            usuario, creado = Usuario.objects.update_or_create(
                email=datos["email"],
                defaults={
                    "username": datos["username"],
                    "rol": datos["rol"],
                    "is_active": True,
                    "is_staff": False,
                    "is_superuser": False,
                },
            )
            usuario.set_password(PASSWORD)
            usuario.save()

            Perfil.objects.update_or_create(
                usuario=usuario,
                defaults={
                    "documento": f"1000000{USUARIOS_PRUEBA.index(datos) + 1}",
                    "telefono": "3000000000",
                    "sede": "SENA CIDE Soacha",
                    "especialidad": datos["especialidad"],
                },
            )

            creados.append(
                {
                    "email": usuario.email,
                    "rol": usuario.get_rol_display(),
                    "password": PASSWORD,
                }
            )

        self.stdout.write(self.style.SUCCESS("Usuarios de prueba creados/actualizados:"))
        self.stdout.write("-" * 70)
        self.stdout.write(f"{'CORREO':<35} {'CONTRASEÑA':<18} {'ROL'}")
        self.stdout.write("-" * 70)
        for u in creados:
            self.stdout.write(f"{u['email']:<35} {u['password']:<18} {u['rol']}")
        self.stdout.write("-" * 70)
