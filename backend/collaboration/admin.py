from django.contrib import admin
from .models import Comment, Review, ReviewComment, ActivityLog


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ['user', 'project', 'file', 'parent', 'created_at']
    list_filter = ['created_at']
    search_fields = ['content', 'user__email', 'project__name']
    raw_id_fields = ['user', 'project', 'file', 'parent']


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['project', 'reviewer', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['project__name', 'reviewer__email', 'content']
    raw_id_fields = ['project', 'reviewer']


@admin.register(ReviewComment)
class ReviewCommentAdmin(admin.ModelAdmin):
    list_display = ['review', 'user', 'line_number', 'created_at']
    search_fields = ['content', 'user__email']
    raw_id_fields = ['review', 'user']


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ['user', 'project', 'action', 'description', 'created_at']
    list_filter = ['action', 'created_at']
    search_fields = ['description', 'user__email', 'project__name']
    raw_id_fields = ['user', 'project']
