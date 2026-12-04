from django.contrib import admin, messages
from django.utils.html import format_html

from apps.audit.services import record as audit

from . import services
from .models import StaffProfile


@admin.register(StaffProfile)
class StaffProfileAdmin(admin.ModelAdmin):
    list_display = ("staff_id", "full_name", "designation", "status_badge", "public_verification_enabled", "photo_approved")
    list_filter = ("status", "public_verification_enabled", "photo_approved")
    search_fields = ("full_name", "staff_id", "designation")
    raw_id_fields = ("user",)
    readonly_fields = ("staff_id", "verification_code", "verification_link", "created_at", "updated_at")
    fieldsets = (
        ("Identity", {"fields": ("staff_id", "full_name", "designation", "organization", "status")}),
        ("Public verification", {"fields": ("public_verification_enabled", "verification_link", "verification_code",
                                            "public_photo", "photo_approved"),
                                 "description": "Only name, designation, organization, status and an approved photo are ever shown publicly."}),
        ("Private (never public)", {"fields": ("start_date", "end_date", "work_email", "phone", "internal_notes", "user")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )
    actions = ["deactivate", "mark_former", "regenerate_codes"]

    @admin.display(description="Status", ordering="status")
    def status_badge(self, obj):
        colour = {"active": "#1a7f37", "inactive": "#9a6700", "former": "#6e7781"}[obj.status]
        return format_html('<b style="color:{}">{}</b>', colour, obj.get_status_display())

    @admin.display(description="Public verification link")
    def verification_link(self, obj):
        return format_html('<a href="{0}" target="_blank" rel="noopener">{0}</a>', obj.verification_url) if obj.pk else "-"

    def has_delete_permission(self, request, obj=None):
        return False  # use status instead; history matters

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        audit("staff.updated" if change else "staff.created", actor=request.user, target=obj,
              changes={"fields": form.changed_data}, request=request)
        if change and "status" in form.changed_data:
            audit("staff.status_changed", actor=request.user, target=obj,
                  changes={"staff_id": obj.staff_id, "to": obj.status}, request=request)

    @admin.action(description="Mark selected as inactive")
    def deactivate(self, request, queryset):
        for s in queryset:
            services.set_status(s, StaffProfile.Status.INACTIVE, actor=request.user)

    @admin.action(description="Mark selected as former employees")
    def mark_former(self, request, queryset):
        for s in queryset:
            services.set_status(s, StaffProfile.Status.FORMER, actor=request.user)

    @admin.action(description="Regenerate verification codes (invalidates old links and QR codes)")
    def regenerate_codes(self, request, queryset):
        for s in queryset:
            services.regenerate_code(s, actor=request.user)
        self.message_user(request, f"{queryset.count()} code(s) regenerated.", level=messages.WARNING)
