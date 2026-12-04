from rest_framework import serializers

from .models import Program


class ProgramSerializer(serializers.ModelSerializer):
    """Public program representation. Explicit allowlist; `fee` appears only when set."""

    id = serializers.CharField(read_only=True)
    category = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = Program
        fields = [
            "id", "title", "slug", "summary", "description", "category", "audience", "duration",
            "delivery_modes", "status", "cover_image", "enrollment_cta", "learning_outcomes",
        ]

    def get_category(self, obj) -> dict | None:
        if obj.category is None:
            return None
        return {"slug": obj.category.slug, "name": obj.category.name}

    def get_cover_image(self, obj) -> dict | None:
        if not obj.cover_image:
            return None
        request = self.context.get("request")
        url = obj.cover_image.url
        if request is not None:
            url = request.build_absolute_uri(url)
        return {"url": url, "alt": obj.cover_image_alt}

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.fee is not None:
            data["fee"] = f"{instance.fee:.2f}"
            data["currency"] = "NPR"
        return data
