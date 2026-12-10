"""
Tiny email helper.

Emails are sent in a background thread so the API stays fast. In development
(no SMTP configured) Django prints them in the terminal - you can copy the
verification / reset links straight from there.
"""
import logging
import threading

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape

logger = logging.getLogger(__name__)


def _html_wrapper(title: str, body_html: str, button_text: str = "", button_url: str = "") -> str:
    button = ""
    if button_text and button_url:
        button = (
            f'<p style="margin:28px 0"><a href="{button_url}" '
            'style="background:#1c1917;color:#fff;padding:12px 22px;border-radius:999px;'
            f'text-decoration:none;font-weight:600">{button_text}</a></p>'
        )
    return f"""
    <div style="font-family:Arial,Helvetica,sans-serif;background:#faf8f5;padding:32px">
      <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:32px;border:1px solid #eee">
        <h1 style="font-family:Georgia,serif;color:#a86d1c;margin:0 0 8px">NovaCart</h1>
        <h2 style="color:#1c1917;margin:0 0 16px">{title}</h2>
        <div style="color:#44403c;line-height:1.6">{body_html}</div>
        {button}
        <p style="color:#a8a29e;font-size:12px;margin-top:32px">
          You received this email because you have an account at NovaCart (university project).
        </p>
      </div>
    </div>"""


def send_email(to: str, subject: str, text: str, title: str = "", button_text: str = "", button_url: str = ""):
    """Send a plain-text + HTML email without blocking the request."""

    def _send():
        try:
            message = EmailMultiAlternatives(subject, text, settings.DEFAULT_FROM_EMAIL, [to])
            # escape() stops any user-supplied text (like a name) from injecting HTML.
            html_body = escape(text).replace("\n", "<br>")
            message.attach_alternative(
                _html_wrapper(escape(title or subject), html_body, escape(button_text), button_url), "text/html"
            )
            message.send(fail_silently=False)
        except Exception:  # never crash the request because an email failed
            logger.exception("Could not send email to %s", to)

    threading.Thread(target=_send, daemon=True).start()
