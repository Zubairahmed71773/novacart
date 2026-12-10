from django.contrib.auth import get_user_model
from django.db.models import Count, Max, Q
from rest_framework import mixins, permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.emails import send_email
from apps.notifications.utils import notify

from .bot import FALLBACK, bot_reply
from .models import ChatMessage, ContactMessage

User = get_user_model()


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "email", "subject", "message", "is_resolved", "created_at"]
        read_only_fields = ["is_resolved", "created_at"]


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ["id", "sender", "text", "created_at"]


class ContactView(APIView):
    """POST /api/support/contact/ - public contact form (rate limited)."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "contact"

    def post(self, request):
        serializer = ContactMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        msg = serializer.save()
        send_email(
            to=msg.email,
            subject="We received your message",
            title=f"Thanks, {msg.name}!",
            text=f"We got your message about \"{msg.subject}\" and will reply within 24 hours.",
        )
        return Response({"detail": "Message sent. We'll get back to you soon!"}, status=201)


class ChatView(APIView):
    """GET / POST /api/support/chat/ - the logged-in customer's conversation."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        messages = ChatMessage.objects.filter(customer=request.user)
        messages.filter(sender__in=["agent", "bot"], is_read=False).update(is_read=True)
        return Response(ChatMessageSerializer(messages.order_by("created_at")[:200], many=True).data)

    def post(self, request):
        text = str(request.data.get("text", "")).strip()[:2000]
        if not text:
            return Response({"detail": "Message cannot be empty."}, status=400)
        ChatMessage.objects.create(customer=request.user, sender="user", text=text)
        reply = bot_reply(text)
        # Don't spam the fallback message if the bot already said it recently.
        last_bot = ChatMessage.objects.filter(customer=request.user, sender="bot").last()
        if not (reply == FALLBACK and last_bot and last_bot.text == FALLBACK):
            ChatMessage.objects.create(customer=request.user, sender="bot", text=reply, is_read=True)
        messages = ChatMessage.objects.filter(customer=request.user).order_by("created_at")
        return Response(ChatMessageSerializer(messages[:200], many=True).data, status=201)


# ---- Admin -----------------------------------------------------------------------
class AdminContactViewSet(mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class = ContactMessageSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = ContactMessage.objects.all()
    filterset_fields = ["is_resolved"]


class AdminChatViewSet(viewsets.ViewSet):
    """
    GET  /api/support/admin/chats/            -> list of conversations
    GET  /api/support/admin/chats/{user_id}/  -> messages with one customer
    POST /api/support/admin/chats/{user_id}/reply/ {"text": "..."}
    """

    permission_classes = [permissions.IsAdminUser]

    def list(self, request):
        users = (
            User.objects.annotate(
                last_message_at=Max("chat_messages__created_at"),
                unread=Count("chat_messages", filter=Q(chat_messages__sender="user", chat_messages__is_read=False)),
            )
            .filter(last_message_at__isnull=False)
            .order_by("-last_message_at")
        )
        data = []
        for u in users[:100]:
            last = ChatMessage.objects.filter(customer=u).last()
            data.append({
                "user_id": u.id, "email": u.email, "name": u.display_name, "unread": u.unread,
                "last_message": last.text if last else "", "last_message_at": u.last_message_at,
            })
        return Response(data)

    def retrieve(self, request, pk=None):
        messages = ChatMessage.objects.filter(customer_id=pk)
        messages.filter(sender="user", is_read=False).update(is_read=True)
        return Response(ChatMessageSerializer(messages.order_by("created_at"), many=True).data)

    @action(detail=True, methods=["post"])
    def reply(self, request, pk=None):
        customer = User.objects.filter(pk=pk).first()
        text = str(request.data.get("text", "")).strip()[:2000]
        if not customer or not text:
            return Response({"detail": "Customer and text are required."}, status=400)
        ChatMessage.objects.create(customer=customer, sender="agent", text=text)
        notify(customer, "Support replied 💬", text[:120], kind="support", link="?chat=open")
        return self.retrieve(request, pk)
