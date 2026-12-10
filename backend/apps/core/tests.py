"""
Automated tests - run with:  python manage.py test
They cover the most important flows: auth, catalog, checkout and security.
"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase

from apps.orders.models import Coupon, Order
from apps.products.models import Category, Product

User = get_user_model()


class BaseTest(APITestCase):
    def setUp(self):
        cache.clear()  # reset rate-limit counters between tests
        self.category = Category.objects.create(name="Electronics")
        self.product = Product.objects.create(
            name="Test Headphones", category=self.category, price=Decimal("50.00"), stock=5,
            image="https://example.com/a.jpg", tags="audio,wireless",
        )
        self.user = User.objects.create_user(email="buyer@test.com", password="Str0ng!Pass", full_name="Test Buyer")

    def login(self, user=None):
        user = user or self.user
        res = self.client.post("/api/auth/login/", {"email": user.email, "password": "Str0ng!Pass"}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        return res


class AuthTests(BaseTest):
    def test_register_returns_tokens(self):
        res = self.client.post(
            "/api/auth/register/",
            {"email": "New@Test.com", "full_name": "New User", "password": "Sup3r$ecret"},
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertIn("access", res.data)
        self.assertEqual(res.data["user"]["email"], "new@test.com")

    def test_weak_password_rejected(self):
        res = self.client.post("/api/auth/register/", {"email": "x@test.com", "password": "12345678"}, format="json")
        self.assertEqual(res.status_code, 400)

    def test_password_is_hashed(self):
        self.assertNotEqual(self.user.password, "Str0ng!Pass")
        self.assertTrue(self.user.password.startswith("pbkdf2_sha256$"))

    def test_login_and_profile(self):
        self.assertEqual(self.login().status_code, 200)
        res = self.client.get("/api/auth/me/")
        self.assertEqual(res.data["email"], "buyer@test.com")


class CatalogTests(BaseTest):
    def test_list_and_filter(self):
        res = self.client.get("/api/products/?min_price=40&max_price=60&category=electronics")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["count"], 1)

    def test_search_is_safe_from_sql_injection(self):
        res = self.client.get("/api/products/?search=' OR 1=1 --")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["count"], 0)

    def test_customers_cannot_create_products(self):
        self.login()
        res = self.client.post("/api/products/", {"name": "Hack"}, format="json")
        self.assertEqual(res.status_code, 403)


class CheckoutTests(BaseTest):
    shipping = {
        "full_name": "Test Buyer", "email": "buyer@test.com", "phone": "+92 300 1234567",
        "address_line1": "1 Main St", "city": "Islamabad", "postal_code": "44000", "country": "Pakistan",
    }

    def test_checkout_uses_server_prices_and_reduces_stock(self):
        self.login()
        Coupon.objects.create(code="TEN", discount_type="percent", value=10)
        res = self.client.post("/api/orders/checkout/", {
            "items": [{"product_id": self.product.id, "quantity": 2}],
            "shipping": self.shipping, "payment_method": "cod", "coupon_code": "ten",
            "price": "0.01",  # ignored - the server never trusts prices from the browser
        }, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["subtotal"], "100.00")
        self.assertEqual(res.data["discount"], "10.00")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

    def test_cannot_buy_more_than_stock(self):
        self.login()
        res = self.client.post("/api/orders/checkout/", {
            "items": [{"product_id": self.product.id, "quantity": 9}],
            "shipping": self.shipping, "payment_method": "cod",
        }, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_users_cannot_see_other_users_orders(self):
        other = User.objects.create_user(email="other@test.com", password="Str0ng!Pass")
        order = Order.objects.create(user=other, full_name="O", email="o@test.com", phone="1234567",
                                     address_line1="x", city="x", postal_code="1", country="x")
        self.login()
        self.assertEqual(self.client.get(f"/api/orders/{order.id}/").status_code, 404)
