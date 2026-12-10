from rest_framework import serializers

from .models import Category, Product, ProductImage, Review, Vendor, WishlistItem


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "icon", "parent", "is_active", "product_count"]
        read_only_fields = ["slug"]


class VendorSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Vendor
        fields = ["id", "name", "slug", "description", "logo", "is_verified", "product_count"]
        read_only_fields = ["slug"]


class MiniCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class MiniVendorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vendor
        fields = ["id", "name", "slug", "is_verified"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "url", "alt", "position"]


class ProductListSerializer(serializers.ModelSerializer):
    """Light version used in grids, carousels and search results."""

    category = MiniCategorySerializer(read_only=True)
    vendor = MiniVendorSerializer(read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)
    in_stock = serializers.BooleanField(read_only=True)
    tags = serializers.ListField(source="tag_list", read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "brand", "short_description", "price", "compare_at_price",
            "discount_percent", "image", "rating_avg", "rating_count", "stock", "in_stock",
            "is_featured", "category", "vendor", "tags", "sold_count",
        ]


class ProductDetailSerializer(ProductListSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "sku", "description", "specifications", "images", "is_low_stock", "created_at",
        ]


class ProductWriteSerializer(serializers.ModelSerializer):
    """Used by admins to create / edit products. Extra images are plain URLs."""

    image_urls = serializers.ListField(child=serializers.URLField(), required=False, write_only=True)
    tags = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "brand", "sku", "short_description", "description", "price",
            "compare_at_price", "stock", "low_stock_threshold", "image", "tags", "specifications",
            "is_active", "is_featured", "category", "vendor", "image_urls",
        ]
        read_only_fields = ["slug"]
        extra_kwargs = {"sku": {"required": False}}

    def validate(self, attrs):
        if not attrs.get("sku"):
            attrs.pop("sku", None)  # an empty SKU is generated automatically
        price = attrs.get("price", getattr(self.instance, "price", None))
        compare = attrs.get("compare_at_price", getattr(self.instance, "compare_at_price", None))
        if compare and price and compare < price:
            raise serializers.ValidationError({"compare_at_price": "Original price must be higher than the sale price."})
        return attrs

    def _save_images(self, product, urls):
        if urls is None:
            return
        product.images.all().delete()
        ProductImage.objects.bulk_create(
            [ProductImage(product=product, url=u, alt=product.name, position=i) for i, u in enumerate(urls)]
        )

    def create(self, validated_data):
        urls = validated_data.pop("image_urls", None)
        product = super().create(validated_data)
        self._save_images(product, urls)
        return product

    def update(self, instance, validated_data):
        urls = validated_data.pop("image_urls", None)
        product = super().update(instance, validated_data)
        self._save_images(product, urls)
        return product

    def to_representation(self, instance):
        return ProductDetailSerializer(instance, context=self.context).data


class ReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["id", "rating", "title", "comment", "user_name", "is_verified_purchase", "created_at"]
        read_only_fields = ["is_verified_purchase"]

    def get_user_name(self, obj):
        name = obj.user.display_name
        parts = name.split()
        # Privacy: show "Sara K." instead of a full name.
        return f"{parts[0]} {parts[-1][0]}." if len(parts) > 1 else parts[0]


class WishlistItemSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = ["id", "product", "created_at"]
