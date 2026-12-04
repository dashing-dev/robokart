"""Development-only demo data. Every record is flagged is_demo and titled [DEMO]."""
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.academy.models import Program, ProgramCategory
from apps.commerce import inventory
from apps.commerce.models import Category, Product, ProductVariant, StockMovement


class Command(BaseCommand):
    help = "Seed clearly-marked demo data (idempotent). Refuses to run when DEBUG is off unless --force."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true")

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            raise CommandError("Refusing to seed demo data outside DEBUG. Use --force if you really mean it.")

        cat, _ = ProgramCategory.objects.get_or_create(
            slug="robotics-engineering", defaults={"name": "Robotics & Engineering"}
        )
        Program.objects.get_or_create(
            slug="demo-robotics-embedded-systems",
            defaults={
                "title": "[DEMO] Robotics and Embedded Systems",
                "summary": "Demo program. Replace with real course details.",
                "description": "Demo record created by seed_demo. Not a real Robokart course.",
                "category": cat,
                "audience": ["Grade 8-10"],
                "duration": "3 months",
                "delivery_modes": ["in_person"],
                "status": Program.Status.PUBLISHED,
                "is_demo": True,
            },
        )
        shop_cat, _ = Category.objects.get_or_create(slug="demo-electronics", defaults={"name": "[DEMO] Electronics"})
        product, created = Product.objects.get_or_create(
            slug="demo-esp32-board",
            defaults={"name": "[DEMO] ESP32 Development Board", "category": shop_cat, "status": Product.Status.PUBLISHED,
                      "short_description": "Demo product. Not a real listing.", "is_demo": True},
        )
        if created:
            from decimal import Decimal

            variant = ProductVariant.objects.create(product=product, sku="DEMO-ESP32", price=Decimal("650.00"), is_default=True)
            inventory.apply_movement(variant.pk, 25, StockMovement.Kind.RECEIPT, reason="Demo seed")
        self.stdout.write("Demo data ready (programs and one shop product).")
