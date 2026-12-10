from django.contrib import admin

from .models import Category, Product, ProductImage, Review, Vendor, WishlistItem


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "category", "vendor", "price", "stock", "is_active", "is_featured", "rating_avg", "sold_count"]
    list_filter = ["category", "vendor", "is_active", "is_featured"]
    list_editable = ["price", "stock", "is_active", "is_featured"]
    search_fields = ["name", "brand", "sku"]
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductImageInline]


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "parent", "is_active"]
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
    list_display = ["name", "is_verified", "owner"]
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["product", "user", "rating", "is_verified_purchase", "created_at"]
    list_filter = ["rating", "is_verified_purchase"]


admin.site.register(WishlistItem)
