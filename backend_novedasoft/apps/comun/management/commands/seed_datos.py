from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.core.files.base import ContentFile
from datetime import date, datetime

from apps.usuarios.models import Usuario, Perfil
from apps.personas.models import Persona
from apps.ambientes.models import Ambiente, MallaHoraria
from apps.inventario.models import Placa, Equipo, ActaCorresponsabilidad
from apps.novedades.models import (
    ReporteNovedad, EvidenciaNovedad, HistorialNovedad,
    Diagnostico, Autorizacion, Mantenimiento,
)
from apps.comun.models import Notificacion, Auditoria

Usuario = get_user_model()

PASSWORD = "Password123*"
ANO = timezone.now().year

USUARIOS_DATA = [
    {
        "email": "instructor@sena.edu.co",
        "username": "instructor",
        "rol": "instructor",
        "first_name": "Carlos",
        "last_name": "Mendoza",
        "documento": "10000001",
        "telefono": "3001111111",
        "especialidad": "ADSO / Redes",
        "tipo_documento": "CC",
        "numero_documento": "10000001",
        "nombres": "Carlos Alberto",
        "apellidos": "Mendoza Rodriguez",
        "tipo_vinculacion": "PLANTA",
        "cargo": "Instructor",
        "dependencia": "Formacion",
    },
    {
        "email": "coordinadora@sena.edu.co",
        "username": "coordinadora",
        "rol": "coordinadora",
        "first_name": "Maria",
        "last_name": "Bustamante",
        "documento": "10000002",
        "telefono": "3002222222",
        "especialidad": "Coordinacion Academica",
        "tipo_documento": "CC",
        "numero_documento": "10000002",
        "nombres": "Maria Elena",
        "apellidos": "Bustamante Gomez",
        "tipo_vinculacion": "PLANTA",
        "cargo": "Coordinadora",
        "dependencia": "Academica",
    },
    {
        "email": "soporte_tecnico@sena.edu.co",
        "username": "soporte_tecnico",
        "rol": "soporte_tecnico",
        "first_name": "Tecnico",
        "last_name": "Soporte TI",
        "documento": "10000003",
        "telefono": "3003333333",
        "especialidad": "Soporte Tecnico - CIDE Soacha",
        "tipo_documento": "CC",
        "numero_documento": "10000003",
        "nombres": "Luis Fernando",
        "apellidos": "Garcia Sanchez",
        "tipo_vinculacion": "CONTRATISTA",
        "cargo": "Tecnico de Soporte",
        "dependencia": "Tecnologia",
    },
    {
        "email": "admin_edificio@sena.edu.co",
        "username": "admin_edificio",
        "rol": "admin_edificio",
        "first_name": "Admin",
        "last_name": "Edificio",
        "documento": "10000004",
        "telefono": "3004444444",
        "especialidad": "Administrador de Edificio - CIDE Soacha",
        "tipo_documento": "CC",
        "numero_documento": "10000004",
        "nombres": "Andrea",
        "apellidos": "Rojas Silva",
        "tipo_vinculacion": "PLANTA",
        "cargo": "Administradora de Edificio",
        "dependencia": "Administracion",
    },
    {
        "email": "cuentadante@sena.edu.co",
        "username": "cuentadante",
        "rol": "cuentadante",
        "first_name": "Cuentadante",
        "last_name": "Bienes",
        "documento": "10000005",
        "telefono": "3005555555",
        "especialidad": "Cuentadante - CIDE Soacha",
        "tipo_documento": "CC",
        "numero_documento": "10000005",
        "nombres": "Diana Marcela",
        "apellidos": "Castillo Pabon",
        "tipo_vinculacion": "PLANTA",
        "cargo": "Cuentadante de Bienes",
        "dependencia": "Bienes",
    },
    {
        "email": "facilitador@sena.edu.co",
        "username": "facilitador",
        "rol": "facilitador",
        "first_name": "Facilitador",
        "last_name": "Academico",
        "documento": "10000006",
        "telefono": "3006666666",
        "especialidad": "Facilitador - CIDE Soacha",
        "tipo_documento": "CC",
        "numero_documento": "10000006",
        "nombres": "Julian Andres",
        "apellidos": "Diaz Ramirez",
        "tipo_vinculacion": "PLANTA",
        "cargo": "Facilitador Academico",
        "dependencia": "Formacion",
    },
]

AMBIENTES_DATA = [
    {
        "codigo": "A-101",
        "nombre": "Aula de Sistemas 101",
        "tipo": Ambiente.TipoAmbiente.AULA,
        "bloque": "A",
        "piso": "1",
        "aforo_maximo": 30,
        "estado": Ambiente.EstadoAmbiente.DISPONIBLE,
        "responsable_email": "instructor@sena.edu.co",
    },
    {
        "codigo": "A-102",
        "nombre": "Aula de Sistemas 102",
        "tipo": Ambiente.TipoAmbiente.AULA,
        "bloque": "A",
        "piso": "1",
        "aforo_maximo": 35,
        "estado": Ambiente.EstadoAmbiente.DISPONIBLE,
        "responsable_email": "facilitador@sena.edu.co",
    },
    {
        "codigo": "L-201",
        "nombre": "Laboratorio de Hardware 201",
        "tipo": Ambiente.TipoAmbiente.LABORATORIO,
        "bloque": "B",
        "piso": "2",
        "aforo_maximo": 25,
        "estado": Ambiente.EstadoAmbiente.MANTENIMIENTO,
        "responsable_email": "soporte_tecnico@sena.edu.co",
    },
    {
        "codigo": "AU-301",
        "nombre": "Auditorio Principal 301",
        "tipo": Ambiente.TipoAmbiente.AUDITORIO,
        "bloque": "C",
        "piso": "3",
        "aforo_maximo": 100,
        "estado": Ambiente.EstadoAmbiente.OCUPADO,
        "responsable_email": "admin_edificio@sena.edu.co",
    },
]

MALLAS_DATA = [
    {
        "ambiente_codigo": "A-101",
        "instructor_email": "instructor@sena.edu.co",
        "ficha": "2345678",
        "programa": "Analisis y Desarrollo de Software",
        "competencia": "Desarrollo de aplicaciones",
        "trimestre": "2026-1",
        "jornada": "Diurna",
        "dia_semana": 1,
        "hora_inicio": "07:00",
        "hora_fin": "09:00",
        "aprendices_convocados": 25,
    },
    {
        "ambiente_codigo": "A-102",
        "instructor_email": "facilitador@sena.edu.co",
        "ficha": "2345679",
        "programa": "Desarrollo de Software",
        "competencia": "Programacion orientada a objetos",
        "trimestre": "2026-1",
        "jornada": "Diurna",
        "dia_semana": 2,
        "hora_inicio": "10:00",
        "hora_fin": "12:00",
        "aprendices_convocados": 30,
    },
]

PLACAS_DATA = [
    {
        "numero_placa": "PLACA-001",
        "serial_fabricante": "SN-DELL-001",
        "marca": "Dell",
        "modelo": "OptiPlex 3080",
        "fecha_registro": date(2026, 1, 10),
    },
    {
        "numero_placa": "PLACA-002",
        "serial_fabricante": "SN-HP-002",
        "marca": "HP",
        "modelo": "ProDesk 400 G6",
        "fecha_registro": date(2026, 1, 10),
    },
    {
        "numero_placa": "PLACA-003",
        "serial_fabricante": "SN-LEN-003",
        "marca": "Lenovo",
        "modelo": "ThinkCentre M720",
        "fecha_registro": date(2026, 1, 10),
    },
    {
        "numero_placa": "PLACA-004",
        "serial_fabricante": "SN-DELL-004",
        "marca": "Dell",
        "modelo": "Latitude 5430",
        "fecha_registro": date(2026, 1, 10),
    },
]

EQUIPOS_DATA = [
    {
        "codigo_activo": "EQUIPO-001",
        "placa_numero": "PLACA-001",
        "ambiente_codigo": "A-101",
        "cuentadante_email": "cuentadante@sena.edu.co",
        "nombre": "Computador DOC A-101",
        "descripcion": "Escritorio para instructor aula A-101",
        "categoria": "Computador",
        "puesto_ubicacion": "Mesa del instructor - A-101",
        "estado_operativo": "Operativo",
        "especificaciones": {"ram": "16 GB", "disco": "512 GB SSD", "procesador": "i5-10400"},
        "observaciones": "En buen estado",
    },
    {
        "codigo_activo": "EQUIPO-002",
        "placa_numero": "PLACA-002",
        "ambiente_codigo": "A-102",
        "cuentadante_email": "cuentadante@sena.edu.co",
        "nombre": "Computador DOC A-102",
        "descripcion": "Escritorio para facilitador aula A-102",
        "categoria": "Computador",
        "puesto_ubicacion": "Mesa del facilitador - A-102",
        "estado_operativo": "Operativo",
        "especificaciones": {"ram": "8 GB", "disco": "256 GB SSD", "procesador": "i3-10100"},
        "observaciones": "Pantalla con lineas verticales",
    },
    {
        "codigo_activo": "EQUIPO-003",
        "placa_numero": "PLACA-003",
        "ambiente_codigo": "L-201",
        "cuentadante_email": "cuentadante@sena.edu.co",
        "nombre": "Computador LAB 201",
        "descripcion": "Equipo de laboratorio hardware L-201",
        "categoria": "Computador",
        "puesto_ubicacion": "Puesto 5 - L-201",
        "estado_operativo": "No operativo",
        "especificaciones": {"ram": "8 GB", "disco": "1 TB HDD", "procesador": "i5-8400"},
        "observaciones": "No enciende, fuente danada",
    },
    {
        "codigo_activo": "EQUIPO-004",
        "placa_numero": "PLACA-004",
        "ambiente_codigo": "AU-301",
        "cuentadante_email": "cuentadante@sena.edu.co",
        "nombre": "Proyector AU-301",
        "descripcion": "Proyector principal del auditorio AU-301",
        "categoria": "Proyector",
        "puesto_ubicacion": "Techo - AU-301",
        "estado_operativo": "Degradado",
        "especificaciones": {"resolucion": "1080p", "luminosidad": "4000 lm"},
        "observaciones": "Lampara fundida",
    },
]

ACTAS_DATA = [
    {
        "numero_acta": "ACTA-2026-001",
        "ambiente_codigo": "A-101",
        "entrega_email": "instructor@sena.edu.co",
        "recibe_email": "cuentadante@sena.edu.co",
        "equipos_codigos": ["EQUIPO-001"],
        "fecha_acta": date(2026, 2, 1),
        "observaciones": "Entrega de equipo a aula A-101",
        "firmada": True,
    },
]

NOVEDADES_DATA = [
    {
        "radicado": f"NOV-{ANO}-0001",
        "instructor_email": "instructor@sena.edu.co",
        "ambiente_codigo": "A-101",
        "equipo_codigo": "EQUIPO-001",
        "ficha": "2345678",
        "categoria": "Hardware",
        "placa_serial": "PLACA-001 / SN-DELL-001",
        "elemento_afectado": "Teclado",
        "nivel_impacto": ReporteNovedad.NivelImpacto.BAJO,
        "estado": ReporteNovedad.EstadoReporte.REPORTADO,
        "descripcion": "Teclado con teclas pegajosas, varias no responden al presionar.",
        "resolucion_texto": "",
        "fecha_resolucion": None,
        "historial_estado_nuevo": ReporteNovedad.EstadoReporte.REPORTADO,
        "historial_comentario": "Creacion de novedad",
        "diagnostico": None,
        "mantenimiento": None,
        "evidencia_nombre": f"evidencia_NOV-{ANO}-0001.jpg",
        "evidencia_contenido": b"Foto del teclado con teclas pegajosas",
        "notificaciones": [
            ("instructor@sena.edu.co", "Nueva novedad reportada", f"Se ha creado la novedad NOV-{ANO}-0001 con impacto bajo."),
        ],
        "auditorias": [
            ("novedades", "crear", f"Radicado NOV-{ANO}-0001 creado (impacto bajo, estado reportado)", "instructor@sena.edu.co"),
        ],
    },
    {
        "radicado": f"NOV-{ANO}-0002",
        "instructor_email": "facilitador@sena.edu.co",
        "ambiente_codigo": "A-102",
        "equipo_codigo": "EQUIPO-002",
        "ficha": "2345679",
        "categoria": "Hardware",
        "placa_serial": "PLACA-002 / SN-HP-002",
        "elemento_afectado": "Pantalla",
        "nivel_impacto": ReporteNovedad.NivelImpacto.MEDIO,
        "estado": ReporteNovedad.EstadoReporte.EN_PROCESO,
        "descripcion": "Pantalla muestra lineas verticales intermitentes en el costado izquierdo.",
        "resolucion_texto": "",
        "fecha_resolucion": None,
        "historial_estado_nuevo": ReporteNovedad.EstadoReporte.EN_PROCESO,
        "historial_comentario": "Derivado a soporte tecnico para revision de pantalla",
        "diagnostico": None,
        "mantenimiento": None,
        "evidencia_nombre": f"evidencia_NOV-{ANO}-0002.jpg",
        "evidencia_contenido": b"Foto de pantalla con lineas verticales",
        "notificaciones": [
            ("facilitador@sena.edu.co", "Novedad en proceso", f"La novedad NOV-{ANO}-0002 esta siendo atendida por soporte tecnico."),
        ],
        "auditorias": [
            ("novedades", "actualizar", f"Radicado NOV-{ANO}-0002 cambiado a en_proceso", "facilitador@sena.edu.co"),
        ],
    },
    {
        "radicado": f"NOV-{ANO}-0003",
        "instructor_email": "instructor@sena.edu.co",
        "ambiente_codigo": "L-201",
        "equipo_codigo": "EQUIPO-003",
        "ficha": "2345678",
        "categoria": "Hardware",
        "placa_serial": "PLACA-003 / SN-LEN-003",
        "elemento_afectado": "Fuente de poder",
        "nivel_impacto": ReporteNovedad.NivelImpacto.ALTO,
        "estado": ReporteNovedad.EstadoReporte.RESUELTO,
        "descripcion": "Equipo no enciende. Se reporta falla en la fuente de poder.",
        "resolucion_texto": "Se reemplazo la fuente de poder y el equipo fue probado satisfactoriamente.",
        "fecha_resolucion": timezone.make_aware(datetime(2026, 3, 13, 16, 0, 0)),
        "historial_estado_nuevo": ReporteNovedad.EstadoReporte.RESUELTO,
        "historial_comentario": "Resuelto tras reemplazo de fuente de poder",
        "diagnostico": {
            "tecnico_email": "soporte_tecnico@sena.edu.co",
            "hallazgos": "Fuente de poder quemada, no entrega voltaje estable a la placa madre.",
            "sla_restante": "24 horas",
            "fecha_diagnostico": timezone.make_aware(datetime(2026, 3, 12, 11, 0, 0)),
        },
        "mantenimiento": {
            "responsable_email": "soporte_tecnico@sena.edu.co",
            "tipo": "Correctivo",
            "accion_realizada": "Reemplazo de fuente de poder ATX 500W",
            "repuestos_utilizados": "Fuente de poder ATX 500W generica",
            "fecha_inicio": timezone.make_aware(datetime(2026, 3, 11, 9, 0, 0)),
            "fecha_cierre": timezone.make_aware(datetime(2026, 3, 13, 16, 0, 0)),
        },
        "evidencia_nombre": f"evidencia_NOV-{ANO}-0003.jpg",
        "evidencia_contenido": b"Foto de fuente de poder danada",
        "notificaciones": [
            ("instructor@sena.edu.co", "Novedad resuelta", f"La novedad NOV-{ANO}-0003 ha sido resuelta."),
            ("coordinadora@sena.edu.co", "Autorizacion pendiente", f"La novedad NOV-{ANO}-0003 requiere autorizacion por impacto alto."),
        ],
        "auditorias": [
            ("novedades", "resolver", f"Radicado NOV-{ANO}-0003 resuelto por impacto alto", "instructor@sena.edu.co"),
        ],
        "autorizaciones": [
            {"aprobador_email": "coordinadora@sena.edu.co", "estado": Autorizacion.EstadoAutorizacion.PENDIENTE, "comentario": "Autorizacion requerida por impacto alto, pendiente de revision."},
        ],
    },
    {
        "radicado": f"NOV-{ANO}-0004",
        "instructor_email": "facilitador@sena.edu.co",
        "ambiente_codigo": "AU-301",
        "equipo_codigo": "EQUIPO-004",
        "ficha": "2345679",
        "categoria": "Hardware",
        "placa_serial": "PLACA-004 / SN-DELL-004",
        "elemento_afectado": "Lampara del proyector",
        "nivel_impacto": ReporteNovedad.NivelImpacto.CRITICO,
        "estado": ReporteNovedad.EstadoReporte.CERRADO,
        "descripcion": "Proyector del auditorio no emite imagen. Lampara fundida.",
        "resolucion_texto": "Se reemplazo la lampara del proyector y se realizo prueba de proyeccion exitosa.",
        "fecha_resolucion": timezone.make_aware(datetime(2026, 3, 14, 12, 0, 0)),
        "historial_estado_nuevo": ReporteNovedad.EstadoReporte.CERRADO,
        "historial_comentario": "Cerrado tras aprobacion y reemplazo de lampara",
        "diagnostico": {
            "tecnico_email": "soporte_tecnico@sena.edu.co",
            "hallazgos": "Lampara fundida por sobrecalentamiento. Refrigeracion obstruida por polvo.",
            "sla_restante": "8 horas",
            "fecha_diagnostico": timezone.make_aware(datetime(2026, 3, 13, 10, 0, 0)),
        },
        "mantenimiento": {
            "responsable_email": "soporte_tecnico@sena.edu.co",
            "tipo": "Correctivo",
            "accion_realizada": "Reemplazo de lampara y limpieza de filtros de ventilacion",
            "repuestos_utilizados": "Lampara original proyector modelo XPA-100",
            "fecha_inicio": timezone.make_aware(datetime(2026, 3, 13, 14, 0, 0)),
            "fecha_cierre": timezone.make_aware(datetime(2026, 3, 14, 12, 0, 0)),
        },
        "evidencia_nombre": f"evidencia_NOV-{ANO}-0004.jpg",
        "evidencia_contenido": b"Foto de proyector con lampara fundida",
        "notificaciones": [
            ("facilitador@sena.edu.co", "Novedad cerrada", f"La novedad NOV-{ANO}-0004 ha sido cerrada tras reemplazo de lampara."),
            ("admin_edificio@sena.edu.co", "Autorizacion aprobada", f"Autorizacion para NOV-{ANO}-0004 aprobada."),
        ],
        "auditorias": [
            ("novedades", "cerrar", f"Radicado NOV-{ANO}-0004 cerrado tras aprobacion de autorizacion", "facilitador@sena.edu.co"),
        ],
        "autorizaciones": [
            {"aprobador_email": "admin_edificio@sena.edu.co", "estado": Autorizacion.EstadoAutorizacion.APROBADA, "comentario": "Autorizada por admin. de edificio para reemplazo de lampara."},
            {"aprobador_email": "coordinadora@sena.edu.co", "estado": Autorizacion.EstadoAutorizacion.RECHAZADA, "comentario": "Rechazada inicialmente, se solicito cotizacion adicional."},
        ],
    },
]


class Command(BaseCommand):
    help = "Siembra datos de prueba idempotentes para todos los modulos de NovedaSoft."

    def _get_usuario(self, email):
        try:
            return Usuario.objects.get(email=email)
        except Usuario.DoesNotExist:
            return None

    def _crear_usuarios(self):
        creados = 0
        for datos in USUARIOS_DATA:
            usuario, fue_creado = Usuario.objects.get_or_create(
                email=datos["email"],
                defaults={
                    "username": datos["username"],
                    "rol": datos["rol"],
                    "first_name": datos["first_name"],
                    "last_name": datos["last_name"],
                    "is_active": True,
                    "is_staff": False,
                    "is_superuser": False,
                },
            )
            if fue_creado:
                usuario.set_password(PASSWORD)
                usuario.save()
                creados += 1
            Perfil.objects.get_or_create(
                usuario=usuario,
                defaults={
                    "documento": datos["documento"],
                    "telefono": datos["telefono"],
                    "sede": "SENA CIDE Soacha",
                    "especialidad": datos["especialidad"],
                },
            )
        self.stdout.write(f"Usuarios/Perfiles: {creados} nuevos (total {len(USUARIOS_DATA)})")
        return creados

    def _crear_personas(self):
        creados = 0
        for datos in USUARIOS_DATA:
            usuario = self._get_usuario(datos["email"])
            _, fue_creado = Persona.objects.get_or_create(
                numero_documento=datos["numero_documento"],
                defaults={
                    "usuario": usuario,
                    "tipo_documento": datos["tipo_documento"],
                    "nombres": datos["nombres"],
                    "apellidos": datos["apellidos"],
                    "correo_institucional": datos["email"],
                    "tipo_vinculacion": datos["tipo_vinculacion"],
                    "cargo": datos["cargo"],
                    "dependencia": datos["dependencia"],
                    "activo": True,
                },
            )
            if fue_creado:
                creados += 1
        self.stdout.write(f"Personas: {creados} nuevas (total {len(USUARIOS_DATA)})")
        return creados

    def _crear_ambientes(self):
        creados = 0
        for datos in AMBIENTES_DATA:
            responsable = self._get_usuario(datos.pop("responsable_email"))
            _, fue_creado = Ambiente.objects.get_or_create(
                codigo=datos["codigo"],
                defaults={**datos, "responsable": responsable},
            )
            if fue_creado:
                creados += 1
        self.stdout.write(f"Ambientes: {creados} nuevos (total {len(AMBIENTES_DATA)})")
        return creados

    def _crear_mallas(self):
        creados = 0
        for datos in MALLAS_DATA:
            ambiente = Ambiente.objects.get(codigo=datos.pop("ambiente_codigo"))
            instructor = self._get_usuario(datos.pop("instructor_email"))
            _, fue_creado = MallaHoraria.objects.get_or_create(
                ambiente=ambiente,
                instructor=instructor,
                dia_semana=datos["dia_semana"],
                hora_inicio=datos["hora_inicio"],
                defaults=datos,
            )
            if fue_creado:
                creados += 1
        self.stdout.write(f"Mallas horarias: {creados} nuevas (total {len(MALLAS_DATA)})")
        return creados

    def _crear_placas(self):
        creados = 0
        for datos in PLACAS_DATA:
            _, fue_creado = Placa.objects.get_or_create(
                numero_placa=datos["numero_placa"],
                defaults=datos,
            )
            if fue_creado:
                creados += 1
        self.stdout.write(f"Placas: {creados} nuevas (total {len(PLACAS_DATA)})")
        return creados

    def _crear_equipos(self):
        creados = 0
        for datos in EQUIPOS_DATA:
            placa = Placa.objects.get(numero_placa=datos.pop("placa_numero"))
            ambiente = Ambiente.objects.get(codigo=datos.pop("ambiente_codigo"))
            cuentadante = self._get_usuario(datos.pop("cuentadante_email"))
            _, fue_creado = Equipo.objects.get_or_create(
                codigo_activo=datos["codigo_activo"],
                defaults={**datos, "placa": placa, "ambiente": ambiente, "cuentadante": cuentadante},
            )
            if fue_creado:
                creados += 1
        self.stdout.write(f"Equipos: {creados} nuevos (total {len(EQUIPOS_DATA)})")
        return creados

    def _crear_actas(self):
        creados = 0
        for datos in ACTAS_DATA:
            ambiente = Ambiente.objects.get(codigo=datos.pop("ambiente_codigo"))
            entrega = self._get_usuario(datos.pop("entrega_email"))
            recibe = self._get_usuario(datos.pop("recibe_email"))
            equipos_codigos = datos.pop("equipos_codigos")
            acta, fue_creado = ActaCorresponsabilidad.objects.get_or_create(
                numero_acta=datos["numero_acta"],
                defaults={**datos, "ambiente": ambiente, "responsable_entrega": entrega, "responsable_recibe": recibe},
            )
            if fue_creado:
                equipos = [Equipo.objects.get(codigo_activo=c) for c in equipos_codigos]
                acta.equipos.set(equipos)
                creados += 1
        self.stdout.write(f"Actas de corresponsabilidad: {creados} nuevas (total {len(ACTAS_DATA)})")
        return creados

    def _crear_novedades(self):
        cont = {
            "novedades": 0, "evidencias": 0, "historial": 0,
            "diagnosticos": 0, "mantenimientos": 0,
            "autorizaciones": 0, "notificaciones": 0, "auditorias": 0,
        }
        for datos in NOVEDADES_DATA:
            instructor = self._get_usuario(datos.pop("instructor_email"))
            ambiente = Ambiente.objects.get(codigo=datos.pop("ambiente_codigo"))
            equipo = Equipo.objects.get(codigo_activo=datos.pop("equipo_codigo"))
            autorizaciones_data = datos.pop("autorizaciones", [])
            diagnostico_data = datos.pop("diagnostico")
            mantenimiento_data = datos.pop("mantenimiento")
            evidencia_nombre = datos.pop("evidencia_nombre")
            evidencia_contenido = datos.pop("evidencia_contenido")
            notificaciones_data = datos.pop("notificaciones")
            auditorias_data = datos.pop("auditorias")
            historial_estado_nuevo = datos.pop("historial_estado_nuevo")
            historial_comentario = datos.pop("historial_comentario")

            novedad, fue_creada = ReporteNovedad.objects.get_or_create(
                radicado=datos["radicado"],
                defaults={**datos, "instructor": instructor, "ambiente": ambiente, "equipo": equipo},
            )
            if not fue_creada:
                continue

            cont["novedades"] += 1

            # Historial
            historial, fue_creado = HistorialNovedad.objects.get_or_create(
                novedad=novedad,
                estado_nuevo=historial_estado_nuevo,
                defaults={
                    "usuario": instructor,
                    "estado_anterior": "",
                    "comentario": historial_comentario,
                },
            )
            if fue_creado:
                cont["historial"] += 1

            # Evidencia
            archivo = ContentFile(evidencia_contenido, name=evidencia_nombre)
            evidencia, fue_creado = EvidenciaNovedad.objects.get_or_create(
                novedad=novedad,
                defaults={"archivo": archivo},
            )
            if fue_creado:
                cont["evidencias"] += 1

            # Diagnostico
            if diagnostico_data:
                tecnico = self._get_usuario(diagnostico_data.pop("tecnico_email"))
                _, fue_creado = Diagnostico.objects.get_or_create(
                    novedad=novedad,
                    defaults={**diagnostico_data, "tecnico": tecnico},
                )
                if fue_creado:
                    cont["diagnosticos"] += 1

            # Autorizaciones
            for auth in autorizaciones_data:
                aprobador = self._get_usuario(auth.pop("aprobador_email"))
                _, fue_creado = Autorizacion.objects.get_or_create(
                    novedad=novedad,
                    aprobador=aprobador,
                    defaults=auth,
                )
                if fue_creado:
                    cont["autorizaciones"] += 1

            # Mantenimiento
            if mantenimiento_data:
                responsable = self._get_usuario(mantenimiento_data.pop("responsable_email"))
                _, fue_creado = Mantenimiento.objects.get_or_create(
                    novedad=novedad,
                    fecha_inicio=mantenimiento_data["fecha_inicio"],
                    defaults={**mantenimiento_data, "responsable": responsable},
                )
                if fue_creado:
                    cont["mantenimientos"] += 1

            # Notificaciones
            for email, titulo, mensaje in notificaciones_data:
                usuario = self._get_usuario(email)
                _, fue_creado = Notificacion.objects.get_or_create(
                    usuario=usuario,
                    titulo=titulo,
                    defaults={"mensaje": mensaje},
                )
                if fue_creado:
                    cont["notificaciones"] += 1

            # Auditorias (siembras manuales)
            for modulo, accion, detalle, email in auditorias_data:
                usuario = self._get_usuario(email)
                _, fue_creado = Auditoria.objects.get_or_create(
                    modulo=modulo,
                    accion=accion,
                    detalle=detalle,
                    defaults={"usuario": usuario},
                )
                if fue_creado:
                    cont["auditorias"] += 1

        self.stdout.write(
            f"Novedades: {cont['novedades']} nuevas | Evidencias: {cont['evidencias']} | "
            f"Historial: {cont['historial']} | Diagnosticos: {cont['diagnosticos']} | "
            f"Mantenimientos: {cont['mantenimientos']} | Autorizaciones: {cont['autorizaciones']} | "
            f"Notificaciones: {cont['notificaciones']} | Auditorias: {cont['auditorias']}"
        )
        return cont

    def _resumen_final(self):
        self.stdout.write("\n" + "=" * 60)
        self.stdout.write("RESUMEN FINAL DE REGISTROS EN BASE DE DATOS")
        self.stdout.write("=" * 60)
        modelos = [
            ("Usuarios", Usuario.objects.count()),
            ("Perfiles", Perfil.objects.count()),
            ("Personas", Persona.objects.count()),
            ("Ambientes", Ambiente.objects.count()),
            ("Mallas horarias", MallaHoraria.objects.count()),
            ("Placas", Placa.objects.count()),
            ("Equipos", Equipo.objects.count()),
            ("Actas corresponsabilidad", ActaCorresponsabilidad.objects.count()),
            ("Reportes novedad", ReporteNovedad.objects.count()),
            ("Evidencias", EvidenciaNovedad.objects.count()),
            ("Historial novedad", HistorialNovedad.objects.count()),
            ("Diagnosticos", Diagnostico.objects.count()),
            ("Autorizaciones", Autorizacion.objects.count()),
            ("Mantenimientos", Mantenimiento.objects.count()),
            ("Notificaciones", Notificacion.objects.count()),
            ("Auditorias", Auditoria.objects.count()),
        ]
        for nombre, total in modelos:
            self.stdout.write(f"  {nombre:<30}: {total}")
        self.stdout.write("=" * 60)

    def handle(self, *args, **options):
        self._crear_usuarios()
        self._crear_personas()
        self._crear_ambientes()
        self._crear_mallas()
        self._crear_placas()
        self._crear_equipos()
        self._crear_actas()
        self._crear_novedades()
        self._resumen_final()
