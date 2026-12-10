from django.contrib import admin

from .models import Coupon, Order, OrderItem, OrderStatusEvent


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["product", "product_name", "unit_price", "quantity", "line_total"]


class OrderEventInline(admin.TabularInline):
    model = OrderStatusEvent
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["order_number", "full_name", "status", "payment_method", "payment_status", "total", "created_at"]
    list_filter = ["status", "payment_method", "payment_status"]
    search_fields = ["order_number", "email", "full_name"]
    readonly_fields = ["order_number", "subtotal", "discount", "shipping_fee", "tax", "total"]
    inlines = [OrderItemInline, OrderEventInline]


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ["code", "discount_type", "value", "used_count", "max_uses", "is_active", "valid_to"]
