from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from django.db.models import Q
from django.contrib.auth import get_user_model

from .models import Comment, Review, ReviewComment, ActivityLog
from .serializers import (
    CommentSerializer,
    ReviewSerializer,
    ReviewCommentSerializer,
    ActivityLogSerializer,
)

User = get_user_model()


class CommentViewSet(viewsets.ModelViewSet):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = Comment.objects.filter(parent__isnull=True)
        project_id = self.request.query_params.get('project')
        file_id = self.request.query_params.get('file')
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        if file_id:
            queryset = queryset.filter(file_id=file_id)
        return queryset

    def perform_create(self, serializer):
        comment = serializer.save(user=self.request.user)
        ActivityLog.objects.create(
            user=self.request.user,
            project=comment.project,
            action='commented',
            description=f"Commented on project: {comment.project.name}",
        )

    def create(self, request, *args, **kwargs):
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            if instance.user != request.user:
                return Response({'error': 'You can only edit your own comments.'}, status=status.HTTP_403_FORBIDDEN)
            serializer = self.get_serializer(instance, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            if instance.user != request.user and not request.user.is_staff:
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            instance.delete()
            return Response({'message': 'Comment deleted.'}, status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = Review.objects.filter(
            Q(project__user=user) | Q(reviewer=user)
        ).distinct()
        project_id = self.request.query_params.get('project')
        review_status = self.request.query_params.get('status')
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        if review_status:
            queryset = queryset.filter(status=review_status)
        return queryset

    def perform_create(self, serializer):
        review = serializer.save(reviewer=self.request.user)
        ActivityLog.objects.create(
            user=self.request.user,
            project=review.project,
            action='reviewed',
            description=f"Created a code review for: {review.project.name}",
        )

    def create(self, request, *args, **kwargs):
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        try:
            review = self.get_object()
            if review.project.user != request.user and review.reviewer != request.user:
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            review.status = 'approved'
            review.save(update_fields=['status'])
            return Response(ReviewSerializer(review).data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    def request_changes(self, request, pk=None):
        try:
            review = self.get_object()
            if review.reviewer != request.user:
                return Response({'error': 'Only the reviewer can request changes.'}, status=status.HTTP_403_FORBIDDEN)
            review.status = 'changes_requested'
            review.content = request.data.get('content', review.content)
            review.save(update_fields=['status', 'content'])
            return Response(ReviewSerializer(review).data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ReviewCommentViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewCommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        review_id = self.kwargs.get('review_pk')
        if review_id:
            return ReviewComment.objects.filter(review_id=review_id)
        return ReviewComment.objects.none()

    def perform_create(self, serializer):
        review_id = self.kwargs.get('review_pk')
        if review_id:
            review = Review.objects.get(pk=review_id)
            serializer.save(user=self.request.user, review=review)
        else:
            serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        try:
            review_id = self.kwargs.get('review_pk')
            if not review_id:
                return Response({'error': 'Review ID required.'}, status=status.HTTP_400_BAD_REQUEST)
            review = Review.objects.get(pk=review_id)
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(user=request.user, review=review)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Review.DoesNotExist:
            return Response({'error': 'Review not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ActivityLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = ActivityLog.objects.filter(
            Q(user=user) | Q(project__user=user) | Q(project__members__user=user)
        ).distinct()
        project_id = self.request.query_params.get('project')
        action = self.request.query_params.get('action')
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        if action:
            queryset = queryset.filter(action=action)
        return queryset


class ShareProjectView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            from workspace.models import Project, ProjectMember
            project = Project.objects.get(pk=pk)
            if project.user != request.user and not project.members.filter(user=request.user, role='admin').exists():
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            email = request.data.get('email')
            role = request.data.get('role', 'viewer')
            if not email:
                return Response({'error': 'Email is required.'}, status=status.HTTP_400_BAD_REQUEST)
            try:
                user_to_add = User.objects.get(email=email)
            except User.DoesNotExist:
                return Response({'error': f'User with email {email} not found.'}, status=status.HTTP_404_NOT_FOUND)
            if ProjectMember.objects.filter(project=project, user=user_to_add).exists():
                return Response({'error': 'User is already a member.'}, status=status.HTTP_400_BAD_REQUEST)
            member = ProjectMember.objects.create(
                project=project,
                user=user_to_add,
                role=role,
            )
            ActivityLog.objects.create(
                user=request.user,
                project=project,
                action='shared',
                description=f"Shared project with {email} as {role}",
            )
            return Response({
                'message': f'Project shared with {email} as {role}.',
                'member': {
                    'id': member.id,
                    'user_id': user_to_add.id,
                    'email': user_to_add.email,
                    'role': role,
                }
            }, status=status.HTTP_201_CREATED)
        except Project.DoesNotExist:
            return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ProjectMembersView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            from workspace.models import Project, ProjectMember
            project = Project.objects.get(pk=pk)
            if project.user != request.user and not project.members.filter(user=request.user).exists() and not project.is_public:
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            members = ProjectMember.objects.filter(project=project)
            member_data = []
            for member in members:
                member_data.append({
                    'id': member.id,
                    'user_id': member.user.id,
                    'email': member.user.email,
                    'username': member.user.username,
                    'role': member.role,
                    'joined_at': member.joined_at.isoformat(),
                })
            owner = project.user
            member_data.insert(0, {
                'id': None,
                'user_id': owner.id,
                'email': owner.email,
                'username': owner.username,
                'role': 'owner',
                'joined_at': project.created_at.isoformat(),
            })
            return Response({
                'project': project.name,
                'members': member_data,
                'total': len(member_data),
            }, status=status.HTTP_200_OK)
        except Project.DoesNotExist:
            return Response({'error': 'Project not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
