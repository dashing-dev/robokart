from django.db import models


class SiteSettings(models.Model):
    """Singleton (pk=1). Contact details and policy links editable by admins."""

    name = models.CharField(max_length=150, default="Robokart Innovation Academy")
    tagline = models.CharField(max_length=250, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    address = models.CharField(max_length=250, blank=True)
    instagram_url = models.URLField(blank=True)
    facebook_url = models.URLField(blank=True)
    report_contact_email = models.EmailField(
        blank=True, help_text="Shown to the public for reporting event/opportunity corrections."
    )
    privacy_page_slug = models.SlugField(default="privacy", blank=True)
    terms_page_slug = models.SlugField(default="terms", blank=True)
    shipping_returns_page_slug = models.SlugField(default="shipping-returns", blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Site settings"
        verbose_name_plural = "Site settings"
        constraints = [models.CheckConstraint(condition=models.Q(id=1), name="content_sitesettings_singleton")]

    def __str__(self):
        return "Site settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionError("Site settings cannot be deleted.")

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class SiteStat(models.Model):
    """An organisation figure (e.g. 'Schools and institutions reached'). Data, never hard-coded.

    Only stats that are both active and verified are exposed publicly.
    """

    label = models.CharField(max_length=150)
    value = models.CharField(max_length=50, help_text='Display text, e.g. "45+".')
    source_note = models.CharField(max_length=250, blank=True)
    is_verified = models.BooleanField(
        default=False, help_text="Tick only after the Robokart team has confirmed this figure."
    )
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "id"]

    def __str__(self):
        return f"{self.label}: {self.value}"


class Page(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True, help_text="Markdown.")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title
