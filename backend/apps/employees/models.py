import secrets

from django.conf import settings
from django.db import models, transaction

from apps.common.validators import RandomUploadTo, validate_image_upload


def new_verification_code():
    return secrets.token_urlsafe(16)


class StaffIdCounter(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1)
    last_number = models.PositiveIntegerField(default=0)


class StaffProfile(models.Model):
    """Employee record. The public verification page shows only a small, explicit subset (see views)."""

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        INACTIVE = "inactive", "Inactive / on leave"
        FORMER = "former", "Former employee"

    user = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
                                related_name="staff_profile")
    staff_id = models.CharField(max_length=20, unique=True, editable=False, blank=True,
                                help_text="Internal identifier, generated automatically (RK-0001...). Not used for public lookup.")
    verification_code = models.CharField(max_length=64, unique=True, default=new_verification_code, editable=False)

    # Public (when verification is enabled)
    full_name = models.CharField(max_length=150)
    designation = models.CharField(max_length=150)
    organization = models.CharField(max_length=150, default="Robokart Innovation Academy")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    public_photo = models.ImageField(upload_to=RandomUploadTo("staff"), null=True, blank=True,
                                     validators=[validate_image_upload])
    photo_approved = models.BooleanField(default=False, help_text="Tick only with the employee's consent to show the photo publicly.")
    public_verification_enabled = models.BooleanField(default=True)

    # Private (never in public responses)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    work_email = models.EmailField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    internal_notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["full_name"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(end_date__isnull=True) | models.Q(start_date__isnull=True)
                | models.Q(end_date__gte=models.F("start_date")),
                name="employees_dates_ordered",
            )
        ]

    def __str__(self):
        return f"{self.full_name} ({self.staff_id or 'new'})"

    @property
    def verification_url(self):
        return f"{settings.FRONTEND_BASE_URL.rstrip('/')}/verify/employee?code={self.verification_code}"

    def save(self, *args, **kwargs):
        if not self.staff_id:
            with transaction.atomic():
                counter, _ = StaffIdCounter.objects.select_for_update().get_or_create(pk=1)
                counter.last_number += 1
                counter.save(update_fields=["last_number"])
                self.staff_id = f"RK-{counter.last_number:04d}"
                return super().save(*args, **kwargs)
        return super().save(*args, **kwargs)
