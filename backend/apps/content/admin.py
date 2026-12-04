from django.contrib import admin

from .models import Page, SiteSettings, SiteStat


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    fieldsets = (
        ("Organisation", {"fields": ("name", "tagline")}),
        ("Contact", {"fields": ("phone", "email", "address", "report_contact_email")}),
        ("Social", {"fields": ("instagram_url", "facebook_url")}),
        ("Policy pages", {"fields": ("privacy_page_slug", "terms_page_slug", "shipping_returns_page_slug")}),
    )

    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(SiteStat)
class SiteStatAdmin(admin.ModelAdmin):
    list_display = ("label", "value", "is_verified", "is_active", "display_order")
    list_editable = ("is_verified", "is_active", "display_order")
    list_filter = ("is_verified", "is_active")
    search_fields = ("label", "source_note")
    actions = ["mark_verified", "mark_unverified"]

    @admin.action(description="Mark selected figures as verified")
    def mark_verified(self, request, queryset):
        queryset.update(is_verified=True)

    @admin.action(description="Mark selected figures as NOT verified (hide publicly)")
    def mark_unverified(self, request, queryset):
        queryset.update(is_verified=False)


@admin.register(Page)
class PageAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "status", "updated_at")
    list_filter = ("status",)
    search_fields = ("title", "slug", "body")
    prepopulated_fields = {"slug": ("title",)}
    actions = ["publish", "unpublish"]

    @admin.action(description="Publish selected pages")
    def publish(self, request, queryset):
        queryset.update(status=Page.Status.PUBLISHED)

    @admin.action(description="Move selected pages to draft")
    def unpublish(self, request, queryset):
        queryset.update(status=Page.Status.DRAFT)
