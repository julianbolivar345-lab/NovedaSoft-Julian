"""Pruebas de la app novedades: permisos, radicado, historial y validaciones."""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from apps.novedades.models import (
    ReporteNovedad, HistorialNovedad, Autorizacion,
)
from apps.ambientes.models import Ambiente

Usuario = get_user_model()


def _make_client(user):
    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")
    return client


class ReporteNovedadPermisosYFlujoTest(TestCase):
    def setUp(self):
        self.coordinador = Usuario.objects.create_user(
            email="coord@sena.edu.co",
            username="coord",
            password="password123",
            rol="coordinadora",
            first_name="Coord",
            last_name="Ina",
        )
        self.instructor = Usuario.objects.create_user(
            email="docente@sena.edu.co",
            username="docente",
            password="password123",
            rol="instructor",
            first_name="Juan",
            last_name="Pérez",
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

    def _crear_reporte(self, client, estado="reportado", nivel="medio", **extra):
        payload = {
            "ambiente": self.ambiente.id,
            "categoria": "hardware",
            "descripcion": "No enciende el equipo",
            "elemento_afectado": "PC01",
            "nivel_impacto": nivel,
            "estado": estado,
        }
        payload.update(extra)
        return client.post("/api/reportes-novedad/", payload, format="json")

    def test_instructor_no_puede_crear_con_estado_resuelto(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, estado="resuelto", resolucion_texto="Arreglado")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_coordinador_puede_crear_con_estado_resuelto(self):
        client = _make_client(self.coordinador)
        response = self._crear_reporte(
            client, estado="resuelto", resolucion_texto="Arreglado",
            fecha_resolucion="2026-12-09T10:00:00-05:00",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

    def test_genera_radicado_automatico(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertTrue(response.data["radicado"].startswith("NOV-"))
        novedad = ReporteNovedad.objects.get(id=response.data["id"])
        self.assertEqual(novedad.instructor, self.instructor)

    def test_crea_historial_al_crear_novedad(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad = ReporteNovedad.objects.get(id=response.data["id"])
        historial = HistorialNovedad.objects.filter(novedad=novedad)
        self.assertTrue(historial.exists())
        h = historial.first()
        self.assertEqual(h.estado_anterior, "")
        self.assertEqual(h.estado_nuevo, novedad.estado)
        self.assertEqual(h.usuario, self.instructor)

    def test_crea_historial_al_cambiar_estado(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, estado="reportado")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad = ReporteNovedad.objects.get(id=response.data["id"])

        patch_client = _make_client(self.coordinador)
        response = patch_client.patch(
            f"/api/reportes-novedad/{novedad.id}/",
            {"estado": "en_proceso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        historial = HistorialNovedad.objects.filter(
            novedad=novedad, estado_anterior="reportado", estado_nuevo="en_proceso"
        )
        self.assertTrue(historial.exists())

    def test_instructor_no_puede_resolver_o_cerrar(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad = ReporteNovedad.objects.get(id=response.data["id"])

        response = client.patch(
            f"/api/reportes-novedad/{novedad.id}/",
            {"estado": "resuelto", "resolucion_texto": "Ya está"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("estado", response.data)

    def test_coordinador_puede_resolver_y_cerrar(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad = ReporteNovedad.objects.get(id=response.data["id"])

        coord_client = _make_client(self.coordinador)
        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad.id}/",
            {"estado": "en_proceso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)

        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad.id}/",
            {"estado": "resuelto", "resolucion_texto": "Equipo reparado",
             "fecha_resolucion": "2026-12-09T10:00:00-05:00"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        novedad.refresh_from_db()
        self.assertEqual(novedad.estado, "resuelto")

        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad.id}/",
            {"estado": "cerrado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        novedad.refresh_from_db()
        self.assertEqual(novedad.estado, "cerrado")

    def test_transicion_estado_invalida_falla(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, estado="reportado")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad = ReporteNovedad.objects.get(id=response.data["id"])

        coord_client = _make_client(self.coordinador)
        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad.id}/",
            {"estado": "resuelto"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("estado", response.data)

    def test_equipo_no_pertenece_al_ambiente_falla(self):
        from apps.inventario.models import Placa, Equipo
        placa = Placa.objects.create(
            numero_placa="P-001", serial_fabricante="S1", marca="Dell", modelo="X",
            fecha_registro="2026-01-01",
        )
        equipo = Equipo.objects.create(
            codigo_activo="ACT-001", placa=placa, nombre="PC",
            ambiente=self.ambiente, cuentadante=self.instructor,
        )
        otro_ambiente = Ambiente.objects.create(
            codigo="B-202", nombre="Aula 202", tipo="aula", bloque="B", piso="2",
            aforo_maximo=20, estado="disponible",
        )
        client = _make_client(self.instructor)
        response = self._crear_reporte(
            client, ambiente=otro_ambiente.id, equipo=equipo.id,
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("equipo", response.data)

    def test_impacto_alto_crea_autorizacion_pendiente(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, nivel="alto")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad = ReporteNovedad.objects.get(id=response.data["id"])
        autorizacion = Autorizacion.objects.filter(novedad=novedad).first()
        self.assertIsNotNone(autorizacion)
        self.assertEqual(autorizacion.estado, "pendiente")

    def test_impacto_bajo_no_crea_autorizacion(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, nivel="bajo")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        novedad = ReporteNovedad.objects.get(id=response.data["id"])
        self.assertFalse(Autorizacion.objects.filter(novedad=novedad).exists())

    def test_instructor_no_puede_aprobar_autorizacion(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, nivel="alto")
        novedad = ReporteNovedad.objects.get(id=response.data["id"])
        autorizacion = Autorizacion.objects.get(novedad=novedad)

        response = client.patch(
            f"/api/autorizaciones/{autorizacion.id}/",
            {"estado": "aprobada"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        autorizacion.refresh_from_db()
        self.assertEqual(autorizacion.estado, "pendiente")

    def test_coordinador_puede_aprobar_autorizacion(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, nivel="alto")
        novedad = ReporteNovedad.objects.get(id=response.data["id"])
        autorizacion = Autorizacion.objects.get(novedad=novedad)

        coord_client = _make_client(self.coordinador)
        response = coord_client.patch(
            f"/api/autorizaciones/{autorizacion.id}/",
            {"estado": "aprobada"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        autorizacion.refresh_from_db()
        self.assertEqual(autorizacion.estado, "aprobada")
        self.assertIsNotNone(autorizacion.fecha_decision)

    def test_no_se_puede_cerrar_con_autorizacion_pendiente(self):
        client = _make_client(self.instructor)
        response = self._crear_reporte(client, nivel="alto")
        novedad = ReporteNovedad.objects.get(id=response.data["id"])

        coord_client = _make_client(self.coordinador)
        response = coord_client.patch(
            f"/api/reportes-novedad/{novedad.id}/",
            {"estado": "cerrado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("estado", response.data)

    def test_no_autenticado_recibe_401(self):
        client = APIClient()
        response = client.post("/api/reportes-novedad/", {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
