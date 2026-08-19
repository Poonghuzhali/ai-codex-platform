from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Count, Q, Sum
from django.utils import timezone
from datetime import timedelta

from accounts.models import User
from workspace.models import Project, ProjectFile
from ai_engine.models import AIRequest
from collaboration.models import Review
from .serializers import (
    AdminUserActionSerializer,
    SystemSettingsSerializer,
)


# In-memory platform settings (in production, use a database model)
_platform_settings = {
    'site_name': 'AI Code Platform',
    'maintenance_mode': False,
    'allow_registration': True,
    'max_upload_size_mb': 50,
    'ai_requests_limit_per_day': 100,
    'default_user_role': 'developer',
    'allowed_file_extensions': ['.py', '.js', '.ts', '.java', '.c', '.cpp', '.go', '.rs', '.sql', '.html', '.css'],
}


class AdminUserManagementView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            users = User.objects.all().order_by('-date_joined')
            search = request.query_params.get('search', '')
            role = request.query_params.get('role', '')
            is_active = request.query_params.get('active', '')
            if search:
                users = users.filter(
                    Q(email__icontains=search) |
                    Q(username__icontains=search) |
                    Q(first_name__icontains=search) |
                    Q(last_name__icontains=search)
                )
            if role:
                users = users.filter(role=role)
            if is_active is not None and is_active != '':
                users = users.filter(is_active=is_active.lower() == 'true')
            page_size = 20
            page = int(request.query_params.get('page', 1))
            total = users.count()
            start = (page - 1) * page_size
            end = start + page_size
            users_page = users[start:end]
            user_data = []
            for u in users_page:
                user_data.append({
                    'id': u.id,
                    'email': u.email,
                    'username': u.username,
                    'full_name': u.full_name,
                    'role': u.role,
                    'is_active': u.is_active,
                    'is_verified': u.is_verified,
                    'date_joined': u.date_joined.isoformat(),
                    'last_login': u.last_login.isoformat() if u.last_login else None,
                    'projects_count': u.projects.count(),
                    'ai_requests_count': u.ai_requests.count(),
                })
            return Response({
                'users': user_data,
                'total': total,
                'page': page,
                'pages': (total + page_size - 1) // page_size,
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def post(self, request):
        try:
            serializer = AdminUserActionSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            user_id = serializer.validated_data['user_id']
            action = serializer.validated_data['action']
            try:
                target_user = User.objects.get(pk=user_id)
            except User.DoesNotExist:
                return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
            if target_user.is_staff and action == 'delete':
                return Response({'error': 'Cannot delete admin users.'}, status=status.HTTP_400_BAD_REQUEST)
            if action == 'activate':
                target_user.is_active = True
                target_user.save(update_fields=['is_active'])
                return Response({'message': f'User {target_user.email} activated.'}, status=status.HTTP_200_OK)
            elif action == 'deactivate':
                target_user.is_active = False
                target_user.save(update_fields=['is_active'])
                return Response({'message': f'User {target_user.email} deactivated.'}, status=status.HTTP_200_OK)
            elif action == 'delete':
                target_user.is_active = False
                target_user.save(update_fields=['is_active'])
                return Response({'message': f'User {target_user.email} deactivated (soft delete).'}, status=status.HTTP_200_OK)
            return Response({'error': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def delete(self, request):
        try:
            user_id = request.query_params.get('user_id')
            if not user_id:
                return Response({'error': 'user_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
            try:
                target_user = User.objects.get(pk=user_id)
            except User.DoesNotExist:
                return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
            if target_user.is_staff:
                return Response({'error': 'Cannot delete admin users.'}, status=status.HTTP_400_BAD_REQUEST)
            target_user.is_active = False
            target_user.save(update_fields=['is_active'])
            return Response({'message': f'User {target_user.email} deactivated.'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AdminProjectManagementView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            projects = Project.objects.all().order_by('-created_at')
            search = request.query_params.get('search', '')
            language = request.query_params.get('language', '')
            if search:
                projects = projects.filter(
                    Q(name__icontains=search) | Q(description__icontains=search) | Q(user__email__icontains=search)
                )
            if language:
                projects = projects.filter(language=language)
            page_size = 20
            page = int(request.query_params.get('page', 1))
            total = projects.count()
            start = (page - 1) * page_size
            end = start + page_size
            projects_page = projects[start:end]
            from workspace.serializers import ProjectSerializer
            serializer = ProjectSerializer(projects_page, many=True)
            return Response({
                'projects': serializer.data,
                'total': total,
                'page': page,
                'pages': (total + page_size - 1) // page_size,
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def delete(self, request):
        try:
            project_id = request.data.get('project_id')
            if not project_id:
                return Response({'error': 'project_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
            try:
                project = Project.objects.get(pk=project_id)
            except Project.DoesNotExist:
                return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
            project.delete()
            return Response({'message': 'Project deleted successfully.'}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AIUsageStatisticsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            period = request.query_params.get('period', 'daily')
            today = timezone.now().date()
            if period == 'daily':
                days = 30
            elif period == 'weekly':
                days = 91
            else:
                days = 365
            stats = []
            for i in range(days):
                date = today - timedelta(days=i)
                day_requests = AIRequest.objects.filter(created_at__date=date)
                stats.append({
                    'date': date.isoformat(),
                    'requests': day_requests.count(),
                    'tokens': day_requests.aggregate(total=Sum('tokens_used'))['total'] or 0,
                    'unique_users': day_requests.values('user').distinct().count(),
                })
            top_features = AIRequest.objects.values('request_type').annotate(
                count=Count('id')
            ).order_by('-count')[:10]
            top_languages = AIRequest.objects.values('language').annotate(
                count=Count('id')
            ).order_by('-count')[:10]
            total_requests = AIRequest.objects.count()
            total_tokens = AIRequest.objects.aggregate(total=Sum('tokens_used'))['total'] or 0
            unique_users = AIRequest.objects.values('user').distinct().count()
            return Response({
                'period': period,
                'stats': list(reversed(stats)),
                'top_features': list(top_features),
                'top_languages': list(top_languages),
                'summary': {
                    'total_requests': total_requests,
                    'total_tokens': total_tokens,
                    'unique_users': unique_users,
                }
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ReviewStatisticsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            total_reviews = Review.objects.count()
            approved = Review.objects.filter(status='approved').count()
            pending = Review.objects.filter(status='pending').count()
            changes_requested = Review.objects.filter(status='changes_requested').count()
            approval_rate = round(approved / max(total_reviews, 1) * 100, 1)
            today = timezone.now().date()
            daily_reviews = []
            for i in range(30):
                date = today - timedelta(days=i)
                day_reviews = Review.objects.filter(created_at__date=date)
                daily_reviews.append({
                    'date': date.isoformat(),
                    'total': day_reviews.count(),
                    'approved': day_reviews.filter(status='approved').count(),
                    'changes_requested': day_reviews.filter(status='changes_requested').count(),
                })
            top_reviewers = Review.objects.values('reviewer__email').annotate(
                count=Count('id')
            ).order_by('-count')[:10]
            most_reviewed_projects = Review.objects.values('project__name').annotate(
                count=Count('id')
            ).order_by('-count')[:10]
            return Response({
                'summary': {
                    'total_reviews': total_reviews,
                    'approved': approved,
                    'pending': pending,
                    'changes_requested': changes_requested,
                    'approval_rate': approval_rate,
                },
                'daily_reviews': list(reversed(daily_reviews)),
                'top_reviewers': list(top_reviewers),
                'most_reviewed_projects': list(most_reviewed_projects),
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SystemSettingsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            return Response(_platform_settings, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def put(self, request):
        try:
            global _platform_settings
            serializer = SystemSettingsSerializer(data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            _platform_settings.update(serializer.validated_data)
            return Response({
                'message': 'Settings updated successfully.',
                'settings': _platform_settings,
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
