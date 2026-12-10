"""Pruebas de integración del flujo completo del ciclo de vida de una novedad."""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from apps.novedades.models import (
    ReporteNovedad, HistorialNovedad, Autorizacion,
    Diagnostico, Mantenimiento,
)
from apps.comun.models import Auditoria, Notificacion
from apps.ambientes.models import Ambiente

Usuario = get_user_model()


def _make_client(user):
    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")
    return client


class FlujoCompletoNovedadIntegracionTest(TestCase):
    """Recorre el ciclo de vida completo: crear → autorizar → diagnosticar → mantener → cerrar."""

    def setUp(self):
        self.instructor = Usuario.objects.create_user(
            email="docente@sena.edu.co",
            username="docente",
            password="password123",
            rol="instructor",
            first_name="Juan",
            last_name="Pérez",
        )
        self.coordinador = Usuario.objects.create_user(
            email="coord@sena.edu.co",
            username="coord",
            password="password123",
            rol="coordinadora",
            first_name="Coord",
            last_name="Ina",
        )
        self.tecnico = Usuario.objects.create_user(
            email="tecnico@sena.edu.co",
            username="tecnico",
            password="password123",
            rol="soporte_tecnico",
            first_name="Téc",
            last_name="Nico",
        )
        self.ambiente = Ambiente.objects.create(
            codigo="A-101",
            nombre="Aula 101",
            tipo="aula",
            bloque="A",
            piso="1",
            aforo_maximo=30,
            estado="disponible",
            responsable=self.coordinador,
        )

    def _crear_novedad(self, client, nivel="alto", estado="reportado"):
        payload = {
            "ambiente": self.ambiente.id,
            "categoria": "hardware",
            "descripcion": "No enciende el equipo",
            "elemento_afectado": "PC01",
            "nivel_impacto": nivel,
            "estado": estado,
        }
        return client.post("/api/reportes-novedad/", payload, format="json")

    def test_flujo_completo_ciclo_de_vida(self):
        # 1. Instructor reporta novedad con impacto ALTO
        client = _make_client(self.instructor)
        response = self._crear_novedad(client, nivel="alto")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertTrue(response.data["radicado"].startswith("NOV-"))
        novedad_id = response.data["id"]
        novedad = ReporteNovedad.objects.get(id=novedad_id)
        self.assertEqual(novedad.instructor, self.instructor)
        self.assertEqual(novedad.estado, ReporteNovedad.EstadoReporte.REPORTADO)

        # HistorialNovedad al crear
        self.assertTrue(
            HistorialNovedad.objects.filter(
                novedad=novedad, estado_anterior="",
                estado_nuevo=ReporteNovedad.EstadoReporte.REPORTADO,
            ).exists()
        )

        # Auditoria por creación
        self.assertTrue(
            Auditoria.objects.filter(
                modulo="novedades", accion="crear",
            ).exists()
        )

        # Notificación a coordinación por creación
        self.assertTrue(
            Notificacion.objects.filter(
                usuario=self.coordinador,
                titulo__startswith="Nueva novedad reportada",
            ).exists()
        )

        # 2. Se creó Autorizacion pendiente por impacto ALTO
        autorizacion = Autorizacion.objects.filter(novedad=novedad).first()
        self.assertIsNotNone(autorizacion)
        self.assertEqual(autorizacion.estado, Autorizacion.EstadoAutorizacion.PENDIENTE)

        # Notificación a coordinación por autorización pendiente
        self.assertTrue(
            Notificacion.objects.filter(
                usuario=self.coordinador,
                titulo__startswith="Autorización pendiente",
            ).exists()
        )

        # 3. Coordinador aprueba la autorización
        coord_client = _make_client(self.coordinador)
        response = coord_client.patch(
            f"/api/autorizaciones/{autorizacion.id}/",
            {"estado": "aprobada"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        autorizacion.refresh_from_db()
        self.assertEqual(autorizacion.estado, Autorizacion.EstadoAutorizacion.APROBADA)
        self.assertIsNotNone(autorizacion.fecha_decision)

        # Notificación al instructor por aprobación
        self.assertTrue(
            Notificacion.objects.filter(
                usuario=self.instructor,
                titulo__startswith="Autorización aprobada",
            ).exists()
        )

        # Auditoria por actualización de autorización
        self.assertTrue(
            Auditoria.objects.filter(
                modulo="novedades", accion="actualizar",
            ).exists()
        )

        # 4. Soporte técnico diagnostica la novedad
        tecnico_client = _make_client(self.tecnico)
        response = tecnico_client.post(
            "/api/diagnosticos/",
            {
                "novedad": novedad_id,
                "hallazgos": "Fuente de poder dañada",
                "sla_restante": "48 horas",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

        # Auditoria por creación de diagnóstico
        self.assertTrue(
            Auditoria.objects.filter(
                modulo="novedades", accion="crear",
            ).count() >= 2
        )

        # 5. Soporte técnico realiza mantenimiento
        response = tecnico_client.post(
            "/api/mantenimientos/",
            {
                "novedad": novedad_id,
                "responsable": self.tecnico.id,
                "tipo": "correctivo",
                "accion_realizada": "Se reemplazó la fuente de poder",
                "fecha_inicio": "2026-12-09T08:00:00-05:00",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

        # 6. Coordinador cambia estado a EN_PROCESO
        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad_id}/",
            {"estado": "en_proceso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        novedad.refresh_from_db()
        self.assertEqual(novedad.estado, ReporteNovedad.EstadoReporte.EN_PROCESO)

        # Historial por cambio de estado
        self.assertTrue(
            HistorialNovedad.objects.filter(
                novedad=novedad,
                estado_anterior=ReporteNovedad.EstadoReporte.REPORTADO,
                estado_nuevo=ReporteNovedad.EstadoReporte.EN_PROCESO,
            ).exists()
        )

        # Notificación al instructor por cambio de estado
        self.assertTrue(
            Notificacion.objects.filter(
                usuario=self.instructor,
                titulo__startswith="Cambio de estado",
            ).exists()
        )

        # 7. Coordinador resuelve la novedad
        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad_id}/",
            {
                "estado": "resuelto",
                "resolucion_texto": "Equipo reparado y funcionando",
                "fecha_resolucion": "2026-12-09T10:00:00-05:00",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        novedad.refresh_from_db()
        self.assertEqual(novedad.estado, ReporteNovedad.EstadoReporte.RESUELTO)

        # Historial por resolución
        self.assertTrue(
            HistorialNovedad.objects.filter(
                novedad=novedad,
                estado_anterior=ReporteNovedad.EstadoReporte.EN_PROCESO,
                estado_nuevo=ReporteNovedad.EstadoReporte.RESUELTO,
            ).exists()
        )

        # 8. Coordinador cierra la novedad
        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad_id}/",
            {"estado": "cerrado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        novedad.refresh_from_db()
        self.assertEqual(novedad.estado, ReporteNovedad.EstadoReporte.CERRADO)

        # Historial por cierre
        self.assertTrue(
            HistorialNovedad.objects.filter(
                novedad=novedad,
                estado_anterior=ReporteNovedad.EstadoReporte.RESUELTO,
                estado_nuevo=ReporteNovedad.EstadoReporte.CERRADO,
            ).exists()
        )

        # Verificación final de auditoría y notificaciones a lo largo del flujo
        self.assertTrue(Auditoria.objects.exists())
        self.assertTrue(Notificacion.objects.exists())

    def test_instructor_no_puede_cerrar_novedad(self):
        client = _make_client(self.instructor)
        response = self._crear_novedad(client, nivel="medio")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad_id = response.data["id"]

        response = client.patch(
            f"/api/reportes-novedad/{novedad_id}/",
            {"estado": "cerrado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_no_se_puede_cerrar_sin_autorizacion_aprobada_impacto_alto(self):
        client = _make_client(self.instructor)
        response = self._crear_novedad(client, nivel="alto")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad_id = response.data["id"]

        coord_client = _make_client(self.coordinador)
        # Intentar cerrar directamente sin pasar por EN_PROCESO/RESUELTO y sin autorización aprobada
        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad_id}/",
            {"estado": "cerrado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_impacto_bajo_no_genera_autorizacion(self):
        client = _make_client(self.instructor)
        response = self._crear_novedad(client, nivel="bajo")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad_id = response.data["id"]
        novedad = ReporteNovedad.objects.get(id=novedad_id)
        self.assertFalse(Autorizacion.objects.filter(novedad=novedad).exists())

    def test_radicado_secuencial_por_anio(self):
        client = _make_client(self.instructor)
        r1 = self._crear_novedad(client, nivel="bajo")
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED, r1.data)
        r2 = self._crear_novedad(client, nivel="bajo")
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED, r2.data)
        n1 = ReporteNovedad.objects.get(id=r1.data["id"])
        n2 = ReporteNovedad.objects.get(id=r2.data["id"])
        self.assertTrue(n2.radicado > n1.radicado)
