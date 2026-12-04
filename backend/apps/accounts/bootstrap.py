"""post_migrate: create Roles, matching Groups and Django-Admin model permissions."""
from django.apps import apps as django_apps
from django.contrib.auth.management import create_permissions
from django.contrib.auth.models import Group, Permission

from .constants import ROLE_CHOICES, ROLE_MODEL_PERMISSIONS


def bootstrap_roles(sender, using="default", **kwargs):
    from .models import Role

    # Permissions are created lazily per app in their own post_migrate; make sure all exist first.
    for app_config in django_apps.get_app_configs():
        if app_config.models_module is not None:
            create_permissions(app_config, verbosity=0, using=using)

    for code, name in ROLE_CHOICES:
        Role.objects.using(using).get_or_create(code=code, defaults={"name": name})
        Group.objects.using(using).get_or_create(name=code)

    for code, models_map in ROLE_MODEL_PERMISSIONS.items():
        group = Group.objects.using(using).get(name=code)
        perms = []
        for label, actions in models_map.items():
            app_label, model = label.split(".")
            codenames = [f"{a}_{model}" for a in actions]
            perms += list(
                Permission.objects.using(using).filter(
                    content_type__app_label=app_label, codename__in=codenames
                )
            )
        group.permissions.set(perms)
