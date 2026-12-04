from django import forms
from django.contrib import admin, messages
from django.utils.html import format_html

from apps.common.exceptions import ApiValidationError

from . import services
from .models import Certificate, CertificateVerificationLog


class CertificateForm(forms.ModelForm):
    class Meta:
        model = Certificate
        fields = ["status", "revocation_reason", "show_grade"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance.pk:
            self.fields["status"].choices = [
                (Certificate.Status.VALID, "Valid"),
                (Certificate.Status.REVOKED, "Revoke this certificate"),
            ]

    def clean(self):
        data = super().clean()
        if data.get("status") == Certificate.Status.REVOKED and self.instance.status == Certificate.Status.VALID:
            if not (data.get("revocation_reason") or "").strip():
                self.add_error("revocation_reason", "A reason is required to revoke a certificate.")
        return data


@admin.register(Certificate)
class CertificateAdmin(admin.ModelAdmin):
    """Certificates are issued from Enrollments (action) and changed only through the service layer."""

    form = CertificateForm
    list_display = ("certificate_number", "recipient_name", "program_name", "issue_date", "status_badge")
    list_filter = ("status", "issue_date")
    search_fields = ("certificate_number", "recipient_name", "program_name", "verification_code")
    date_hierarchy = "issue_date"
    actions = ["reissue"]
    fieldsets = (
        ("Certificate", {"fields": ("certificate_number", "recipient_name", "program_name", "duration", "completion_date",
                                    "grade", "show_grade", "issuer", "issue_date")}),
        ("Verification", {"fields": ("verification_link", "verification_code")}),
        ("Status", {"fields": ("status", "revocation_reason", "revoked_by", "revoked_at", "superseded_by")}),
        ("Issued", {"fields": ("enrollment", "issued_by", "issued_at")}),
    )

    def get_readonly_fields(self, request, obj=None):
        always = ["certificate_number", "recipient_name", "program_name", "duration", "completion_date", "grade",
                  "issuer", "issue_date", "verification_link", "verification_code", "revoked_by", "revoked_at",
                  "superseded_by", "enrollment", "issued_by", "issued_at"]
        if obj is not None and obj.status != Certificate.Status.VALID:
            always += ["status", "revocation_reason", "show_grade"]
        return always

    def has_add_permission(self, request):
        return False  # issue from Enrollments

    def has_delete_permission(self, request, obj=None):
        return False  # certificates are never deleted; revoke instead

    @admin.display(description="Status", ordering="status")
    def status_badge(self, obj):
        colour = {"valid": "#1a7f37", "revoked": "#cf222e", "superseded": "#6e7781"}[obj.status]
        return format_html('<b style="color:{}">{}</b>', colour, obj.get_status_display())

    @admin.display(description="Public verification link")
    def verification_link(self, obj):
        return format_html('<a href="{0}" target="_blank" rel="noopener">{0}</a>', obj.verification_url) if obj.pk else "-"

    def save_model(self, request, obj, form, change):
        original = Certificate.objects.get(pk=obj.pk)
        if original.status == Certificate.Status.VALID and form.cleaned_data.get("status") == Certificate.Status.REVOKED:
            try:
                services.revoke_certificate(original, reason=form.cleaned_data["revocation_reason"], actor=request.user)
            except ApiValidationError as exc:
                self.message_user(request, str(exc.detail), level=messages.ERROR)
            return
        if "show_grade" in form.changed_data and original.status == Certificate.Status.VALID:
            original.show_grade = form.cleaned_data["show_grade"]
            original.save(update_fields=["show_grade"])

    @admin.action(description="Reissue selected (replaces the old certificate; old code shows as superseded)")
    def reissue(self, request, queryset):
        for cert in queryset:
            try:
                new = services.reissue_certificate(cert, actor=request.user)
                self.message_user(request, f"{cert.certificate_number} replaced by {new.certificate_number}.", level=messages.SUCCESS)
            except ApiValidationError as exc:
                self.message_user(request, f"{cert.certificate_number}: {exc.detail}", level=messages.ERROR)


@admin.register(CertificateVerificationLog)
class VerificationLogAdmin(admin.ModelAdmin):
    list_display = ("created_at", "result", "certificate", "code_hint")
    list_filter = ("result",)
    date_hierarchy = "created_at"
    readonly_fields = [f.name for f in CertificateVerificationLog._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
