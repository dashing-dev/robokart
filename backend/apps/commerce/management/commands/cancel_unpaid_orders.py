from django.core.management.base import BaseCommand

from apps.commerce.services import cancel_unpaid_orders


class Command(BaseCommand):
    help = "Cancel pending orders that stayed unpaid past the timeout and release their stock. Run from cron (hourly)."

    def add_arguments(self, parser):
        parser.add_argument("--hours", type=int, default=None, help="Override UNPAID_ORDER_TIMEOUT_HOURS")

    def handle(self, *args, **options):
        n = cancel_unpaid_orders(older_than_hours=options["hours"])
        self.stdout.write(f"Cancelled {n} unpaid order(s).")
