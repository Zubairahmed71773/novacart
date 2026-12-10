from django.db.models import Count, F, Max, Min, Q
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.core.permissions import IsAdminOrReadOnly

from . import recommendations as rec
from .filters import ProductFilter
from .models import Category, Product, ProductView, Review, Vendor, WishlistItem
from .serializers import (
    CategorySerializer, ProductDetailSerializer, ProductListSerializer, ProductWriteSerializer,
    ReviewSerializer, VendorSerializer, WishlistItemSerializer,
)


class CategoryViewSet(viewsets.ModelViewSet):
    """Public list of categories; admins can create / edit / delete."""

    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"
    pagination_class = None
    search_fields = ["name"]

    def get_queryset(self):
        qs = Category.objects.annotate(
            product_count=Count("products", filter=Q(products__is_active=True))
        )
        if not (self.request.user.is_staff and self.request.query_params.get("all")):
            qs = qs.filter(is_active=True)
        return qs

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.products.exists():
            return Response(
                {"detail": "Move or delete the products in this category first."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


class VendorViewSet(viewsets.ModelViewSet):
    serializer_class = VendorSerializer
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"
    pagination_class = None

    def get_queryset(self):
        return Vendor.objects.annotate(product_count=Count("products", filter=Q(products__is_active=True)))


class ProductViewSet(viewsets.ModelViewSet):
    """
    Products: list with search, filters, sorting and pagination.
    Admins (is_staff) can also create, edit and delete.
    """

    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"
    filterset_class = ProductFilter
    search_fields = ["name", "brand", "short_description", "description", "tags", "category__name"]
    ordering_fields = ["price", "created_at", "rating_avg", "sold_count", "name", "stock"]

    def get_queryset(self):
        qs = Product.objects.select_related("category", "vendor").prefetch_related("images")
        # Admins can see hidden (inactive) products with ?all=1
        if not (self.request.user.is_staff and self.request.query_params.get("all")):
            qs = qs.filter(is_active=True)
        if self.request.query_params.get("low_stock") and self.request.user.is_staff:
            qs = qs.filter(stock__lte=F("low_stock_threshold"))
        return qs

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return ProductWriteSerializer
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductListSerializer

    def retrieve(self, request, *args, **kwargs):
        product = self.get_object()
        Product.objects.filter(pk=product.pk).update(view_count=F("view_count") + 1)
        if request.user.is_authenticated:
            ProductView.objects.update_or_create(user=request.user, product=product)
        return Response(self.get_serializer(product).data)

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        if product.order_items.exists():
            # Keep order history intact - hide the product instead of deleting it.
            product.is_active = False
            product.save(update_fields=["is_active"])
            return Response({"detail": "Product has orders, so it was hidden instead of deleted."})
        return super().destroy(request, *args, **kwargs)

    # ---- Extra endpoints -------------------------------------------------------
    @action(detail=False, methods=["get"])
    def suggest(self, request):
        """Live search suggestions: /api/products/suggest/?q=head"""
        q = request.query_params.get("q", "").strip()
        if len(q) < 2:
            return Response({"products": [], "categories": []})
        products = (
            Product.objects.filter(is_active=True)
            .filter(Q(name__icontains=q) | Q(brand__icontains=q) | Q(tags__icontains=q))
            .order_by("-sold_count")[:6]
        )
        categories = Category.objects.filter(is_active=True, name__icontains=q)[:3]
        return Response(
            {
                "products": [
                    {"id": p.id, "name": p.name, "slug": p.slug, "image": p.image, "price": str(p.price), "brand": p.brand}
                    for p in products
                ],
                "categories": [{"name": c.name, "slug": c.slug} for c in categories],
            }
        )

    @action(detail=False, methods=["get"])
    def facets(self, request):
        """Values for the filter sidebar (brands and price range)."""
        qs = Product.objects.filter(is_active=True)
        category = request.query_params.get("category")
        if category:
            qs = qs.filter(Q(category__slug=category) | Q(category__parent__slug=category))
        prices = qs.aggregate(min=Min("price"), max=Max("price"))
        brands = qs.exclude(brand="").values("brand").annotate(count=Count("id")).order_by("brand")
        return Response({"price_min": prices["min"] or 0, "price_max": prices["max"] or 0, "brands": list(brands)})

    @action(detail=False, methods=["get"])
    def recommendations(self, request):
        """Personalised picks for the logged-in user (trending for guests)."""
        try:
            limit = max(1, min(int(request.query_params.get("limit", 8)), 20))
        except ValueError:
            limit = 8
        products = rec.recommend_for_user(request.user, limit=limit)
        return Response(ProductListSerializer(products, many=True).data)

    @action(detail=False, methods=["get"])
    def trending(self, request):
        return Response(ProductListSerializer(rec.trending(8), many=True).data)

    @action(detail=True, methods=["get"])
    def similar(self, request, slug=None):
        product = self.get_object()
        return Response(
            {
                "similar": ProductListSerializer(rec.similar_products(product, 8), many=True).data,
                "bought_together": ProductListSerializer(rec.bought_together(product, 3), many=True).data,
            }
        )

    @action(detail=True, methods=["get", "post"], permission_classes=[permissions.IsAuthenticatedOrReadOnly])
    def reviews(self, request, slug=None):
        product = self.get_object()
        if request.method == "GET":
            reviews = product.reviews.select_related("user")
            breakdown = {str(i): reviews.filter(rating=i).count() for i in range(1, 6)}
            return Response({"results": ReviewSerializer(reviews[:50], many=True).data, "breakdown": breakdown})

        if Review.objects.filter(product=product, user=request.user).exists():
            raise ValidationError({"detail": "You have already reviewed this product."})
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        from apps.orders.models import OrderItem

        bought = OrderItem.objects.filter(
            order__user=request.user, product=product, order__status="delivered"
        ).exists()
        serializer.save(product=product, user=request.user, is_verified_purchase=bought)
        product.refresh_rating()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class WishlistViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """
    GET    /api/wishlist/              -> my wishlist
    POST   /api/wishlist/toggle/       -> {"product_id": 5} add or remove
    """

    serializer_class = WishlistItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return WishlistItem.objects.filter(user=self.request.user).select_related("product__category", "product__vendor")

    @action(detail=False, methods=["post"])
    def toggle(self, request):
        product = Product.objects.filter(pk=request.data.get("product_id"), is_active=True).first()
        if not product:
            return Response({"detail": "Product not found."}, status=404)
        item = WishlistItem.objects.filter(user=request.user, product=product).first()
        if item:
            item.delete()
            return Response({"added": False, "product_id": product.id})
        WishlistItem.objects.create(user=request.user, product=product)
        return Response({"added": True, "product_id": product.id}, status=201)
