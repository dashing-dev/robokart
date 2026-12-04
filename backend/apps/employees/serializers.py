from rest_framework import serializers

from .models import StaffProfile


class StaffAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    verification_url = serializers.CharField(read_only=True)

    class Meta:
        model = StaffProfile
        fields = [
            "id", "staff_id", "verification_code", "verification_url", "full_name", "designation", "organization",
            "status", "photo_approved", "public_verification_enabled", "start_date", "end_date", "work_email",
            "phone", "internal_notes", "created_at", "updated_at",
        ]
        read_only_fields = ["staff_id", "verification_code", "created_at", "updated_at"]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError({"end_date": ["End date cannot be before the start date."]})
        return attrs
