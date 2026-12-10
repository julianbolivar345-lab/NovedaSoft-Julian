from django.apps import AppConfig


class ComunConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.comun"
    verbose_name = "Común"

    def ready(self):
        import apps.comun.signals  # noqa: F401
        apps.comun.signals.conectar_senales_auditoria()
