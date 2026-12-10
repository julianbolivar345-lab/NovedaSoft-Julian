from rest_framework import serializers
from django.db import transaction
from django.utils import timezone
from apps.comun.notificaciones import (
    notificar_creacion_novedad,
    notificar_autorizacion_pendiente,
    notificar_cambio_estado_novedad,
    notificar_decision_autorizacion,
)
from .models import (
    ReporteNovedad, EvidenciaNovedad, HistorialNovedad,
    Diagnostico, Autorizacion, Mantenimiento,
)


class ReporteNovedadSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReporteNovedad
        fields = [
            "id", "radicado", "instructor", "ambiente", "equipo", "ficha",
            "categoria", "placa_serial", "elemento_afectado", "nivel_impacto",
            "estado", "descripcion", "resolucion_texto", "fecha_reporte",
            "fecha_resolucion",
        ]
        read_only_fields = ["id", "radicado", "fecha_reporte"]
        extra_kwargs = {"instructor": {"required": False}}

    def _generar_radicado(self):
        año = timezone.now().year
        ultimo = (
            ReporteNovedad.objects
            .filter(radicado__startswith=f"NOV-{año}-")
            .order_by("-radicado")
            .first()
        )
        if ultimo and ultimo.radicado:
            try:
                ultimo_numero = int(ultimo.radicado.split("-")[-1])
            except (ValueError, IndexError):
                ultimo_numero = 0
        else:
            ultimo_numero = 0
        return f"NOV-{año}-{ultimo_numero + 1:04d}"

    def _validar_equipo_ambiente(self, ambiente, equipo):
        if equipo is None:
            return
        if ambiente is None:
            raise serializers.ValidationError({
                "ambiente": "Se debe especificar un ambiente cuando se asigna un equipo."
            })
        if equipo.ambiente_id and equipo.ambiente_id != ambiente.id:
            raise serializers.ValidationError({
                "equipo": "El equipo no pertenece al ambiente especificado."
            })

    def _validar_transicion_estado(self, estado_anterior, estado_nuevo):
        transiciones_validas = {
            ReporteNovedad.EstadoReporte.REPORTADO: [
                ReporteNovedad.EstadoReporte.EN_PROCESO,
                ReporteNovedad.EstadoReporte.CERRADO,
            ],
            ReporteNovedad.EstadoReporte.EN_PROCESO: [
                ReporteNovedad.EstadoReporte.RESUELTO,
                ReporteNovedad.EstadoReporte.CERRADO,
            ],
            ReporteNovedad.EstadoReporte.RESUELTO: [
                ReporteNovedad.EstadoReporte.CERRADO,
            ],
            ReporteNovedad.EstadoReporte.CERRADO: [],
        }
        permitidas = transiciones_validas.get(estado_anterior, [])
        if estado_nuevo not in permitidas:
            raise serializers.ValidationError({
                "estado": f"No se puede pasar de '{estado_anterior}' a '{estado_nuevo}'."
            })

    def _validar_coherencia_estado(self, estado, resolucion_texto, fecha_resolucion):
        if estado == ReporteNovedad.EstadoReporte.RESUELTO:
            if not resolucion_texto:
                raise serializers.ValidationError({
                    "resolucion_texto": "Es obligatorio al marcar como resuelto."
                })
            if not fecha_resolucion:
                raise serializers.ValidationError({
                    "fecha_resolucion": "Es obligatoria al marcar como resuelto."
                })
        if estado == ReporteNovedad.EstadoReporte.CERRADO:
            if resolucion_texto and not fecha_resolucion:
                raise serializers.ValidationError({
                    "fecha_resolucion": "Es obligatoria al cerrar con resolución."
                })

    def _puede_cambiar_estado(self, usuario, estado_nuevo):
        roles_coordinacion = {
            "coordinadora", "admin_edificio",
        }
        es_coordinacion = getattr(usuario, "rol", "") in roles_coordinacion
        if estado_nuevo in (
            ReporteNovedad.EstadoReporte.RESUELTO,
            ReporteNovedad.EstadoReporte.CERRADO,
        ) and not es_coordinacion:
            raise serializers.ValidationError({
                "estado": "Solo coordinación puede resolver o cerrar una novedad."
            })

    def validate(self, attrs):
        request = self.context.get("request")
        usuario = getattr(request, "user", None) if request else None

        ambiente = attrs.get("ambiente", getattr(self.instance, "ambiente", None))
        equipo = attrs.get("equipo", getattr(self.instance, "equipo", None))
        self._validar_equipo_ambiente(ambiente, equipo)

        estado_nuevo = attrs.get("estado")
        if estado_nuevo is not None and self.instance is not None:
            estado_anterior = self.instance.estado
            if estado_nuevo != estado_anterior:
                self._validar_transicion_estado(estado_anterior, estado_nuevo)
                self._puede_cambiar_estado(usuario, estado_nuevo)

        resolucion_texto = attrs.get("resolucion_texto", getattr(self.instance, "resolucion_texto", "") or "")
        fecha_resolucion = attrs.get("fecha_resolucion", getattr(self.instance, "fecha_resolucion", None))
        estado_para_validar = estado_nuevo if estado_nuevo is not None else getattr(self.instance, "estado", None)
        if estado_para_validar:
            self._validar_coherencia_estado(estado_para_validar, resolucion_texto, fecha_resolucion)

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        request = self.context.get("request")
        usuario = getattr(request, "user", None) if request else None

        if usuario and not validated_data.get("instructor"):
            validated_data["instructor"] = usuario

        if not validated_data.get("radicado"):
            validated_data["radicado"] = self._generar_radicado()

        estado_inicial = validated_data.get("estado") or ReporteNovedad.EstadoReporte.REPORTADO
        novedad = super().create(validated_data)

        HistorialNovedad.objects.create(
            novedad=novedad,
            usuario=usuario,
            estado_anterior="",
            estado_nuevo=novedad.estado,
            comentario="Creación de novedad",
        )

        if novedad.nivel_impacto in (
            ReporteNovedad.NivelImpacto.ALTO,
            ReporteNovedad.NivelImpacto.CRITICO,
        ):
            Autorizacion.objects.create(
                novedad=novedad,
                aprobador=usuario,
                estado=Autorizacion.EstadoAutorizacion.PENDIENTE,
                comentario="Autorización requerida por nivel de impacto",
            )
            notificar_autorizacion_pendiente(
                Autorizacion.objects.filter(novedad=novedad).first(),
                novedad,
                usuario,
            )

        notificar_creacion_novedad(novedad, usuario)

        return novedad

    @transaction.atomic
    def update(self, instance, validated_data):
        request = self.context.get("request")
        usuario = getattr(request, "user", None) if request else None

        estado_anterior = instance.estado
        estado_nuevo = validated_data.get("estado", estado_anterior)

        novedad = super().update(instance, validated_data)

        if estado_nuevo != estado_anterior:
            HistorialNovedad.objects.create(
                novedad=novedad,
                usuario=usuario,
                estado_anterior=estado_anterior,
                estado_nuevo=novedad.estado,
                comentario=validated_data.get("resolucion_texto", ""),
            )
            notificar_cambio_estado_novedad(
                novedad,
                estado_anterior,
                novedad.estado,
                usuario,
            )

        if estado_nuevo == ReporteNovedad.EstadoReporte.CERRADO:
            autorizacion = (
                Autorizacion.objects
                .filter(novedad=novedad)
                .exclude(estado=Autorizacion.EstadoAutorizacion.RECHAZADA)
                .first()
            )
            if autorizacion and autorizacion.estado != Autorizacion.EstadoAutorizacion.APROBADA:
                raise serializers.ValidationError({
                    "estado": "No se puede cerrar una novedad con autorización pendiente o rechazada."
                })

        return novedad


class EvidenciaNovedadSerializer(serializers.ModelSerializer):
    class Meta:
        model = EvidenciaNovedad
        fields = ["id", "novedad", "archivo", "subido_en"]


class HistorialNovedadSerializer(serializers.ModelSerializer):
    class Meta:
        model = HistorialNovedad
        fields = [
            "id", "novedad", "usuario", "estado_anterior", "estado_nuevo",
            "comentario", "fecha_cambio",
        ]
        read_only_fields = ["id", "fecha_cambio"]


class DiagnosticoSerializer(serializers.ModelSerializer):
    novedad_radicado = serializers.ReadOnlyField(source="novedad.radicado")
    tecnico_email = serializers.ReadOnlyField(source="tecnico.email")
    tecnico_nombre = serializers.SerializerMethodField()

    class Meta:
        model = Diagnostico
        fields = [
            "id", "novedad", "novedad_radicado", "tecnico", "tecnico_email", "tecnico_nombre",
            "hallazgos", "sla_restante",
            "fecha_diagnostico",
        ]
        read_only_fields = ["id", "fecha_diagnostico"]
        extra_kwargs = {"tecnico": {"required": False}}

    def get_tecnico_nombre(self, obj):
        if obj.tecnico:
            nombre = f"{obj.tecnico.first_name or ''} {obj.tecnico.last_name or ''}".strip()
            return nombre or obj.tecnico.email
        return ""

    def create(self, validated_data):
        request = self.context.get("request")
        usuario = getattr(request, "user", None) if request else None
        if usuario and not validated_data.get("tecnico"):
            validated_data["tecnico"] = usuario
        return super().create(validated_data)


class AutorizacionSerializer(serializers.ModelSerializer):
    novedad_radicado = serializers.ReadOnlyField(source="novedad.radicado")

    class Meta:
        model = Autorizacion
        fields = [
            "id", "novedad", "novedad_radicado", "aprobador", "estado", "comentario",
            "fecha_decision",
        ]

    def validate_estado(self, value):
        request = self.context.get("request")
        usuario = getattr(request, "user", None) if request else None
        roles_coordinacion = {"coordinadora", "admin_edificio"}
        if value in (Autorizacion.EstadoAutorizacion.APROBADA, Autorizacion.EstadoAutorizacion.RECHAZADA):
            if not usuario or getattr(usuario, "rol", "") not in roles_coordinacion:
                raise serializers.ValidationError("Solo coordinación puede aprobar o rechazar.")
        return value

    def update(self, instance, validated_data):
        estado_anterior = instance.estado
        autorizacion = super().update(instance, validated_data)
        if autorizacion.estado != estado_anterior:
            autorizacion.fecha_decision = timezone.now()
            autorizacion.save(update_fields=["fecha_decision"])
            notificar_decision_autorizacion(
                autorizacion,
                estado_anterior,
                autorizacion.estado,
                self.context.get("request").user if self.context.get("request") else None,
            )
        return autorizacion


class MantenimientoSerializer(serializers.ModelSerializer):
    novedad_radicado = serializers.ReadOnlyField(source="novedad.radicado")
    responsable_email = serializers.ReadOnlyField(source="responsable.email")
    responsable_nombre = serializers.SerializerMethodField()

    class Meta:
        model = Mantenimiento
        fields = [
            "id", "novedad", "novedad_radicado", "responsable", "responsable_email", "responsable_nombre",
            "tipo", "accion_realizada",
            "repuestos_utilizados", "fecha_inicio", "fecha_cierre",
        ]

    def get_responsable_nombre(self, obj):
        if obj.responsable:
            nombre = f"{obj.responsable.first_name or ''} {obj.responsable.last_name or ''}".strip()
            return nombre or obj.responsable.email
        return ""
