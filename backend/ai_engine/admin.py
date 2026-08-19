from django.contrib import admin
from .models import AIRequest, AIUsageStats


@admin.register(AIRequest)
class AIRequestAdmin(admin.ModelAdmin):
    list_display = ['user', 'request_type', 'language', 'tokens_used', 'created_at']
    list_filter = ['request_type', 'language', 'created_at']
    search_fields = ['user__email', 'request_type']
    raw_id_fields = ['user']
    readonly_fields = ['created_at']


@admin.register(AIUsageStats)
class AIUsageStatsAdmin(admin.ModelAdmin):
    list_display = ['date', 'total_requests', 'total_tokens', 'most_used_feature']
    list_filter = ['date']
    readonly_fields = ['date']
