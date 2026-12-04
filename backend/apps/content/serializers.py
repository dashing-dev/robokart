from rest_framework import serializers

from .models import Page, SiteSettings, SiteStat


class SiteStatSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)

    class Meta:
        model = SiteStat
        fields = ["id", "label", "value", "source_note"]


class SiteSettingsSerializer(serializers.ModelSerializer):
    """Public. Explicit allowlist only."""

    social = serializers.SerializerMethodField()
    policy_pages = serializers.SerializerMethodField()
    stats = serializers.SerializerMethodField()

    class Meta:
        model = SiteSettings
        fields = ["name", "tagline", "phone", "email", "address", "social", "report_contact_email", "policy_pages", "stats"]

    def get_social(self, obj) -> dict:
        return {"instagram": obj.instagram_url, "facebook": obj.facebook_url}

    def get_policy_pages(self, obj) -> dict:
        return {
            "privacy": obj.privacy_page_slug,
            "terms": obj.terms_page_slug,
            "shipping_returns": obj.shipping_returns_page_slug,
        }

    def get_stats(self, obj) -> list:
        qs = SiteStat.objects.filter(is_active=True, is_verified=True)
        return SiteStatSerializer(qs, many=True).data


class PageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Page
        fields = ["slug", "title", "body", "updated_at"]
