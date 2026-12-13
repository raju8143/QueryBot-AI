
from django.urls import path

from .views import (
    QueryExecutionAPIView,
    QueryHistoryAPIView,
    SQLExplanationAPIView
)

urlpatterns = [
    path('execute/', QueryExecutionAPIView.as_view(), name='query-execute'),
    path('history/', QueryHistoryAPIView.as_view(), name='query-history'),
    path(
    "explain/",
    SQLExplanationAPIView.as_view(),
    name="sql-explanation"
),
]
