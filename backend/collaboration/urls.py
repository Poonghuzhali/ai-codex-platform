from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'comments', views.CommentViewSet, basename='comment')
router.register(r'reviews', views.ReviewViewSet, basename='review')
router.register(r'activities', views.ActivityLogViewSet, basename='activity')

urlpatterns = [
    path('', include(router.urls)),
    path('reviews/<int:review_pk>/comments/', views.ReviewCommentViewSet.as_view({
        'get': 'list', 'post': 'create',
    }), name='review-comments-list'),
    path('reviews/<int:review_pk>/comments/<int:pk>/', views.ReviewCommentViewSet.as_view({
        'get': 'retrieve', 'put': 'update', 'delete': 'destroy',
    }), name='review-comments-detail'),
    path('projects/<int:pk>/share/', views.ShareProjectView.as_view(), name='share-project'),
    path('projects/<int:pk>/members/', views.ProjectMembersView.as_view(), name='project-members'),
]
