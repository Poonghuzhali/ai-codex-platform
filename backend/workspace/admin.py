from django.contrib import admin
from .models import Project, ProjectFile, ProjectMember, CodeVersion, SavedProject


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ['name', 'user', 'language', 'is_public', 'is_archived', 'created_at', 'updated_at']
    list_filter = ['language', 'is_public', 'is_archived']
    search_fields = ['name', 'description', 'user__email']
    raw_id_fields = ['user']


@admin.register(ProjectFile)
class ProjectFileAdmin(admin.ModelAdmin):
    list_display = ['filename', 'project', 'language', 'version', 'created_at']
    list_filter = ['language']
    search_fields = ['filename', 'project__name']
    raw_id_fields = ['project']


@admin.register(ProjectMember)
class ProjectMemberAdmin(admin.ModelAdmin):
    list_display = ['project', 'user', 'role', 'joined_at']
    list_filter = ['role']
    search_fields = ['project__name', 'user__email']
    raw_id_fields = ['project', 'user']


@admin.register(CodeVersion)
class CodeVersionAdmin(admin.ModelAdmin):
    list_display = ['project', 'file', 'version_number', 'created_by', 'created_at']
    search_fields = ['project__name', 'message']
    raw_id_fields = ['project', 'file', 'created_by']


@admin.register(SavedProject)
class SavedProjectAdmin(admin.ModelAdmin):
    list_display = ['user', 'project', 'saved_at']
    raw_id_fields = ['user', 'project']
