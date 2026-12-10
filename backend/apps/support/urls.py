from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("admin/contacts", views.AdminContactViewSet, basename="admin-contact")
router.register("admin/chats", views.AdminChatViewSet, basename="admin-chat")

urlpatterns = [
    path("contact/", views.ContactView.as_view(), name="contact"),
    path("chat/", views.ChatView.as_view(), name="chat"),
    path("", include(router.urls)),
]
