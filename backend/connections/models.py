
from django.db import models
from django.contrib.auth.models import User


class DatabaseConnection(models.Model):

    DATABASE_TYPES = (
        ('MYSQL', 'MySQL'),
        ('POSTGRESQL', 'PostgreSQL'),
        ('SQLITE', 'SQLite'),
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='database_connections'
    )

    connection_name = models.CharField(max_length=100)

    database_type = models.CharField(
        max_length=20,
        choices=DATABASE_TYPES
    )

    database_name = models.CharField(max_length=100)

    host = models.CharField(max_length=255)

    port = models.PositiveIntegerField()

    username = models.CharField(max_length=100)

    password = models.CharField(max_length=512)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.connection_name
