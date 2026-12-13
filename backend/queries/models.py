
from django.db import models
from django.contrib.auth.models import User
from connections.models import DatabaseConnection


class Query(models.Model):

    STATUS_CHOICES = (
        ('PENDING', 'Pending'),
        ('SUCCESS', 'Success'),
        ('FAILED', 'Failed'),
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='queries'
    )

    connection = models.ForeignKey(
        DatabaseConnection,
        on_delete=models.CASCADE,
        related_name='queries'
    )

    question = models.TextField()

    generated_sql = models.TextField(
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.question[:50]





class QueryResult(models.Model):

    query = models.OneToOneField(
        Query,
        on_delete=models.CASCADE,
        related_name='result'
    )

    row_count = models.PositiveIntegerField(default=0)

    execution_time = models.FloatField(default=0.0)

    error_message = models.TextField(
        blank=True,
        null=True
    )

    executed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Result for Query {self.query.id}"
