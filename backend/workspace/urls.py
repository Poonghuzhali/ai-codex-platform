from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'projects', views.ProjectViewSet, basename='project')
router.register(r'saved', views.SavedProjectViewSet, basename='saved-project')

urlpatterns = [
    path('', include(router.urls)),
    path('projects/<int:project_pk>/files/', views.ProjectFileViewSet.as_view({
        'get': 'list', 'post': 'create',
    }), name='project-files-list'),
    path('projects/<int:project_pk>/files/<int:pk>/', views.ProjectFileViewSet.as_view({
        'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy',
    }), name='project-files-detail'),
    path('projects/<int:project_pk>/members/', views.ProjectMemberViewSet.as_view({
        'get': 'list', 'post': 'create',
    }), name='project-members-list'),
    path('projects/<int:project_pk>/members/<int:pk>/', views.ProjectMemberViewSet.as_view({
        'get': 'retrieve', 'delete': 'destroy',
    }), name='project-members-detail'),
    path('projects/<int:project_pk>/versions/', views.CodeVersionViewSet.as_view({
        'get': 'list', 'post': 'create',
    }), name='project-versions-list'),
    path('projects/<int:project_pk>/versions/<int:pk>/', views.CodeVersionViewSet.as_view({
        'get': 'retrieve',
    }), name='project-versions-detail'),
    path('projects/<int:project_pk>/versions/diff/', views.CodeVersionViewSet.as_view({
        'get': 'diff',
    }), name='project-versions-diff'),
    path('projects/<int:pk>/download/', views.DownloadProjectView.as_view(), name='project-download'),
    path('projects/<int:pk>/upload/', views.UploadSourceFileView.as_view(), name='project-upload'),
]
