from rest_framework import serializers
from .models import AIRequest, AIUsageStats


class AIRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIRequest
        fields = [
            'id', 'user', 'request_type', 'input_code', 'output',
            'language', 'tokens_used', 'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'user']


class ExplainCodeSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class FindBugsSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class FixBugsSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class OptimizeCodeSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class GenerateCodeSerializer(serializers.Serializer):
    description = serializers.CharField()
    language = serializers.CharField()
    code_type = serializers.CharField(required=False, default='function')


class ConvertCodeSerializer(serializers.Serializer):
    code = serializers.CharField()
    from_language = serializers.CharField()
    to_language = serializers.CharField()


class GenerateCommentsSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class GenerateDocumentationSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class GenerateTestCasesSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class GenerateSQLQuerySerializer(serializers.Serializer):
    description = serializers.CharField()


class ExplainErrorSerializer(serializers.Serializer):
    error_message = serializers.CharField()


class DetectSecurityIssuesSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class CodeQualityScoreSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class ComplexityAnalysisSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class AICodeReviewSerializer(serializers.Serializer):
    code = serializers.CharField()
    language = serializers.CharField(required=False, allow_blank=True)


class AIUsageStatsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIUsageStats
        fields = ['id', 'date', 'total_requests', 'total_tokens', 'most_used_feature']
        read_only_fields = ['id']
