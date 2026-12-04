from django.core.management.base import BaseCommand

from apps.content.models import SiteSettings


class Command(BaseCommand):
    help = "Create the SiteSettings singleton with the contact details given in the build brief (idempotent)."

    def handle(self, *args, **options):
        obj, created = SiteSettings.objects.get_or_create(
            pk=1,
            defaults={
                "name": "Robokart Innovation Academy",
                "phone": "9843405616",
                "email": "robokartedu@gmail.com",
                "address": "Imadol, Lalitpur, Nepal",
                "instagram_url": "https://www.instagram.com/robokartedu",
                "facebook_url": "https://www.facebook.com/robokartedu",
            },
        )
        self.stdout.write("Created site settings." if created else "Site settings already exist; left unchanged.")
