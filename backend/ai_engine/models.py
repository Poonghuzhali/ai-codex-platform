from django.db import models
from django.conf import settings


class AIRequest(models.Model):
    REQUEST_TYPE_CHOICES = (
        ('explain', 'Explain Code'),
        ('find_bugs', 'Find Bugs'),
        ('fix_bugs', 'Fix Bugs'),
        ('optimize', 'Optimize Code'),
        ('generate_comments', 'Generate Comments'),
        ('generate_docs', 'Generate Documentation'),
        ('generate_tests', 'Generate Tests'),
        ('generate_sql', 'Generate SQL'),
        ('explain_error', 'Explain Error'),
        ('security', 'Security Analysis'),
        ('quality', 'Code Quality'),
        ('complexity', 'Complexity Analysis'),
        ('review', 'AI Code Review'),
        ('convert', 'Code Conversion'),
        ('generate', 'Code Generation'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='ai_requests')
    request_type = models.CharField(max_length=30, choices=REQUEST_TYPE_CHOICES)
    input_code = models.TextField(blank=True, default='')
    output = models.TextField(blank=True, default='')
    language = models.CharField(max_length=30, blank=True, default='')
    tokens_used = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ai_requests'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} - {self.request_type} ({self.language})"


class AIUsageStats(models.Model):
    date = models.DateField(unique=True)
    total_requests = models.IntegerField(default=0)
    total_tokens = models.IntegerField(default=0)
    most_used_feature = models.CharField(max_length=50, blank=True, default='')

    class Meta:
        db_table = 'ai_usage_stats'
        ordering = ['-date']

    def __str__(self):
        return f"Stats for {self.date}"
