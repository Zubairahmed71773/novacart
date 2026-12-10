from decimal import Decimal, InvalidOperation

from django.http import HttpResponse
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from . import services
from .invoice import build_invoice_pdf
from .models import Coupon, Order
from .serializers import (
    AdminOrderSerializer, CheckoutSerializer, CouponSerializer, OrderSerializer, StatusUpdateSerializer,
)


class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """
    GET  /api/orders/                -> my order history
    POST /api/orders/checkout/       -> place an order
    GET  /api/orders/{id}/           -> order details + tracking timeline
    POST /api/orders/{id}/cancel/    -> cancel (only pending / confirmed)
    GET  /api/orders/{id}/invoice/   -> PDF invoice
    GET  /api/orders/track/?order_number=..&email=..  -> public tracking
    """

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["status"]
    search_fields = ["order_number"]

    def get_queryset(self):
        qs = Order.objects.prefetch_related("items", "events")
        if self.request.user.is_staff and self.action == "invoice":
            return qs  # admins can download any invoice
        return qs.filter(user=self.request.user)

    @action(detail=False, methods=["post"])
    def checkout(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = services.create_order(request.user, serializer.validated_data)
        order = Order.objects.prefetch_related("items", "events").get(pk=order.pk)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if not order.can_cancel:
            return Response({"detail": "This order can no longer be cancelled."}, status=400)
        services.change_status(order, "cancelled", note="Cancelled by customer.")
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["get"])
    def invoice(self, request, pk=None):
        order = self.get_object()
        response = HttpResponse(build_invoice_pdf(order), content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="invoice-{order.order_number}.pdf"'
        return response

    @action(detail=False, methods=["get"], permission_classes=[permissions.AllowAny], throttle_classes=[AnonRateThrottle])
    def track(self, request):
        number = request.query_params.get("order_number", "").strip()
        email = request.query_params.get("email", "").strip()
        order = Order.objects.filter(order_number__iexact=number, email__iexact=email).prefetch_related("items", "events").first()
        if not number or not email or not order:
            return Response({"detail": "No order found with that number and email."}, status=404)
        return Response(OrderSerializer(order).data)


class CouponValidateViewSet(viewsets.ViewSet):
    """POST /api/coupons/validate/ {"code": "WELCOME10", "subtotal": 120}"""

    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=["post"])
    def validate(self, request):
        code = str(request.data.get("code", "")).strip()
        try:
            subtotal = Decimal(str(request.data.get("subtotal", "0")))
        except InvalidOperation:
            return Response({"detail": "Invalid subtotal."}, status=400)
        coupon = Coupon.objects.filter(code__iexact=code).first()
        if not coupon:
            return Response({"valid": False, "detail": "This coupon code does not exist."}, status=400)
        ok, message = coupon.check_valid(subtotal)
        if not ok:
            return Response({"valid": False, "detail": message}, status=400)
        return Response(
            {
                "valid": True,
                "code": coupon.code,
                "discount_type": coupon.discount_type,
                "value": str(coupon.value),
                "discount": str(coupon.discount_for(subtotal)),
                "description": coupon.description,
                "detail": message,
            }
        )


# ---- Admin ------------------------------------------------------------------------
class AdminOrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = AdminOrderSerializer
    permission_classes = [permissions.IsAdminUser]
    filterset_fields = ["status", "payment_status", "payment_method"]
    search_fields = ["order_number", "email", "full_name"]
    ordering_fields = ["created_at", "total"]

    def get_queryset(self):
        return Order.objects.select_related("user").prefetch_related("items", "events")

    @action(detail=True, methods=["post"], url_path="update-status")
    def update_status(self, request, pk=None):
        serializer = StatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        order = services.change_status(
            self.get_object(), data["status"], data.get("note", ""), data.get("tracking_number", "")
        )
        order = self.get_queryset().get(pk=order.pk)
        return Response(AdminOrderSerializer(order).data)


class AdminCouponViewSet(viewsets.ModelViewSet):
    serializer_class = CouponSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = Coupon.objects.all()
    pagination_class = None
