import os
from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView
from django.views.static import serve as static_serve

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/accounts/', include('accounts.urls')),
    path('api/workspace/', include('workspace.urls')),
    path('api/ai/', include('ai_engine.urls')),
    path('api/collaboration/', include('collaboration.urls')),
    path('api/admin-panel/', include('admin_panel.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
else:
    frontend_dir = os.path.join(settings.BASE_DIR, 'frontend_dist')

    def serve_frontend(request, path=''):
        index_path = os.path.join(frontend_dir, 'index.html')
        return static_serve(request, 'index.html', document_root=frontend_dir)

    def serve_frontend_assets(request, path=''):
        return static_serve(request, path, document_root=frontend_dir)

    urlpatterns += [
        re_path(r'^assets/(?P<path>.*)$', serve_frontend_assets, name='frontend-assets'),
        re_path(r'^(?!api/|admin/).*$', serve_frontend, name='frontend'),
    ]
