import hashlib

from django.conf import settings


def hash_ip(ip: str | None) -> str:
    """One-way, salted hash so verification logs never store raw IP addresses."""
    if not ip:
        return ""
    return hashlib.sha256(f"{settings.SECRET_KEY}|{ip}".encode()).hexdigest()[:32]
