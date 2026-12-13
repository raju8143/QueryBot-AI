
from rest_framework import serializers
from .models import Query, QueryResult


class QueryExecutionSerializer(serializers.Serializer):
    connection_id = serializers.IntegerField()
    question = serializers.CharField()


class QueryResultSerializer(serializers.ModelSerializer):

    class Meta:
        model = QueryResult
        fields = [
            'row_count',
            'execution_time',
            'error_message',
            'executed_at'
        ]


class QueryHistorySerializer(serializers.ModelSerializer):

    result = QueryResultSerializer(read_only=True)

    class Meta:
        model = Query
        fields = [
            'id',
            'question',
            'generated_sql',
            'status',
            'created_at',
            'result'
        ]
