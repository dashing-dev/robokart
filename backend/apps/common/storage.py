from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible


@deconstructible
class PrivateStorage(FileSystemStorage):
    """Files that must never be reachable by URL (payment screenshots). Served only through
    permission-checked views. PRIVATE_MEDIA_ROOT must NOT be inside any web-served folder."""

    def __init__(self, *args, **kwargs):
        super().__init__(location=settings.PRIVATE_MEDIA_ROOT, base_url=None)

    def url(self, name):
        raise ValueError("Private files have no public URL.")
