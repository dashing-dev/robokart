from django.core.exceptions import ValidationError
from django.db import models

from apps.common.validators import RandomUploadTo, validate_image_upload

DELIVERY_MODES = ("in_person", "online", "hybrid")


def validate_delivery_modes(value):
    if not isinstance(value, list) or any(v not in DELIVERY_MODES for v in value):
        raise ValidationError("Delivery modes must be a list containing only: %s." % ", ".join(DELIVERY_MODES))


def validate_string_list(value):
    if not isinstance(value, list) or any(not isinstance(v, str) or not v.strip() for v in value):
        raise ValidationError("Enter a list of non-empty text values.")


class ProgramCategory(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)

    class Meta:
        verbose_name_plural = "program categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Program(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"
        ARCHIVED = "archived", "Archived"

    class EnrollmentCta(models.TextChoices):
        INQUIRY = "inquiry", "Enquire (inquiry form)"
        ENROLL = "enroll", "Enroll online"

    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    summary = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    category = models.ForeignKey(ProgramCategory, null=True, blank=True, on_delete=models.SET_NULL, related_name="programs")
    audience = models.JSONField(default=list, blank=True, validators=[validate_string_list],
                                help_text='List, e.g. ["Grade 8-10", "Undergraduate"].')
    duration = models.CharField(max_length=80, blank=True, help_text='Display text, e.g. "3 months".')
    delivery_modes = models.JSONField(default=list, blank=True, validators=[validate_delivery_modes],
                                      help_text="Any of: in_person, online, hybrid.")
    learning_outcomes = models.JSONField(default=list, blank=True, validators=[validate_string_list])
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True)
    enrollment_cta = models.CharField(max_length=10, choices=EnrollmentCta.choices, default=EnrollmentCta.INQUIRY)
    fee = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True,
        help_text="Leave blank unless the fee is confirmed; the website then shows 'Enquire'.",
    )
    cover_image = models.ImageField(upload_to=RandomUploadTo("programs"), null=True, blank=True,
                                    validators=[validate_image_upload])
    cover_image_alt = models.CharField(max_length=200, blank=True)
    is_demo = models.BooleanField(default=False, help_text="Demo/sample record - never real course data.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["title"]
        constraints = [models.CheckConstraint(condition=models.Q(fee__isnull=True) | models.Q(fee__gte=0),
                                              name="academy_program_fee_non_negative")]
        indexes = [models.Index(fields=["status", "title"])]

    def __str__(self):
        return self.title


# ---------------------------------------------------------------------------
# Milestone 2: operational student and class management
# ---------------------------------------------------------------------------
from django.conf import settings  # noqa: E402


class StudentProfile(models.Model):
    """A student record. May exist without a login (user is optional) for walk-in students.

    Data minimisation: no date of birth or home address by default (OPEN_DECISIONS #5).
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="student_profile"
    )
    full_name = models.CharField(max_length=150, help_text="Also used as the certificate recipient display name.")
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    institution = models.CharField("school / college", max_length=200, blank=True)
    level = models.CharField("grade / level", max_length=60, blank=True)
    is_minor = models.BooleanField(default=False, help_text="If ticked, add at least one guardian contact.")
    is_active = models.BooleanField(default=True)
    admin_notes = models.TextField(blank=True, help_text="Internal only. Never shown to the student or instructors.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["full_name", "id"]
        indexes = [models.Index(fields=["full_name"])]

    def __str__(self):
        return self.full_name


class GuardianContact(models.Model):
    """Restricted: visible only to academy managers/admins. Never exposed to students or instructors."""

    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name="guardians")
    name = models.CharField(max_length=150)
    relationship = models.CharField(max_length=60, blank=True)
    phone = models.CharField(max_length=30)
    email = models.EmailField(blank=True)
    is_primary = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_primary", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["student"], condition=models.Q(is_primary=True), name="academy_one_primary_guardian"
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.student})"


class Batch(models.Model):
    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        OPEN = "open", "Open for enrollment"
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    program = models.ForeignKey(Program, on_delete=models.PROTECT, related_name="batches")
    name = models.CharField(max_length=150)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    schedule = models.CharField(max_length=200, blank=True, help_text='e.g. "Sat-Sun 10:00-12:00".')
    capacity = models.PositiveIntegerField(null=True, blank=True, help_text="Leave blank for no limit.")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PLANNED, db_index=True)
    instructors = models.ManyToManyField(
        settings.AUTH_USER_MODEL, through="BatchInstructor", related_name="assigned_batches", blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "batches"
        ordering = ["-start_date", "name"]
        constraints = [
            models.UniqueConstraint(fields=["program", "name"], name="academy_batch_unique_name_per_program"),
            models.CheckConstraint(
                condition=models.Q(end_date__isnull=True) | models.Q(end_date__gte=models.F("start_date")),
                name="academy_batch_dates_ordered",
            ),
            models.CheckConstraint(
                condition=models.Q(capacity__isnull=True) | models.Q(capacity__gt=0),
                name="academy_batch_capacity_positive",
            ),
        ]

    def __str__(self):
        return f"{self.program.title} - {self.name}"


class BatchInstructor(models.Model):
    batch = models.ForeignKey(Batch, on_delete=models.CASCADE)
    instructor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["batch", "instructor"], name="academy_batch_instructor_unique")]

    def __str__(self):
        return f"{self.instructor} -> {self.batch}"


class Enrollment(models.Model):
    class Status(models.TextChoices):
        INQUIRY = "inquiry", "Inquiry"
        PENDING = "pending", "Pending"
        ACTIVE = "active", "Active"
        COMPLETED = "completed", "Completed"
        WITHDRAWN = "withdrawn", "Withdrawn"
        CANCELLED = "cancelled", "Cancelled"

    OPEN_STATUSES = (Status.PENDING, Status.ACTIVE)
    TRANSITIONS = {
        Status.INQUIRY: {Status.PENDING, Status.CANCELLED},
        Status.PENDING: {Status.ACTIVE, Status.WITHDRAWN, Status.CANCELLED},
        Status.ACTIVE: {Status.WITHDRAWN},  # -> completed only through complete_enrollment()
        Status.COMPLETED: set(),
        Status.WITHDRAWN: set(),
        Status.CANCELLED: set(),
    }

    student = models.ForeignKey(StudentProfile, on_delete=models.PROTECT, related_name="enrollments")
    program = models.ForeignKey(Program, on_delete=models.PROTECT, related_name="enrollments")
    batch = models.ForeignKey(Batch, null=True, blank=True, on_delete=models.PROTECT, related_name="enrollments")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True)
    enrolled_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    admin_notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-enrolled_at", "-id"]
        constraints = [
            # A student can hold only one open (pending/active) enrollment per program.
            models.UniqueConstraint(
                fields=["student", "program"],
                condition=models.Q(status__in=["pending", "active"]),
                name="academy_one_open_enrollment_per_program",
            ),
            models.CheckConstraint(
                condition=~models.Q(status="completed") | models.Q(completed_at__isnull=False),
                name="academy_completed_has_timestamp",
            ),
        ]
        indexes = [models.Index(fields=["batch", "status"])]

    def __str__(self):
        return f"{self.student} / {self.program}"

    def clean(self):
        """Checks used by the Django Admin form (the API goes through services.py, which also locks rows)."""
        from django.core.exceptions import ValidationError

        if self._state.adding and self.status not in (self.Status.INQUIRY, self.Status.PENDING, self.Status.ACTIVE):
            raise ValidationError({"status": "A new enrollment must start as inquiry, pending or active."})
        if self.batch_id and self.program_id and self.batch.program_id != self.program_id:
            raise ValidationError({"batch": "This batch belongs to a different program."})
        if self.student_id and self.program_id and self.status in (self.Status.PENDING, self.Status.ACTIVE):
            clash = Enrollment.objects.filter(
                student_id=self.student_id, program_id=self.program_id, status__in=self.OPEN_STATUSES
            ).exclude(pk=self.pk)
            if clash.exists():
                raise ValidationError("The student already has an open enrollment in this program.")
        if self.batch_id and self.batch.capacity and self.status in (self.Status.PENDING, self.Status.ACTIVE):
            taken = self.batch.enrollments.filter(status__in=self.OPEN_STATUSES).exclude(pk=self.pk).count()
            if taken >= self.batch.capacity:
                raise ValidationError({"batch": "This batch is full."})


class AttendanceSession(models.Model):
    batch = models.ForeignKey(Batch, on_delete=models.CASCADE, related_name="sessions")
    date = models.DateField()
    topic = models.CharField(max_length=200, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-id"]
        constraints = [models.UniqueConstraint(fields=["batch", "date"], name="academy_one_session_per_batch_day")]

    def __str__(self):
        return f"{self.batch} on {self.date}"


class AttendanceRecord(models.Model):
    class Status(models.TextChoices):
        PRESENT = "present", "Present"
        ABSENT = "absent", "Absent"
        LATE = "late", "Late"
        EXCUSED = "excused", "Excused"

    session = models.ForeignKey(AttendanceSession, on_delete=models.CASCADE, related_name="records")
    enrollment = models.ForeignKey(Enrollment, on_delete=models.PROTECT, related_name="attendance_records")
    status = models.CharField(max_length=10, choices=Status.choices)
    note = models.CharField(max_length=200, blank=True)
    marked_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    marked_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["session__date", "enrollment__student__full_name"]
        constraints = [models.UniqueConstraint(fields=["session", "enrollment"], name="academy_one_record_per_session")]

    def __str__(self):
        return f"{self.enrollment.student} {self.status} {self.session.date}"


class Assessment(models.Model):
    class Kind(models.TextChoices):
        QUIZ = "quiz", "Quiz"
        ASSIGNMENT = "assignment", "Assignment"
        PROJECT = "project", "Project"
        EXAM = "exam", "Exam"
        OTHER = "other", "Other"

    enrollment = models.ForeignKey(Enrollment, on_delete=models.CASCADE, related_name="assessments")
    title = models.CharField(max_length=200)
    kind = models.CharField(max_length=12, choices=Kind.choices, default=Kind.OTHER)
    max_score = models.DecimalField(max_digits=6, decimal_places=2)
    score = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    assessed_on = models.DateField(null=True, blank=True)
    remarks = models.CharField(max_length=300, blank=True)
    assessed_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ["-assessed_on", "-id"]
        constraints = [
            models.CheckConstraint(condition=models.Q(max_score__gt=0), name="academy_assessment_max_positive"),
            models.CheckConstraint(
                condition=models.Q(score__isnull=True)
                | (models.Q(score__gte=0) & models.Q(score__lte=models.F("max_score"))),
                name="academy_assessment_score_in_range",
            ),
        ]

    def __str__(self):
        return f"{self.title} - {self.enrollment}"


class CompletionRecord(models.Model):
    """Created only by services.complete_enrollment(). Certificates (Milestone 3) require one."""

    enrollment = models.OneToOneField(Enrollment, on_delete=models.PROTECT, related_name="completion")
    completed_on = models.DateField()
    grade = models.CharField(max_length=30, blank=True)
    remarks = models.CharField(max_length=300, blank=True)
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    recorded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Completion: {self.enrollment}"


class StudentProject(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name="projects")
    enrollment = models.ForeignKey(Enrollment, null=True, blank=True, on_delete=models.SET_NULL, related_name="projects")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title
