from django.urls import path
from . import views

urlpatterns = [
    path('users/', views.AdminUserManagementView.as_view(), name='admin-users'),
    path('projects/', views.AdminProjectManagementView.as_view(), name='admin-projects'),
    path('ai-usage/', views.AIUsageStatisticsView.as_view(), name='admin-ai-usage'),
    path('reviews/', views.ReviewStatisticsView.as_view(), name='admin-reviews'),
    path('settings/', views.SystemSettingsView.as_view(), name='admin-settings'),
]
