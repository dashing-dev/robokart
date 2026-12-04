from django.apps import AppConfig
from django.db.models.signals import post_migrate


class AccountsConfig(AppConfig):
    name = "apps.accounts"
    label = "accounts"

    def ready(self):
        from . import signals  # noqa: F401
        from .bootstrap import bootstrap_roles

        post_migrate.connect(bootstrap_roles, sender=self, dispatch_uid="accounts_bootstrap_roles")
