from rest_framework import serializers
from .models import Comment, Review, ReviewComment, ActivityLog
from accounts.serializers import UserSerializer


class CommentSerializer(serializers.ModelSerializer):
    user_detail = UserSerializer(source='user', read_only=True)
    replies = serializers.SerializerMethodField()
    replies_count = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = [
            'id', 'user', 'project', 'file', 'content', 'parent',
            'created_at', 'updated_at', 'user_detail', 'replies', 'replies_count',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'user']

    def get_replies(self, obj):
        if obj.parent is None:
            replies = obj.replies.all()
            return CommentSerializer(replies, many=True, context=self.context).data
        return []

    def get_replies_count(self, obj):
        return obj.replies.count() if obj.parent is None else 0


class ReviewCommentSerializer(serializers.ModelSerializer):
    user_detail = UserSerializer(source='user', read_only=True)

    class Meta:
        model = ReviewComment
        fields = ['id', 'review', 'user', 'content', 'line_number', 'created_at', 'user_detail']
        read_only_fields = ['id', 'created_at', 'user']


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_detail = UserSerializer(source='reviewer', read_only=True)
    review_comments = ReviewCommentSerializer(many=True, read_only=True)
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            'id', 'project', 'reviewer', 'status', 'content',
            'created_at', 'reviewer_detail', 'review_comments', 'comments_count',
        ]
        read_only_fields = ['id', 'created_at', 'reviewer']

    def get_comments_count(self, obj):
        return obj.review_comments.count()


class ActivityLogSerializer(serializers.ModelSerializer):
    user_detail = UserSerializer(source='user', read_only=True)

    class Meta:
        model = ActivityLog
        fields = ['id', 'user', 'project', 'action', 'description', 'created_at', 'user_detail']
        read_only_fields = ['id', 'created_at', 'user']
