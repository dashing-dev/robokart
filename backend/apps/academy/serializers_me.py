"""Self-service serializers (a student's own data). Explicit allowlists; no guardian or admin fields."""
from rest_framework import serializers

from .models import AttendanceRecord, Batch, Enrollment, StudentProfile


class MeProfileSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    active_enrollments = serializers.SerializerMethodField()

    class Meta:
        model = StudentProfile
        fields = ["id", "full_name", "email", "phone", "institution", "level", "active_enrollments"]
        read_only_fields = ["full_name", "email", "level"]  # only phone/institution are self-editable

    def get_active_enrollments(self, obj) -> int:
        return obj.enrollments.filter(status=Enrollment.Status.ACTIVE).count()


class _ProgramRef(serializers.Serializer):
    slug = serializers.CharField()
    title = serializers.CharField()


class MeEnrollmentSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    program = _ProgramRef(read_only=True)
    batch = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = ["id", "program", "status", "batch", "enrolled_at", "completed_at"]

    def get_batch(self, obj) -> dict | None:
        return {"id": str(obj.batch_id), "name": obj.batch.name} if obj.batch_id else None


class MeBatchSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    program = _ProgramRef(read_only=True)
    instructors = serializers.SerializerMethodField()

    class Meta:
        model = Batch
        fields = ["id", "name", "program", "start_date", "end_date", "schedule", "instructors"]

    def get_instructors(self, obj) -> list:
        # Names only: instructor contact details are never exposed to students.
        return [{"name": u.name or "Instructor"} for u in obj.instructors.all()]


class MeAttendanceSerializer(serializers.ModelSerializer):
    date = serializers.DateField(source="session.date")
    batch_id = serializers.SerializerMethodField()

    class Meta:
        model = AttendanceRecord
        fields = ["date", "batch_id", "status"]

    def get_batch_id(self, obj) -> str:
        return str(obj.session.batch_id)
