"""Pruebas de serializers y viewsets básicos de la app usuarios."""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from apps.usuarios.models import Usuario, Perfil
from apps.usuarios.serializers import UsuarioSerializer, PerfilSerializer

Usuario = get_user_model()


class UsuarioSerializerTest(TestCase):
    def setUp(self):
        self.user = Usuario.objects.create_user(
            email="docente@sena.edu.co",
            username="docente",
            password="password123",
            rol="instructor",
            first_name="Juan",
            last_name="Pérez",
        )

    def test_serializer_contains_expected_fields(self):
        serializer = UsuarioSerializer(instance=self.user)
        data = serializer.data
        self.assertEqual(set(data.keys()), {
            "id", "email", "username", "rol", "fecha_ultimo_acceso",
            "telefono", "first_name", "last_name", "is_staff", "is_active",
        })
        self.assertEqual(data["email"], "docente@sena.edu.co")
        self.assertEqual(data["rol"], "instructor")


class UsuarioViewSetTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = Usuario.objects.create_superuser(
            email="admin@sena.edu.co",
            username="admin",
            password="admin123",
            rol="coordinadora",
        )
        self.instructor = Usuario.objects.create_user(
            email="docente@sena.edu.co",
            username="docente",
            password="password123",
            rol="instructor",
        )
        refresh = RefreshToken.for_user(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")

    def test_list_usuarios(self):
        response = self.client.get("/api/usuarios/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data["results"]), 1)

    def test_retrieve_usuario(self):
        response = self.client.get(f"/api/usuarios/{self.instructor.id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "docente@sena.edu.co")

    def test_create_usuario(self):
        payload = {
            "email": "nuevo@sena.edu.co",
            "username": "nuevo",
            "password": "password123",
            "rol": "instructor",            "first_name": "Ana",
            "last_name": "Gómez",
        }
        response = self.client.post("/api/usuarios/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Usuario.objects.filter(email="nuevo@sena.edu.co").exists())

    def test_update_usuario(self):
        payload = {"telefono": "3000000000"}
        response = self.client.patch(
            f"/api/usuarios/{self.instructor.id}/", payload, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.instructor.refresh_from_db()
        self.assertEqual(self.instructor.telefono, "3000000000")

    def test_delete_usuario(self):
        response = self.client.delete(f"/api/usuarios/{self.instructor.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Usuario.objects.filter(id=self.instructor.id).exists())

    def test_404_usuario_inexistente(self):
        response = self.client.get("/api/usuarios/99999/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_auth_required(self):
        self.client.credentials()
        response = self.client.get("/api/usuarios/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
