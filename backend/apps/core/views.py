from django.conf import settings
from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def api_root(request):
    return Response(
        {
            "name": "NovaCart API",
            "status": "running",
            "docs": request.build_absolute_uri("/api/docs/"),
            "admin": request.build_absolute_uri("/admin/"),
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Used by Docker / Render to know the server is alive."""
    try:
        connection.ensure_connection()
        db_ok = True
    except Exception:
        db_ok = False
    return Response({"status": "ok" if db_ok else "degraded", "database": db_ok})


@api_view(["GET"])
@permission_classes([AllowAny])
def store_config(request):
    """Public store settings so the frontend shows the same totals as checkout."""
    store = settings.STORE
    return Response(
        {
            "name": store["NAME"],
            "currency": store["CURRENCY"],
            "tax_rate": float(store["TAX_RATE"]),
            "shipping_fee": float(store["SHIPPING_FEE"]),
            "free_shipping_threshold": float(store["FREE_SHIPPING_THRESHOLD"]),
        }
    )
