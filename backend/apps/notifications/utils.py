def notify(user, title: str, message: str, kind: str = "system", link: str = ""):
    """Create an in-app notification. The frontend polls for new ones every 20 seconds."""
    if not user:
        return None
    from .models import Notification

    return Notification.objects.create(user=user, title=title, message=message, kind=kind, link=link)
