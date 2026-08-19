from django.db import models
from django.conf import settings


class Project(models.Model):
    LANGUAGE_CHOICES = (
        ('python', 'Python'),
        ('javascript', 'JavaScript'),
        ('java', 'Java'),
        ('c', 'C'),
        ('cpp', 'C++'),
        ('go', 'Go'),
        ('rust', 'Rust'),
        ('typescript', 'TypeScript'),
        ('sql', 'SQL'),
        ('html', 'HTML'),
        ('css', 'CSS'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='projects')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    language = models.CharField(max_length=20, choices=LANGUAGE_CHOICES, default='python')
    is_public = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    thumbnail = models.ImageField(upload_to='thumbnails/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'projects'
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.name} ({self.language})"


class ProjectFile(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='files')
    filename = models.CharField(max_length=255)
    content = models.TextField(blank=True, default='')
    file_path = models.CharField(max_length=500, blank=True, default='')
    language = models.CharField(max_length=20, blank=True, default='')
    version = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'project_files'
        ordering = ['filename']
        unique_together = ['project', 'filename']

    def __str__(self):
        return f"{self.filename} in {self.project.name}"


class ProjectMember(models.Model):
    ROLE_CHOICES = (
        ('viewer', 'Viewer'),
        ('editor', 'Editor'),
        ('admin', 'Admin'),
    )

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='members')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='project_memberships')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='viewer')
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'project_members'
        unique_together = ['project', 'user']

    def __str__(self):
        return f"{self.user.email} - {self.project.name} ({self.role})"


class CodeVersion(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='versions')
    file = models.ForeignKey(ProjectFile, on_delete=models.CASCADE, null=True, blank=True, related_name='versions')
    version_number = models.IntegerField(default=1)
    content = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='code_versions')
    created_at = models.DateTimeField(auto_now_add=True)
    message = models.CharField(max_length=500, blank=True, default='')

    class Meta:
        db_table = 'code_versions'
        ordering = ['-created_at']

    def __str__(self):
        return f"v{self.version_number} - {self.project.name}"


class SavedProject(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='saved_projects')
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='saved_by')
    saved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'saved_projects'
        unique_together = ['user', 'project']

    def __str__(self):
        return f"{self.user.email} saved {self.project.name}"
