from rest_framework import serializers


class StringPKRelatedField(serializers.PrimaryKeyRelatedField):
    """Related object by primary key, always rendered as a string (API convention: IDs are strings)."""

    def to_representation(self, value):
        return str(value.pk)
