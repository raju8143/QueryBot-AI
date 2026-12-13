
import time

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from connections.models import DatabaseConnection
from queries.models import Query, QueryResult
from .serializers import QueryExecutionSerializer

from ai_engine.services import (
    get_database_schema,
    generate_safe_sql,
    validate_sql_schema,
    execute_sql,
    explain_sql
)

class QueryExecutionAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = QueryExecutionSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        connection_id = serializer.validated_data['connection_id']
        question = serializer.validated_data['question']

        query_record = None
        start_time = time.perf_counter()

        try:
            # Step 1: Get user's database connection
            db_connection = DatabaseConnection.objects.get(
                id=connection_id,
                user=request.user
            )

            # Step 2: Create query history record
            query_record = Query.objects.create(
                user=request.user,
                connection=db_connection,
                question=question,
                status='PENDING'
            )

            schema = get_database_schema(
            connection_id,
            request.user
            )

            # Step 4: Generate and validate SQL using Gemini
            generated_sql = generate_safe_sql(question, schema)

            generated_sql = validate_sql_schema(
                generated_sql,
                connection_id,
                request.user
            )

            query_record.generated_sql = generated_sql
            query_record.save(update_fields=['generated_sql'])

            # Step 5: Execute SQL against target database
            result = execute_sql(
                generated_sql,
                connection_id,
                request.user
            )

            # Step 6: Calculate execution time
            execution_time = time.perf_counter() - start_time

            # Step 7: Save query result
            QueryResult.objects.create(
                query=query_record,
                row_count=result['row_count'],
                execution_time=execution_time
            )

            # Step 8: Update query status
            query_record.status = 'SUCCESS'
            query_record.save(update_fields=['status'])

            # Step 9: Return response
            return Response({
                "message": "Query executed successfully!",
                "question": question,
                "generated_sql": generated_sql,
                "execution_time": round(execution_time, 4),
                "result": result
            }, status=status.HTTP_200_OK)

        except DatabaseConnection.DoesNotExist:

            return Response(
                {"error": "Database connection not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception as e:

            print("QUERY EXECUTION ERROR:", str(e))

            if query_record is not None:
                execution_time = time.perf_counter() - start_time

                query_record.status = 'FAILED'
                query_record.save(update_fields=['status'])

                QueryResult.objects.update_or_create(
                    query=query_record,
                    defaults={
                        'row_count': 0,
                        'execution_time': execution_time,
                        'error_message': str(e)
                    }
                )

            return Response(
                {
                    "error": "Unable to execute query.",
                    "details": str(e)
                },
                status=status.HTTP_400_BAD_REQUEST
            )





class SQLExplanationAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        sql = request.data.get("sql")
        connection_id = request.data.get("connection_id")

        if not sql or not connection_id:
            return Response(
                {
                    "error": "SQL and connection_id are required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Step 1: Verify connection belongs to logged-in user
            db_connection = DatabaseConnection.objects.get(
                id=connection_id,
                user=request.user
            )

            # Step 2: Get database schema
            schema = get_database_schema(
                db_connection.id,
                request.user
            )

            # Step 3: Validate SQL before sending it for explanation
            safe_sql = validate_sql_schema(
                sql,
                db_connection.id,
                request.user
            )

            # Step 4: Ask Gemini to explain SQL
            explanation = explain_sql(safe_sql, schema)

            return Response(
                {
                    "sql": safe_sql,
                    "explanation": explanation
                },
                status=status.HTTP_200_OK
            )

        except DatabaseConnection.DoesNotExist:
            return Response(
                {"error": "Database connection not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception as e:
            print("SQL EXPLANATION ERROR:", str(e))

            return Response(
                {"error": "Unable to explain SQL."},
                status=status.HTTP_400_BAD_REQUEST
            )


from .serializers import QueryHistorySerializer


class QueryHistoryAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        # Get only the logged-in user's queries
        queries = Query.objects.filter(
            user=request.user
        ).select_related(
            'connection',
            'result'
        ).order_by('-created_at')

        # Convert query history into JSON
        serializer = QueryHistorySerializer(
            queries,
            many=True
        )

        return Response({
            "count": queries.count(),
            "history": serializer.data
        }, status=status.HTTP_200_OK)

