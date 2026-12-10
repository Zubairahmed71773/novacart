from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Count, DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.core.emails import send_email

from .models import Address
from .serializers import (
    AddressSerializer, AdminUserSerializer, ChangePasswordSerializer, LoginSerializer,
    PasswordResetConfirmSerializer, PasswordResetRequestSerializer, RegisterSerializer, UserSerializer,
)
from .tokens import (
    decode_uid, encode_uid, make_verification_token, password_reset_token, read_verification_token,
)

User = get_user_model()


def tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


def send_verification_email(user):
    link = f"{settings.FRONTEND_URL}/verify-email?token={make_verification_token(user)}"
    send_email(
        to=user.email,
        subject="Verify your NovaCart email",
        title=f"Welcome, {user.display_name}!",
        text="Thanks for joining NovaCart. Please confirm your email address to secure your account.\n\n"
             f"If the button does not work, open this link:\n{link}",
        button_text="Verify my email",
        button_url=link,
    )


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/ - create an account and log in immediately."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        send_verification_email(user)
        return Response({"user": UserSerializer(user).data, **tokens_for(user)}, status=status.HTTP_201_CREATED)


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/ - returns access + refresh tokens and the user."""

    serializer_class = LoginSerializer
    throttle_scope = "auth"


class LogoutView(APIView):
    """POST /api/auth/logout/ - blacklists the refresh token so it can't be reused."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh")).blacklist()
        except (TokenError, TypeError):
            pass  # already invalid - nothing to do
        return Response({"detail": "Logged out."})


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        payload = read_verification_token(request.data.get("token", ""))
        if not payload:
            return Response({"detail": "This verification link is invalid or has expired."}, status=400)
        user = User.objects.filter(pk=payload["uid"], email=payload["email"]).first()
        if not user:
            return Response({"detail": "Account not found."}, status=404)
        if not user.is_email_verified:
            user.is_email_verified = True
            user.save(update_fields=["is_email_verified"])
        return Response({"detail": "Email verified successfully.", "user": UserSerializer(user).data})


class ResendVerificationView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_scope = "auth"

    def post(self, request):
        if request.user.is_email_verified:
            return Response({"detail": "Your email is already verified."})
        send_verification_email(request.user)
        return Response({"detail": "Verification email sent."})


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=serializer.validated_data["email"], is_active=True).first()
        if user:
            link = (
                f"{settings.FRONTEND_URL}/reset-password?uid={encode_uid(user)}"
                f"&token={password_reset_token.make_token(user)}"
            )
            send_email(
                to=user.email,
                subject="Reset your NovaCart password",
                title="Password reset request",
                text="We received a request to reset your password. This link can be used once.\n\n"
                     f"If the button does not work, open this link:\n{link}\n\n"
                     "If you did not ask for this, you can safely ignore this email.",
                button_text="Choose a new password",
                button_url=link,
            )
        # Same answer either way, so attackers can't discover which emails exist.
        return Response({"detail": "If that email exists, a reset link has been sent."})


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = User.objects.filter(pk=decode_uid(data["uid"])).first()
        if not user or not password_reset_token.check_token(user, data["token"]):
            return Response({"detail": "This reset link is invalid or has expired."}, status=400)

        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError

        try:
            validate_password(data["password"], user=user)
        except ValidationError as exc:
            return Response({"password": exc.messages}, status=400)
        user.set_password(data["password"])
        user.save(update_fields=["password"])
        return Response({"detail": "Password updated. You can now log in."})


class MeView(generics.RetrieveUpdateAPIView):
    """GET / PATCH /api/auth/me/ - the logged-in user's profile."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password changed successfully."})


class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        # Users only ever see their own addresses.
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        is_first = not Address.objects.filter(user=self.request.user).exists()
        serializer.save(user=self.request.user, is_default=serializer.validated_data.get("is_default") or is_first)


class AdminUserViewSet(viewsets.ModelViewSet):
    """Admin dashboard: list customers, activate/deactivate, promote to staff."""

    serializer_class = AdminUserSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ["get", "patch", "delete"]
    search_fields = ["email", "full_name", "phone"]
    filterset_fields = ["is_active", "is_staff", "is_email_verified"]
    ordering_fields = ["date_joined", "order_count", "total_spent"]

    def get_queryset(self):
        return User.objects.annotate(
            order_count=Count("orders", distinct=True),
            total_spent=Coalesce(
                Sum("orders__total", filter=~Q(orders__status="cancelled")),
                Value(0),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
        ).order_by("-date_joined")

    def perform_destroy(self, instance):
        if instance == self.request.user:
            from rest_framework.exceptions import ValidationError

            raise ValidationError("You cannot delete your own account here.")
        instance.delete()
