"""Main URL map. Every API lives under /api/ ."""
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.generic import TemplateView
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

from apps.core.views import api_root, health_check, store_config

admin.site.site_header = "NovaCart Administration"
admin.site.site_title = "NovaCart Admin"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", api_root, name="api-root"),
    path("api/health/", health_check, name="health"),
    path("api/store-config/", store_config, name="store-config"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/", include("apps.products.urls")),
    path("api/", include("apps.orders.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
    path("api/support/", include("apps.support.urls")),
    path("api/analytics/", include("apps.analytics.urls")),
    # Interactive API documentation (great for your presentation!)
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    # React website (homepage and all other pages)
    re_path(r"^(?!api/|admin/|static/|assets/).*$",
            TemplateView.as_view(template_name="index.html")),
]