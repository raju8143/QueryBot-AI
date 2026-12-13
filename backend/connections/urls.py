from django.urls import path
from .views import (
    DatabaseConnectionListCreateAPIView,
    DatabaseConnectionDetailAPIView,
    DatabaseConnectionTestAPIView,
    DatabaseSchemaAPIView
)

urlpatterns = [
    path(
        '',
        DatabaseConnectionListCreateAPIView.as_view(),
        name='connection-list-create'
    ),
    path(
        '<int:pk>/',
        DatabaseConnectionDetailAPIView.as_view(),
        name='connection-detail'
    ),


    path(
    '<int:pk>/test/',
    DatabaseConnectionTestAPIView.as_view(),
    name='connection-test'
    ),

    path(
    '<int:pk>/schema/',
    DatabaseSchemaAPIView.as_view(),
    name='database-schema'
    ),
]