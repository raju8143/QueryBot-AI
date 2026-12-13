from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import DatabaseConnection
from .serializers import DatabaseConnectionSerializer

import MySQLdb

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .encryption import decrypt_password


class DatabaseConnectionListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = DatabaseConnectionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return DatabaseConnection.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)





class DatabaseConnectionDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DatabaseConnectionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return DatabaseConnection.objects.filter(user=self.request.user)




class DatabaseConnectionTestAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        try:
            connection = DatabaseConnection.objects.get(
                id=pk,
                user=request.user
            )

            if connection.database_type != 'MYSQL':
                return Response(
                    {"message": "Currently only MySQL is supported."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            db = MySQLdb.connect(
                host=connection.host,
                user=connection.username,
                passwd=decrypt_password(connection.password),
                db=connection.database_name,
                port=connection.port,
                connect_timeout=5
            )

            db.close()

            return Response({
                "message": "Database connection successful!",
                "status": "SUCCESS"
            })

        except DatabaseConnection.DoesNotExist:
            return Response(
                {"message": "Connection not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except MySQLdb.Error as e:
            print("MYSQL CONNECTION ERROR:", str(e))

            return Response(
                {
                    "message": "Database connection failed.",
                    "status": "FAILED"
                },
                status=status.HTTP_400_BAD_REQUEST
            )




class DatabaseSchemaAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):

        try:
            connection = DatabaseConnection.objects.get(
                id=pk,
                user=request.user
            )

            if connection.database_type != 'MYSQL':
                return Response(
                    {"message": "Currently only MySQL is supported."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            db = MySQLdb.connect(
                host=connection.host,
                user=connection.username,
                passwd=decrypt_password(connection.password),
                db=connection.database_name,
                port=connection.port,
                connect_timeout=5
            )

            cursor = db.cursor()

            cursor.execute("SHOW TABLES")
            tables = cursor.fetchall()

            schema = []

            for table in tables:

                table_name = table[0]

                cursor.execute(f"DESCRIBE `{table_name}`")
                columns = cursor.fetchall()

                column_details = []

                for column in columns:
                    column_details.append({
                        "name": column[0],
                        "type": column[1],
                        "nullable": column[2],
                        "key": column[3],
                        "default": column[4],
                        "extra": column[5]
                    })

                schema.append({
                    "table_name": table_name,
                    "columns": column_details
                })

            # Get foreign key relationships
            cursor.execute("""
                SELECT
                    TABLE_NAME,
                    COLUMN_NAME,
                    REFERENCED_TABLE_NAME,
                    REFERENCED_COLUMN_NAME
                FROM information_schema.KEY_COLUMN_USAGE
                WHERE TABLE_SCHEMA = DATABASE()
                AND REFERENCED_TABLE_NAME IS NOT NULL
            """)

            foreign_keys = cursor.fetchall()

            relationships = []

            for fk in foreign_keys:
                relationships.append({
                    "table": fk[0],
                    "column": fk[1],
                    "referenced_table": fk[2],
                    "referenced_column": fk[3]
                })

            cursor.close()
            db.close()

            return Response({
                "database": connection.database_name,
                "tables": schema,
                "relationships": relationships
            })

        except DatabaseConnection.DoesNotExist:
            return Response(
                {"message": "Connection not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except MySQLdb.Error:
            return Response(
                {"message": "Unable to retrieve database schema."},
                status=status.HTTP_400_BAD_REQUEST
            )