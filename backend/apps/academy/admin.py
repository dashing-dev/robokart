from django.contrib import admin
from django.utils.html import format_html

from .models import Program, ProgramCategory


@admin.register(ProgramCategory)
class ProgramCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Program)
class ProgramAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "duration", "status_badge", "enrollment_cta", "is_demo", "updated_at")
    list_filter = ("status", "category", "enrollment_cta", "is_demo")
    search_fields = ("title", "summary", "slug")
    prepopulated_fields = {"slug": ("title",)}
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (None, {"fields": ("title", "slug", "category", "status", "is_demo")}),
        ("Content", {"fields": ("summary", "description", "learning_outcomes", "cover_image", "cover_image_alt")}),
        ("Audience and format", {"fields": ("audience", "duration", "delivery_modes")}),
        ("Enrollment", {"fields": ("enrollment_cta", "fee")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )
    actions = ["publish", "unpublish", "archive"]

    @admin.display(description="Status", ordering="status")
    def status_badge(self, obj):
        colours = {"published": "#1a7f37", "draft": "#9a6700", "archived": "#6e7781"}
        return format_html('<b style="color:{}">{}</b>', colours.get(obj.status, "#000"), obj.get_status_display())

    @admin.action(description="Publish selected programs")
    def publish(self, request, queryset):
        queryset.update(status=Program.Status.PUBLISHED)

    @admin.action(description="Move selected programs to draft")
    def unpublish(self, request, queryset):
        queryset.update(status=Program.Status.DRAFT)

    @admin.action(description="Archive selected programs")
    def archive(self, request, queryset):
        queryset.update(status=Program.Status.ARCHIVED)


# ---------------------------------------------------------------------------
# Milestone 2 admin: student and class management
# ---------------------------------------------------------------------------
from django.contrib import messages  # noqa: E402
from django.db.models import Count, Q  # noqa: E402

from apps.audit.services import record as audit  # noqa: E402
from apps.common.exceptions import ApiValidationError  # noqa: E402

from . import services  # noqa: E402
from .models import (  # noqa: E402
    Assessment, AttendanceRecord, AttendanceSession, Batch, BatchInstructor, CompletionRecord, Enrollment,
    GuardianContact, StudentProfile, StudentProject,
)
from .permissions import is_manager  # noqa: E402


def _assigned_batch_ids(user):
    return BatchInstructor.objects.filter(instructor=user).values("batch_id")


def _error_text(exc):
    detail = exc.detail
    flat = []
    for v in (detail.values() if isinstance(detail, dict) else [detail]):
        flat += [str(i) for i in (v if isinstance(v, (list, tuple)) else [v])]
    return " ".join(flat)


class GuardianInline(admin.TabularInline):
    model = GuardianContact
    extra = 0


class StudentEnrollmentInline(admin.TabularInline):
    model = Enrollment
    extra = 0
    fields = ("program", "batch", "status", "enrolled_at")
    readonly_fields = ("program", "batch", "status", "enrolled_at")
    can_delete = False
    show_change_link = True

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = ("full_name", "institution", "level", "phone", "is_minor", "is_active", "linked_login")
    list_filter = ("is_active", "is_minor", "level")
    search_fields = ("full_name", "email", "phone", "institution")
    raw_id_fields = ("user",)
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        ("Student", {"fields": ("full_name", "email", "phone", "institution", "level", "is_minor", "is_active")}),
        ("Login", {"fields": ("user",), "description": "Optional. Link a login so the student can use the website."}),
        ("Internal", {"fields": ("admin_notes",)}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )
    inlines = [GuardianInline, StudentEnrollmentInline]
    actions = ["deactivate"]

    @admin.display(boolean=True, description="Has login")
    def linked_login(self, obj):
        return obj.user_id is not None

    @admin.action(description="Deactivate selected students")
    def deactivate(self, request, queryset):
        n = queryset.update(is_active=False)
        audit("student.bulk_deactivated", actor=request.user, changes={"count": n}, request=request)

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        if "user" in form.changed_data and obj.user_id:
            from apps.accounts.constants import STUDENT
            from apps.accounts.services import assign_role

            assign_role(obj.user, STUDENT, granted_by=request.user)


class BatchInstructorInline(admin.TabularInline):
    model = BatchInstructor
    extra = 0
    raw_id_fields = ("instructor",)

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == "instructor":
            from apps.accounts.models import User

            kwargs["queryset"] = User.objects.filter(user_roles__role__code="instructor", is_active=True)
        return super().formfield_for_foreignkey(db_field, request, **kwargs)


@admin.register(Batch)
class BatchAdmin(admin.ModelAdmin):
    list_display = ("name", "program", "start_date", "end_date", "status", "seats", "instructor_names")
    list_filter = ("status", "program")
    search_fields = ("name", "program__title")
    date_hierarchy = "start_date"
    inlines = [BatchInstructorInline]
    actions = ["open_batch", "mark_running", "mark_completed"]

    def get_queryset(self, request):
        qs = super().get_queryset(request).select_related("program").prefetch_related("instructors").annotate(
            _taken=Count("enrollments", filter=Q(enrollments__status__in=Enrollment.OPEN_STATUSES))
        )
        if not is_manager(request.user):
            qs = qs.filter(pk__in=_assigned_batch_ids(request.user))
        return qs

    @admin.display(description="Seats")
    def seats(self, obj):
        return f"{obj._taken}/{obj.capacity}" if obj.capacity else f"{obj._taken}/-"

    @admin.display(description="Instructors")
    def instructor_names(self, obj):
        return ", ".join(u.name or u.email for u in obj.instructors.all()) or "-"

    def _set(self, request, queryset, status):
        queryset.update(status=status)
        audit("batch.bulk_status", actor=request.user, changes={"status": status, "count": queryset.count()}, request=request)

    @admin.action(description="Open for enrollment")
    def open_batch(self, request, queryset):
        self._set(request, queryset, Batch.Status.OPEN)

    @admin.action(description="Mark as running")
    def mark_running(self, request, queryset):
        self._set(request, queryset, Batch.Status.RUNNING)

    @admin.action(description="Mark as completed")
    def mark_completed(self, request, queryset):
        self._set(request, queryset, Batch.Status.COMPLETED)


class CompletionInline(admin.StackedInline):
    model = CompletionRecord
    extra = 0
    can_delete = False
    readonly_fields = ("completed_on", "grade", "remarks", "recorded_by", "recorded_at")

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ("student", "program", "batch", "status", "enrolled_at")
    list_filter = ("status", "program", "batch")
    search_fields = ("student__full_name", "program__title")
    raw_id_fields = ("student",)
    readonly_fields = ("enrolled_at", "completed_at")
    inlines = [CompletionInline]
    actions = ["activate", "withdraw", "complete", "issue_certificates"]

    def get_readonly_fields(self, request, obj=None):
        # Status changes go through the actions (which enforce the transition rules and audit them).
        ro = list(super().get_readonly_fields(request, obj))
        if obj is not None:
            ro += ["status", "student", "program"]
        return ro

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        audit("enrollment.changed" if change else "enrollment.created", actor=request.user, target=obj,
              changes={"fields": form.changed_data}, request=request)

    def _each(self, request, queryset, fn, label):
        done = 0
        for enrollment in queryset:
            try:
                fn(enrollment)
                done += 1
            except ApiValidationError as exc:
                self.message_user(request, f"{enrollment}: {_error_text(exc)}", level=messages.ERROR)
        if done:
            self.message_user(request, f"{done} enrollment(s) {label}.", level=messages.SUCCESS)

    @admin.action(description="Activate selected (pending -> active)")
    def activate(self, request, queryset):
        self._each(request, queryset, lambda e: services.change_enrollment_status(e, Enrollment.Status.ACTIVE, actor=request.user), "activated")

    @admin.action(description="Withdraw selected")
    def withdraw(self, request, queryset):
        self._each(request, queryset, lambda e: services.change_enrollment_status(e, Enrollment.Status.WITHDRAWN, actor=request.user), "withdrawn")

    @admin.action(description="Issue certificates for selected completed enrollments")
    def issue_certificates(self, request, queryset):
        from apps.certificates.services import issue_certificate

        if not request.user.has_perm("certificates.add_certificate"):
            self.message_user(request, "You do not have permission to issue certificates.", level=messages.ERROR)
            return
        self._each(request, queryset, lambda e: issue_certificate(e, actor=request.user), "issued a certificate")

    @admin.action(description="Mark selected as completed (today)")
    def complete(self, request, queryset):
        self._each(request, queryset, lambda e: services.complete_enrollment(e, actor=request.user), "completed")


class AttendanceRecordInline(admin.TabularInline):
    model = AttendanceRecord
    extra = 0
    fields = ("enrollment", "status", "note")

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == "enrollment":
            session = getattr(request, "_session_obj", None)
            kwargs["queryset"] = (
                Enrollment.objects.filter(
                    batch=session.batch, status__in=[Enrollment.Status.ACTIVE, Enrollment.Status.COMPLETED]
                ).select_related("student")
                if session else Enrollment.objects.none()
            )
        return super().formfield_for_foreignkey(db_field, request, **kwargs)


@admin.register(AttendanceSession)
class AttendanceSessionAdmin(admin.ModelAdmin):
    list_display = ("batch", "date", "topic", "present_count")
    list_filter = ("batch",)
    date_hierarchy = "date"
    readonly_fields = ("created_by",)
    inlines = [AttendanceRecordInline]

    def get_queryset(self, request):
        qs = super().get_queryset(request).select_related("batch__program")
        if not is_manager(request.user):
            qs = qs.filter(batch__in=_assigned_batch_ids(request.user))
        return qs

    def get_form(self, request, obj=None, **kwargs):
        request._session_obj = obj
        return super().get_form(request, obj, **kwargs)

    def get_formsets_with_inlines(self, request, obj=None):
        request._session_obj = obj
        return super().get_formsets_with_inlines(request, obj)

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == "batch" and not is_manager(request.user):
            kwargs["queryset"] = Batch.objects.filter(pk__in=_assigned_batch_ids(request.user))
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    def save_model(self, request, obj, form, change):
        if not change:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for obj in formset.deleted_objects:
            obj.delete()
        for obj in instances:
            if isinstance(obj, AttendanceRecord):
                obj.marked_by = request.user
            obj.save()
        formset.save_m2m()

    @admin.display(description="Present")
    def present_count(self, obj):
        return obj.records.filter(status="present").count()


@admin.register(Assessment)
class AssessmentAdmin(admin.ModelAdmin):
    list_display = ("title", "enrollment", "kind", "score", "max_score", "assessed_on")
    list_filter = ("kind",)
    search_fields = ("title", "enrollment__student__full_name")
    readonly_fields = ("assessed_by",)

    def get_queryset(self, request):
        qs = super().get_queryset(request).select_related("enrollment__student")
        if not is_manager(request.user):
            qs = qs.filter(enrollment__batch__in=_assigned_batch_ids(request.user))
        return qs

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == "enrollment" and not is_manager(request.user):
            kwargs["queryset"] = Enrollment.objects.filter(batch__in=_assigned_batch_ids(request.user))
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    def save_model(self, request, obj, form, change):
        obj.assessed_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(StudentProject)
class StudentProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "student", "created_at")
    search_fields = ("title", "student__full_name")
    raw_id_fields = ("student", "enrollment")
