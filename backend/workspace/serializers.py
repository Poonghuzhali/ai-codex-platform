from rest_framework import serializers
from .models import Project, ProjectFile, ProjectMember, CodeVersion, SavedProject
from accounts.serializers import UserSerializer


class ProjectSerializer(serializers.ModelSerializer):
    files_count = serializers.SerializerMethodField()
    members_count = serializers.SerializerMethodField()
    owner = UserSerializer(source='user', read_only=True)

    class Meta:
        model = Project
        fields = [
            'id', 'name', 'description', 'language', 'is_public', 'is_archived',
            'thumbnail', 'created_at', 'updated_at', 'files_count', 'members_count',
            'owner', 'user',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'user']

    def get_files_count(self, obj):
        return obj.files.count() if hasattr(obj, 'files') else 0

    def get_members_count(self, obj):
        return obj.members.count() if hasattr(obj, 'members') else 0

    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Project name cannot be empty.")
        return value.strip()


class ProjectFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectFile
        fields = [
            'id', 'project', 'filename', 'content', 'file_path',
            'language', 'version', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'version', 'project']

    def validate_filename(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Filename cannot be empty.")
        return value.strip()


class ProjectMemberSerializer(serializers.ModelSerializer):
    user_detail = UserSerializer(source='user', read_only=True)

    class Meta:
        model = ProjectMember
        fields = ['id', 'project', 'user', 'role', 'joined_at', 'user_detail']
        read_only_fields = ['id', 'joined_at']


class CodeVersionSerializer(serializers.ModelSerializer):
    created_by_detail = UserSerializer(source='created_by', read_only=True)

    class Meta:
        model = CodeVersion
        fields = [
            'id', 'project', 'file', 'version_number', 'content',
            'created_by', 'created_by_detail', 'created_at', 'message',
        ]
        read_only_fields = ['id', 'created_at']


class SavedProjectSerializer(serializers.ModelSerializer):
    project_detail = ProjectSerializer(source='project', read_only=True)

    class Meta:
        model = SavedProject
        fields = ['id', 'user', 'project', 'saved_at', 'project_detail']
        read_only_fields = ['id', 'saved_at', 'user']
