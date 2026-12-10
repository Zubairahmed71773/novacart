import django_filters
from django.db.models import F, Q

from .models import Product


class ProductFilter(django_filters.FilterSet):
    """
    Advanced filtering, all through the query string, for example:
    /api/products/?category=electronics&min_price=50&max_price=500&rating=4&brand=Sony,Apple&in_stock=true&on_sale=true
    """

    category = django_filters.CharFilter(method="filter_category")
    vendor = django_filters.CharFilter(field_name="vendor__slug")
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")
    rating = django_filters.NumberFilter(field_name="rating_avg", lookup_expr="gte")
    brand = django_filters.CharFilter(method="filter_brand")
    in_stock = django_filters.BooleanFilter(method="filter_in_stock")
    on_sale = django_filters.BooleanFilter(method="filter_on_sale")
    featured = django_filters.BooleanFilter(field_name="is_featured")
    ids = django_filters.CharFilter(method="filter_ids")

    class Meta:
        model = Product
        fields = []

    def filter_category(self, queryset, name, value):
        # Includes products from sub-categories too.
        return queryset.filter(Q(category__slug=value) | Q(category__parent__slug=value))

    def filter_brand(self, queryset, name, value):
        brands = [b.strip() for b in value.split(",") if b.strip()]
        query = Q()
        for brand in brands:
            query |= Q(brand__iexact=brand)
        return queryset.filter(query) if brands else queryset

    def filter_in_stock(self, queryset, name, value):
        return queryset.filter(stock__gt=0) if value else queryset

    def filter_on_sale(self, queryset, name, value):
        return queryset.filter(compare_at_price__gt=F("price")) if value else queryset

    def filter_ids(self, queryset, name, value):
        ids = [int(i) for i in value.split(",") if i.strip().isdigit()][:20]
        return queryset.filter(id__in=ids)
