"""
Business logic for checkout and order status changes.

Keeping it here (instead of inside views) makes it easy to read, reuse and test.
"""
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import ValidationError

from apps.core.emails import send_email
from apps.notifications.utils import notify
from apps.products.models import Product

from .models import Coupon, Order, OrderItem, OrderStatusEvent

CENT = Decimal("0.01")


def money(value) -> Decimal:
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def calculate_totals(subtotal: Decimal, coupon: Coupon | None = None) -> dict:
    """One place that decides discount, shipping, tax and total."""
    store = settings.STORE
    discount = coupon.discount_for(subtotal) if coupon else Decimal("0")
    after_discount = subtotal - discount
    free_threshold = Decimal(store["FREE_SHIPPING_THRESHOLD"])
    shipping = Decimal("0") if after_discount >= free_threshold or subtotal == 0 else Decimal(store["SHIPPING_FEE"])
    tax = after_discount * Decimal(store["TAX_RATE"])
    return {
        "subtotal": money(subtotal),
        "discount": money(discount),
        "shipping_fee": money(shipping),
        "tax": money(tax),
        "total": money(after_discount + shipping + tax),
    }


def get_valid_coupon(code: str, subtotal: Decimal) -> Coupon | None:
    if not code:
        return None
    coupon = Coupon.objects.filter(code__iexact=code.strip()).first()
    if not coupon:
        raise ValidationError({"coupon_code": "This coupon code does not exist."})
    ok, message = coupon.check_valid(subtotal)
    if not ok:
        raise ValidationError({"coupon_code": message})
    return coupon


@transaction.atomic
def create_order(user, data: dict) -> Order:
    """
    Creates an order safely:
    - prices come from the database, never from the browser
    - product rows are locked (select_for_update) so two buyers can't take the last item
    - stock is reduced in the same database transaction
    """
    items = data["items"]
    quantities = {}
    for item in items:
        quantities[item["product_id"]] = quantities.get(item["product_id"], 0) + item["quantity"]

    products = {
        p.id: p
        for p in Product.objects.select_for_update().filter(id__in=quantities.keys(), is_active=True)
    }
    errors = []
    subtotal = Decimal("0")
    for product_id, qty in quantities.items():
        product = products.get(product_id)
        if not product:
            errors.append(f"Product #{product_id} is no longer available.")
        elif product.stock < qty:
            errors.append(f"Only {product.stock} left of '{product.name}'.")
        else:
            subtotal += product.price * qty
    if errors:
        raise ValidationError({"items": errors})

    coupon = get_valid_coupon(data.get("coupon_code", ""), subtotal)
    totals = calculate_totals(subtotal, coupon)
    shipping = data["shipping"]
    payment_method = data["payment_method"]

    order = Order.objects.create(
        user=user,
        payment_method=payment_method,
        # Card payments are simulated for this project - no real money moves.
        payment_status="paid" if payment_method == "card" else "unpaid",
        status="confirmed" if payment_method == "card" else "pending",
        coupon=coupon,
        coupon_code=coupon.code if coupon else "",
        notes=data.get("notes", ""),
        **shipping,
        **totals,
    )

    OrderItem.objects.bulk_create(
        [
            OrderItem(
                order=order,
                product=products[pid],
                vendor=products[pid].vendor,
                product_name=products[pid].name,
                product_image=products[pid].image,
                product_slug=products[pid].slug,
                unit_price=products[pid].price,
                quantity=qty,
                line_total=money(products[pid].price * qty),
            )
            for pid, qty in quantities.items()
        ]
    )
    for pid, qty in quantities.items():
        Product.objects.filter(pk=pid).update(stock=F("stock") - qty, sold_count=F("sold_count") + qty)
    if coupon:
        Coupon.objects.filter(pk=coupon.pk).update(used_count=F("used_count") + 1)

    OrderStatusEvent.objects.create(order=order, status=order.status, note="Order placed successfully.")
    transaction.on_commit(lambda: _after_order_placed(order))
    return order


def _after_order_placed(order: Order):
    notify(
        order.user,
        title="Order placed 🎉",
        message=f"Your order {order.order_number} has been received.",
        kind="order",
        link=f"/orders/{order.id}",
    )
    lines = "\n".join(f"- {i.quantity} x {i.product_name}  ({i.line_total})" for i in order.items.all())
    send_email(
        to=order.email,
        subject=f"Order confirmed - {order.order_number}",
        title="Thank you for your order!",
        text=f"Hi {order.full_name},\n\nWe received your order {order.order_number}.\n\n{lines}\n\n"
             f"Total: {order.total} {settings.STORE['CURRENCY']}\n\n"
             f"Track it any time here: {settings.FRONTEND_URL}/orders/{order.id}",
        button_text="Track my order",
        button_url=f"{settings.FRONTEND_URL}/orders/{order.id}",
    )


STATUS_MESSAGES = {
    "confirmed": "Your order has been confirmed.",
    "processing": "We are preparing your items.",
    "shipped": "Your order is on its way!",
    "out_for_delivery": "Your order is out for delivery today.",
    "delivered": "Your order has been delivered. Enjoy!",
    "cancelled": "Your order has been cancelled.",
}


@transaction.atomic
def change_status(order: Order, new_status: str, note: str = "", tracking_number: str = "") -> Order:
    valid = dict(Order.STATUS_CHOICES)
    if new_status not in valid:
        raise ValidationError({"status": "Unknown status."})
    if order.status == "cancelled":
        raise ValidationError({"status": "A cancelled order cannot be changed."})

    if new_status == "cancelled":
        # Put the items back into stock.
        for item in order.items.select_related("product"):
            if item.product_id:
                Product.objects.filter(pk=item.product_id).update(
                    stock=F("stock") + item.quantity, sold_count=F("sold_count") - item.quantity
                )
        if order.payment_status == "paid":
            order.payment_status = "refunded"
    if new_status == "delivered" and order.payment_method == "cod":
        order.payment_status = "paid"
    if tracking_number:
        order.tracking_number = tracking_number

    order.status = new_status
    order.save()
    OrderStatusEvent.objects.create(order=order, status=new_status, note=note or STATUS_MESSAGES.get(new_status, ""))

    message = STATUS_MESSAGES.get(new_status, f"Status changed to {valid[new_status]}.")
    transaction.on_commit(lambda: _after_status_change(order, message))
    return order


def _after_status_change(order: Order, message: str):
    notify(order.user, title=f"Order {order.order_number}", message=message, kind="order", link=f"/orders/{order.id}")
    send_email(
        to=order.email,
        subject=f"Update on your order {order.order_number}",
        title=message,
        text=f"Hi {order.full_name},\n\n{message}\n\nOrder: {order.order_number}",
        button_text="View order",
        button_url=f"{settings.FRONTEND_URL}/orders/{order.id}",
    )
