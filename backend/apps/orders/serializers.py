from rest_framework import serializers

from .models import Coupon, Order, OrderItem, OrderStatusEvent


class OrderItemSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source="vendor.name", default="", read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "product_image", "product_slug", "vendor_name",
                  "unit_price", "quantity", "line_total"]


class OrderEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStatusEvent
        fields = ["status", "note", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    events = OrderEventSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    payment_method_display = serializers.CharField(source="get_payment_method_display", read_only=True)
    can_cancel = serializers.BooleanField(read_only=True)
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "status", "status_display", "payment_method", "payment_method_display",
            "payment_status", "full_name", "email", "phone", "address_line1", "address_line2", "city",
            "state", "postal_code", "country", "subtotal", "discount", "shipping_fee", "tax", "total",
            "coupon_code", "notes", "tracking_number", "created_at", "updated_at", "items", "events",
            "can_cancel", "item_count",
        ]

    def get_item_count(self, obj):
        return sum(i.quantity for i in obj.items.all())


class AdminOrderSerializer(OrderSerializer):
    customer_email = serializers.CharField(source="user.email", default="", read_only=True)

    class Meta(OrderSerializer.Meta):
        fields = OrderSerializer.Meta.fields + ["customer_email"]


# ---- Checkout input ---------------------------------------------------------------
class CheckoutItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=20)


class ShippingSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.RegexField(r"^[0-9+\-\s()]{7,20}$", error_messages={"invalid": "Enter a valid phone number."})
    address_line1 = serializers.CharField(max_length=255)
    address_line2 = serializers.CharField(max_length=255, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100, required=False, allow_blank=True)
    postal_code = serializers.CharField(max_length=20)
    country = serializers.CharField(max_length=100)


class CheckoutSerializer(serializers.Serializer):
    items = CheckoutItemSerializer(many=True, allow_empty=False)
    shipping = ShippingSerializer()
    payment_method = serializers.ChoiceField(choices=["cod", "card"])
    coupon_code = serializers.CharField(required=False, allow_blank=True, max_length=30)
    notes = serializers.CharField(required=False, allow_blank=True, max_length=500)

    def validate_items(self, value):
        if len(value) > 50:
            raise serializers.ValidationError("Too many different items in one order.")
        return value


class StatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[c[0] for c in Order.STATUS_CHOICES])
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)
    tracking_number = serializers.CharField(required=False, allow_blank=True, max_length=60)


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = "__all__"
        read_only_fields = ["used_count", "created_at"]

    def validate(self, attrs):
        dtype = attrs.get("discount_type", getattr(self.instance, "discount_type", Coupon.PERCENT))
        value = attrs.get("value", getattr(self.instance, "value", 0))
        if value <= 0:
            raise serializers.ValidationError({"value": "Discount must be greater than zero."})
        if dtype == Coupon.PERCENT and value > 90:
            raise serializers.ValidationError({"value": "Percentage discounts can be at most 90%."})
        return attrs
