from django.urls import path
from . import views

urlpatterns = [
    path('explain/', views.ExplainCodeView.as_view(), name='explain_code'),
    path('bugs/', views.FindBugsView.as_view(), name='find_bugs'),
    path('fix-bugs/', views.FixBugsView.as_view(), name='fix_bugs'),
    path('optimize/', views.OptimizeCodeView.as_view(), name='optimize_code'),
    path('generate/', views.GenerateCodeView.as_view(), name='generate_code'),
    path('convert/', views.ConvertCodeView.as_view(), name='convert_code'),
    path('comments/', views.GenerateCommentsView.as_view(), name='generate_comments'),
    path('documentation/', views.GenerateDocumentationView.as_view(), name='generate_documentation'),
    path('test-cases/', views.GenerateTestCasesView.as_view(), name='generate_test_cases'),
    path('sql/', views.GenerateSQLQueryView.as_view(), name='generate_sql'),
    path('explain-error/', views.ExplainErrorView.as_view(), name='explain_error'),
    path('security/', views.DetectSecurityIssuesView.as_view(), name='detect_security'),
    path('quality/', views.CodeQualityScoreView.as_view(), name='code_quality'),
    path('complexity/', views.ComplexityAnalysisView.as_view(), name='complexity_analysis'),
    path('review/', views.AICodeReviewView.as_view(), name='ai_code_review'),
    path('stats/', views.AIUsageStatsView.as_view(), name='ai_usage_stats'),
]
