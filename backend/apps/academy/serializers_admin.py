"""Staff-facing serializers. Used only behind academy-manager / instructor permissions."""
from rest_framework import serializers

from apps.accounts.models import User
from apps.common.fields import StringPKRelatedField

from . import services
from .models import (
    Assessment, AttendanceRecord, AttendanceSession, Batch, Enrollment, GuardianContact, Program,
    ProgramCategory, StudentProfile,
)
from .permissions import is_manager


def _actor(serializer):
    request = serializer.context.get("request")
    return request.user if request else None


class ProgramCategoryAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)

    class Meta:
        model = ProgramCategory
        fields = ["id", "name", "slug"]


class ProgramAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    category = StringPKRelatedField(queryset=ProgramCategory.objects.all(), allow_null=True, required=False)

    class Meta:
        model = Program
        fields = [
            "id", "title", "slug", "summary", "description", "category", "audience", "duration",
            "delivery_modes", "learning_outcomes", "status", "enrollment_cta", "fee", "cover_image_alt",
            "is_demo", "created_at", "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class StudentAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    user_id = StringPKRelatedField(source="user", queryset=User.objects.all(), allow_null=True, required=False)

    class Meta:
        model = StudentProfile
        fields = [
            "id", "user_id", "full_name", "email", "phone", "institution", "level", "is_minor", "is_active",
            "admin_notes", "created_at", "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def create(self, validated_data):
        user = validated_data.pop("user", None)
        student = super().create(validated_data)
        if user:
            services.link_student_user(student, user, actor=_actor(self))
        return student

    def update(self, instance, validated_data):
        has_user = "user" in validated_data
        user = validated_data.pop("user", None)
        instance = super().update(instance, validated_data)
        if has_user:
            if user:
                services.link_student_user(instance, user, actor=_actor(self))
            elif instance.user_id:
                instance.user = None
                instance.save(update_fields=["user", "updated_at"])
        return instance


class GuardianAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    student_id = StringPKRelatedField(source="student", queryset=StudentProfile.objects.all())

    class Meta:
        model = GuardianContact
        fields = ["id", "student_id", "name", "relationship", "phone", "email", "is_primary"]

    def validate(self, attrs):
        student = attrs.get("student") or (self.instance.student if self.instance else None)
        if attrs.get("is_primary") and student:
            clash = GuardianContact.objects.filter(student=student, is_primary=True)
            if self.instance:
                clash = clash.exclude(pk=self.instance.pk)
            if clash.exists():
                raise serializers.ValidationError({"is_primary": ["This student already has a primary guardian."]})
        return attrs


class BatchAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    program_id = StringPKRelatedField(source="program", queryset=Program.objects.all())
    instructors = serializers.SerializerMethodField()
    enrolled_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Batch
        fields = [
            "id", "program_id", "name", "start_date", "end_date", "schedule", "capacity", "status",
            "instructors", "enrolled_count",
        ]

    def get_instructors(self, obj) -> list:
        return [{"id": str(u.pk), "name": u.name or u.email} for u in obj.instructors.all()]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError({"end_date": ["End date cannot be before the start date."]})
        program = attrs.get("program", getattr(self.instance, "program", None))
        name = attrs.get("name", getattr(self.instance, "name", None))
        if program and name:
            clash = Batch.objects.filter(program=program, name=name)
            if self.instance:
                clash = clash.exclude(pk=self.instance.pk)
            if clash.exists():
                raise serializers.ValidationError({"name": ["A batch with this name already exists for the program."]})
        return attrs


class InstructorAssignSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()


class RosterEntrySerializer(serializers.Serializer):
    """Minimal fields only - this is what instructors see about students."""

    enrollment_id = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student.full_name")
    status = serializers.CharField()

    def get_enrollment_id(self, obj) -> str:
        return str(obj.pk)


class EnrollmentAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    student_id = StringPKRelatedField(source="student", queryset=StudentProfile.objects.all())
    program_id = StringPKRelatedField(source="program", queryset=Program.objects.all())
    batch_id = StringPKRelatedField(source="batch", queryset=Batch.objects.all(), allow_null=True, required=False)
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    program_title = serializers.CharField(source="program.title", read_only=True)
    completion = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = [
            "id", "student_id", "student_name", "program_id", "program_title", "batch_id", "status",
            "enrolled_at", "completed_at", "completion", "admin_notes",
        ]
        read_only_fields = ["enrolled_at", "completed_at"]

    def get_completion(self, obj) -> dict | None:
        c = getattr(obj, "completion", None)
        return {"completed_on": c.completed_on, "grade": c.grade, "remarks": c.remarks} if c else None

    def create(self, validated):
        return services.enroll_student(
            validated["student"], validated["program"], batch=validated.get("batch"),
            status=validated.get("status", Enrollment.Status.PENDING), actor=_actor(self),
        )

    def update(self, instance, validated):
        for immutable in ("student", "program"):
            if immutable in validated and validated[immutable] != getattr(instance, immutable):
                raise serializers.ValidationError({f"{immutable}_id": ["This cannot be changed after creation."]})
        actor = _actor(self)
        if "batch" in validated and validated["batch"] != instance.batch:
            instance = services.place_in_batch(instance, validated["batch"], actor=actor)
        if "status" in validated:
            instance = services.change_enrollment_status(instance, validated["status"], actor=actor)
        if "admin_notes" in validated:
            instance.admin_notes = validated["admin_notes"]
            instance.save(update_fields=["admin_notes"])
        return instance


class CompleteEnrollmentSerializer(serializers.Serializer):
    completed_on = serializers.DateField(required=False)
    grade = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")
    remarks = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")


class SessionAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    batch_id = serializers.SerializerMethodField()

    class Meta:
        model = AttendanceSession
        fields = ["id", "batch_id", "date", "topic"]

    def get_batch_id(self, obj) -> str:
        return str(obj.batch_id)


class RecordOutSerializer(serializers.ModelSerializer):
    enrollment_id = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="enrollment.student.full_name")

    class Meta:
        model = AttendanceRecord
        fields = ["enrollment_id", "student_name", "status", "note"]

    def get_enrollment_id(self, obj) -> str:
        return str(obj.enrollment_id)


class RecordInSerializer(serializers.Serializer):
    enrollment_id = StringPKRelatedField(source="enrollment", queryset=Enrollment.objects.all())
    status = serializers.ChoiceField(choices=AttendanceRecord.Status.choices)
    note = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")


class AssessmentAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    enrollment_id = StringPKRelatedField(source="enrollment", queryset=Enrollment.objects.none())

    class Meta:
        model = Assessment
        fields = ["id", "enrollment_id", "title", "kind", "max_score", "score", "assessed_on", "remarks"]

    def get_fields(self):
        fields = super().get_fields()
        user = _actor(self)
        if user is not None and user.is_authenticated:
            fields["enrollment_id"].queryset = enrollments_visible_to(user).filter(
                status__in=[Enrollment.Status.ACTIVE, Enrollment.Status.COMPLETED]
            )
        return fields

    def validate(self, attrs):
        max_score = attrs.get("max_score", getattr(self.instance, "max_score", None))
        score = attrs.get("score", getattr(self.instance, "score", None))
        if max_score is not None and max_score <= 0:
            raise serializers.ValidationError({"max_score": ["Must be greater than zero."]})
        if score is not None and max_score is not None and not (0 <= score <= max_score):
            raise serializers.ValidationError({"score": ["Score must be between 0 and the maximum score."]})
        return attrs

    def create(self, validated):
        return Assessment.objects.create(assessed_by=_actor(self), **validated)


def enrollments_visible_to(user):
    """Managers see all enrollments; instructors only those placed in batches they are assigned to."""
    if is_manager(user):
        return Enrollment.objects.all()
    return Enrollment.objects.filter(batch__instructors=user)
