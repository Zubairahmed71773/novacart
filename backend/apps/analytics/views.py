"""
Sales analytics for the admin dashboard - one request returns everything
the dashboard needs (KPIs, revenue chart, top products, etc.).
"""
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Avg, Count, F, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order, OrderItem
from apps.products.models import Product

User = get_user_model()


def _pct_change(current, previous):
    if not previous:
        return 100.0 if current else 0.0
    return round((float(current) - float(previous)) / float(previous) * 100, 1)


class DashboardView(APIView):
    """GET /api/analytics/dashboard/?days=30"""

    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            days = max(7, min(int(request.query_params.get("days", 30)), 365))
        except ValueError:
            days = 30
        now = timezone.now()
        start = now - timedelta(days=days)
        prev_start = start - timedelta(days=days)

        valid = Order.objects.exclude(status="cancelled")
        current = valid.filter(created_at__gte=start)
        previous = valid.filter(created_at__gte=prev_start, created_at__lt=start)

        revenue = current.aggregate(s=Sum("total"))["s"] or Decimal("0")
        prev_revenue = previous.aggregate(s=Sum("total"))["s"] or Decimal("0")
        orders = current.count()
        prev_orders = previous.count()
        new_customers = User.objects.filter(date_joined__gte=start, is_staff=False).count()
        prev_customers = User.objects.filter(date_joined__gte=prev_start, date_joined__lt=start, is_staff=False).count()

        # Revenue per day (fill missing days with 0 so the chart has no gaps)
        daily_rows = (
            current.annotate(day=TruncDate("created_at")).values("day")
            .annotate(revenue=Sum("total"), orders=Count("id")).order_by("day")
        )
        daily_map = {row["day"]: row for row in daily_rows}
        revenue_by_day = []
        for i in range(days, -1, -1):
            day = (now - timedelta(days=i)).date()
            row = daily_map.get(day)
            revenue_by_day.append({
                "date": day.isoformat(),
                "revenue": float(row["revenue"]) if row else 0,
                "orders": row["orders"] if row else 0,
            })

        items = OrderItem.objects.filter(order__in=current)
        top_products = (
            items.values("product_id", "product_name", "product_image")
            .annotate(quantity=Sum("quantity"), revenue=Sum("line_total"))
            .order_by("-revenue")[:6]
        )
        sales_by_category = (
            items.filter(product__isnull=False)
            .values(name=F("product__category__name"))
            .annotate(revenue=Sum("line_total"))
            .order_by("-revenue")
        )
        sales_by_vendor = (
            items.filter(vendor__isnull=False)
            .values(name=F("vendor__name"))
            .annotate(revenue=Sum("line_total"))
            .order_by("-revenue")[:6]
        )
        orders_by_status = Order.objects.values("status").annotate(count=Count("id")).order_by("status")

        low_stock = Product.objects.filter(is_active=True, stock__lte=F("low_stock_threshold")).order_by("stock")[:8]
        recent_orders = Order.objects.order_by("-created_at")[:8]

        return Response({
            "period_days": days,
            "kpis": {
                "revenue": float(revenue),
                "revenue_change": _pct_change(revenue, prev_revenue),
                "orders": orders,
                "orders_change": _pct_change(orders, prev_orders),
                "avg_order_value": float(current.aggregate(a=Avg("total"))["a"] or 0),
                "new_customers": new_customers,
                "customers_change": _pct_change(new_customers, prev_customers),
                "total_customers": User.objects.filter(is_staff=False).count(),
                "total_products": Product.objects.filter(is_active=True).count(),
                "pending_orders": Order.objects.filter(status__in=["pending", "confirmed", "processing"]).count(),
                "lifetime_revenue": float(valid.aggregate(s=Sum("total"))["s"] or 0),
            },
            "revenue_by_day": revenue_by_day,
            "top_products": [
                {**p, "revenue": float(p["revenue"] or 0)} for p in top_products
            ],
            "sales_by_category": [{"name": c["name"], "revenue": float(c["revenue"] or 0)} for c in sales_by_category],
            "sales_by_vendor": [{"name": v["name"], "revenue": float(v["revenue"] or 0)} for v in sales_by_vendor],
            "orders_by_status": list(orders_by_status),
            "low_stock": [
                {"id": p.id, "name": p.name, "slug": p.slug, "stock": p.stock, "image": p.image} for p in low_stock
            ],
            "recent_orders": [
                {
                    "id": o.id, "order_number": o.order_number, "full_name": o.full_name, "total": float(o.total),
                    "status": o.status, "created_at": o.created_at,
                }
                for o in recent_orders
            ],
        })
