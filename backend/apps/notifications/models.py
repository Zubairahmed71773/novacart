from django.conf import settings
from django.db import models


class Notification(models.Model):
    KINDS = [("order", "Order"), ("promo", "Promotion"), ("system", "System"), ("support", "Support")]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=150)
    message = models.CharField(max_length=500)
    kind = models.CharField(max_length=20, choices=KINDS, default="system")
    link = models.CharField(max_length=255, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} - {self.title}"
