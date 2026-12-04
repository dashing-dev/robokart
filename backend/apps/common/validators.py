import os
import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils.deconstruct import deconstructible
from PIL import Image


@deconstructible
class RandomUploadTo:
    """Randomised filenames: user-supplied names never reach the filesystem."""

    def __init__(self, folder):
        self.folder = folder

    def __call__(self, instance, filename):
        ext = os.path.splitext(filename)[1].lower()
        return f"{self.folder}/{uuid.uuid4().hex}{ext}"


def validate_image_upload(file):
    ext = os.path.splitext(file.name)[1].lower().lstrip(".")
    if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError("Unsupported image type. Allowed: %s." % ", ".join(settings.ALLOWED_IMAGE_EXTENSIONS))
    if file.size > settings.MAX_IMAGE_UPLOAD_BYTES:
        raise ValidationError("Image is too large (max %d MB)." % (settings.MAX_IMAGE_UPLOAD_BYTES // 1024 // 1024))
    try:
        file.seek(0)
        img = Image.open(file)
        img.verify()
    except Exception:
        raise ValidationError("The file is not a valid image.")
    finally:
        file.seek(0)
