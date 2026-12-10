"""
Secure, expiring tokens for email verification and password reset.

- Email verification uses Django's signing (HMAC with SECRET_KEY), valid for 3 days.
- Password reset uses Django's built-in PasswordResetTokenGenerator, which becomes
  invalid automatically as soon as the password changes (one-time use).
"""
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core import signing
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

VERIFY_SALT = "novacart.email-verification"
VERIFY_MAX_AGE = 60 * 60 * 24 * 3  # 3 days

password_reset_token = PasswordResetTokenGenerator()


def make_verification_token(user) -> str:
    return signing.dumps({"uid": user.pk, "email": user.email}, salt=VERIFY_SALT)


def read_verification_token(token: str):
    """Returns the payload dict, or None if the token is invalid / expired."""
    try:
        return signing.loads(token, salt=VERIFY_SALT, max_age=VERIFY_MAX_AGE)
    except signing.BadSignature:
        return None


def encode_uid(user) -> str:
    return urlsafe_base64_encode(force_bytes(user.pk))


def decode_uid(uidb64: str):
    try:
        return int(force_str(urlsafe_base64_decode(uidb64)))
    except (TypeError, ValueError, OverflowError):
        return None
