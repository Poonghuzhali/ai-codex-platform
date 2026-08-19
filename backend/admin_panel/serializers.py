from rest_framework import serializers
from accounts.serializers import UserSerializer
from workspace.serializers import ProjectSerializer
from ai_engine.serializers import AIUsageStatsSerializer


class AdminUserActionSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    action = serializers.ChoiceField(choices=['activate', 'deactivate', 'delete'])


class SystemSettingsSerializer(serializers.Serializer):
    site_name = serializers.CharField(required=False, default='AI Code Platform')
    maintenance_mode = serializers.BooleanField(required=False, default=False)
    allow_registration = serializers.BooleanField(required=False, default=True)
    max_upload_size_mb = serializers.IntegerField(required=False, default=50)
    ai_requests_limit_per_day = serializers.IntegerField(required=False, default=100)
    default_user_role = serializers.ChoiceField(
        choices=['developer', 'admin'],
        required=False,
        default='developer'
    )
    allowed_file_extensions = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=['.py', '.js', '.ts', '.java', '.c', '.cpp', '.go', '.rs', '.sql', '.html', '.css']
    )


class DashboardStatsSerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    active_users = serializers.IntegerField()
    total_projects = serializers.IntegerField()
    total_ai_requests = serializers.IntegerField()
    daily_stats = serializers.ListField()
    top_languages = serializers.ListField()
    user_growth = serializers.ListField()
