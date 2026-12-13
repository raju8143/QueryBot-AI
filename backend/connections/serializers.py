
from rest_framework import serializers

from .models import DatabaseConnection
from .encryption import encrypt_password


class DatabaseConnectionSerializer(serializers.ModelSerializer):

    class Meta:
        model = DatabaseConnection
        fields = [
            "id",
            "connection_name",
            "database_type",
            "database_name",
            "host",
            "port",
            "username",
            "password",
            "created_at",
        ]

        read_only_fields = ["id", "created_at"]

        extra_kwargs = {
            "password": {"write_only": True}
        }

    def create(self, validated_data):
        password = validated_data.get("password")

        validated_data["password"] = encrypt_password(password)

        return super().create(validated_data)

    def update(self, instance, validated_data):
        password = validated_data.get("password")

        # Preserve the existing password when the edit form sends
        # an empty password or omits the password field.
        if not password:
            validated_data.pop("password", None)
        else:
            validated_data["password"] = encrypt_password(password)

        return super().update(instance, validated_data)
