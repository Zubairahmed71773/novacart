from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("orders", views.OrderViewSet, basename="order")
router.register("coupons", views.CouponValidateViewSet, basename="coupon")
router.register("admin/orders", views.AdminOrderViewSet, basename="admin-order")
router.register("admin/coupons", views.AdminCouponViewSet, basename="admin-coupon")

urlpatterns = [path("", include(router.urls))]
