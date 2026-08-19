import io
import zipfile
import os
from rest_framework import viewsets, permissions, status, generics, serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from django.http import HttpResponse, Http404
from django.db.models import Q

from .models import Project, ProjectFile, ProjectMember, CodeVersion, SavedProject
from .serializers import (
    ProjectSerializer,
    ProjectFileSerializer,
    ProjectMemberSerializer,
    CodeVersionSerializer,
    SavedProjectSerializer,
)


class IsProjectOwnerOrMember(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            if obj.is_public:
                return True
            return obj.user == request.user or obj.members.filter(user=request.user).exists()
        return obj.user == request.user


class ProjectViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectSerializer
    permission_classes = [permissions.IsAuthenticated, IsProjectOwnerOrMember]

    def get_queryset(self):
        user = self.request.user
        queryset = Project.objects.filter(
            Q(user=user) | Q(members__user=user) | Q(is_public=True)
        ).distinct()
        language = self.request.query_params.get('language')
        search = self.request.query_params.get('search')
        archived = self.request.query_params.get('archived')
        if language:
            queryset = queryset.filter(language=language)
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(description__icontains=search))
        if archived is not None:
            queryset = queryset.filter(is_archived=archived.lower() == 'true')
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            serializer = self.get_serializer(instance, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            if instance.user != request.user:
                return Response({'error': 'Only the project owner can delete it.'}, status=status.HTTP_403_FORBIDDEN)
            instance.delete()
            return Response({'message': 'Project deleted successfully.'}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['get'])
    def members(self, request, pk=None):
        try:
            project = self.get_object()
            members = ProjectMember.objects.filter(project=project)
            serializer = ProjectMemberSerializer(members, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['get'])
    def versions(self, request, pk=None):
        try:
            project = self.get_object()
            versions = CodeVersion.objects.filter(project=project)
            serializer = CodeVersionSerializer(versions, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ProjectFileViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectFileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        project_id = self.kwargs.get('project_pk')
        return ProjectFile.objects.filter(project_id=project_id)

    def get_project(self):
        try:
            return Project.objects.get(pk=self.kwargs.get('project_pk'))
        except Project.DoesNotExist:
            return None

    def perform_create(self, serializer):
        project = self.get_project()
        serializer.save(project=project)

    def create(self, request, *args, **kwargs):
        try:
            project = self.get_project()
            if not project:
                return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
            if project.user != request.user and not project.members.filter(user=request.user, role__in=['editor', 'admin']).exists():
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, *args, **kwargs):
        try:
            project = self.get_project()
            if project.user != request.user and not project.members.filter(user=request.user, role__in=['editor', 'admin']).exists():
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            instance = self.get_object()
            instance.version += 1
            instance.save(update_fields=['version'])
            serializer = self.get_serializer(instance, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            CodeVersion.objects.create(
                project=project,
                file=instance,
                version_number=instance.version,
                content=serializer.validated_data.get('content', instance.content),
                created_by=request.user,
                message=request.data.get('message', f'Updated {instance.filename}'),
            )
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, *args, **kwargs):
        try:
            project = self.get_project()
            if project.user != request.user:
                return Response({'error': 'Only the project owner can delete files.'}, status=status.HTTP_403_FORBIDDEN)
            instance = self.get_object()
            instance.delete()
            return Response({'message': 'File deleted successfully.'}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ProjectMemberViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectMemberSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        project_id = self.kwargs.get('project_pk')
        return ProjectMember.objects.filter(project_id=project_id)

    def perform_create(self, serializer):
        project = Project.objects.get(pk=self.kwargs.get('project_pk'))
        serializer.save(project=project)

    def create(self, request, *args, **kwargs):
        try:
            project = Project.objects.get(pk=self.kwargs.get('project_pk'))
            if project.user != request.user and not project.members.filter(user=request.user, role='admin').exists():
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            user_id = request.data.get('user')
            if ProjectMember.objects.filter(project=project, user_id=user_id).exists():
                return Response({'error': 'User is already a member.'}, status=status.HTTP_400_BAD_REQUEST)
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(project=project)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Project.DoesNotExist:
            return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            project = instance.project
            if project.user != request.user and instance.user != request.user:
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            instance.delete()
            return Response({'message': 'Member removed successfully.'}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CodeVersionViewSet(viewsets.ModelViewSet):
    serializer_class = CodeVersionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        project_id = self.kwargs.get('project_pk')
        queryset = CodeVersion.objects.filter(project_id=project_id)
        file_id = self.request.query_params.get('file')
        if file_id:
            queryset = queryset.filter(file_id=file_id)
        return queryset

    def perform_create(self, serializer):
        project = Project.objects.get(pk=self.kwargs.get('project_pk'))
        serializer.save(created_by=self.request.user, project=project)

    def create(self, request, *args, **kwargs):
        try:
            project = Project.objects.get(pk=self.kwargs.get('project_pk'))
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(created_by=request.user, project=project)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Project.DoesNotExist:
            return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'])
    def diff(self, request, project_pk=None):
        try:
            version1_id = request.query_params.get('version1')
            version2_id = request.query_params.get('version2')
            if not version1_id or not version2_id:
                return Response({'error': 'version1 and version2 query params required.'}, status=status.HTTP_400_BAD_REQUEST)
            v1 = CodeVersion.objects.get(pk=version1_id, project_id=project_pk)
            v2 = CodeVersion.objects.get(pk=version2_id, project_id=project_pk)
            v1_lines = set(v1.content.splitlines())
            v2_lines = set(v2.content.splitlines())
            added = v2_lines - v1_lines
            removed = v1_lines - v2_lines
            return Response({
                'version1': CodeVersionSerializer(v1).data,
                'version2': CodeVersionSerializer(v2).data,
                'added': list(added),
                'removed': list(removed),
                'added_count': len(added),
                'removed_count': len(removed),
            }, status=status.HTTP_200_OK)
        except CodeVersion.DoesNotExist:
            return Response({'error': 'Version not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DownloadProjectView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            project = Project.objects.get(pk=pk)
            if project.user != request.user and not project.members.filter(user=request.user).exists() and not project.is_public:
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            files = ProjectFile.objects.filter(project=project)
            buffer = io.BytesIO()
            with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED) as zf:
                for f in files:
                    file_path = f.file_path if f.file_path else f.filename
                    zf.writestr(file_path, f.content)
            buffer.seek(0)
            response = HttpResponse(buffer.getvalue(), content_type='application/zip')
            response['Content-Disposition'] = f'attachment; filename="{project.name}.zip"'
            return response
        except Project.DoesNotExist:
            return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class UploadSourceFileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            project = Project.objects.get(pk=pk)
            if project.user != request.user and not project.members.filter(user=request.user, role__in=['editor', 'admin']).exists():
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            uploaded_file = request.FILES.get('file')
            if not uploaded_file:
                return Response({'error': 'No file provided.'}, status=status.HTTP_400_BAD_REQUEST)
            content = uploaded_file.read().decode('utf-8', errors='replace')
            filename = uploaded_file.name
            ext_map = {
                '.py': 'python', '.js': 'javascript', '.ts': 'typescript',
                '.java': 'java', '.c': 'c', '.cpp': 'cpp', '.go': 'go',
                '.rs': 'rust', '.sql': 'sql', '.html': 'html', '.css': 'css',
            }
            _, ext = os.path.splitext(filename)
            language = ext_map.get(ext.lower(), '')
            file_obj, created = ProjectFile.objects.update_or_create(
                project=project, filename=filename,
                defaults={
                    'content': content,
                    'file_path': filename,
                    'language': language,
                }
            )
            if not created:
                file_obj.version += 1
                file_obj.save(update_fields=['version'])
            CodeVersion.objects.create(
                project=project,
                file=file_obj,
                version_number=file_obj.version,
                content=content,
                created_by=request.user,
                message=f'Uploaded {filename}',
            )
            return Response(ProjectFileSerializer(file_obj).data, status=status.HTTP_201_CREATED)
        except Project.DoesNotExist:
            return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SavedProjectViewSet(viewsets.ModelViewSet):
    serializer_class = SavedProjectSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SavedProject.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        try:
            project_id = request.data.get('project')
            if SavedProject.objects.filter(user=request.user, project_id=project_id).exists():
                return Response({'error': 'Project already saved.'}, status=status.HTTP_400_BAD_REQUEST)
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            instance.delete()
            return Response({'message': 'Project unsaved successfully.'}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
