"""
NovaCart recommendation engine ("AI-powered recommendations").

A hybrid recommender that needs no paid service and no training step:

1. Content-based filtering
   We build a *taste profile* for each user from what they bought, wishlisted,
   reviewed and viewed. Each signal has a weight (a purchase says more than a
   view). The profile is a weighted bag of categories, brands and tags.
   Every candidate product is scored by how well it matches that profile.

2. Collaborative signal ("customers who bought this also bought")
   We count which products appear together in the same orders.

3. Popularity prior
   Ratings and sales break ties and solve the "cold start" problem for new
   users who have no history yet.
"""
import math
from collections import Counter

from django.db.models import Count, Q

from .models import Product, ProductView, WishlistItem

# How much each type of interaction tells us about a user's taste.
SIGNAL_WEIGHTS = {"purchase": 3.0, "wishlist": 2.0, "review": 2.0, "view": 1.0}


def _popularity(product: Product) -> float:
    rating = float(product.rating_avg or 0) / 5  # 0..1
    sales = math.log1p(product.sold_count) / 6  # diminishing returns
    return 0.6 * rating + 0.4 * min(sales, 1)


def build_taste_profile(user):
    """Returns (profile Counter, set of product ids the user already bought)."""
    from apps.orders.models import OrderItem

    profile = Counter()
    purchased_ids = set()

    def add(product, weight):
        profile[f"cat:{product.category_id}"] += weight
        if product.brand:
            profile[f"brand:{product.brand.lower()}"] += weight * 0.5
        for tag in product.tag_list:
            profile[f"tag:{tag}"] += weight * 0.7

    for item in OrderItem.objects.filter(order__user=user, product__isnull=False).select_related("product")[:100]:
        add(item.product, SIGNAL_WEIGHTS["purchase"])
        purchased_ids.add(item.product_id)
    for w in WishlistItem.objects.filter(user=user).select_related("product")[:100]:
        add(w.product, SIGNAL_WEIGHTS["wishlist"])
    for r in user.reviews.filter(rating__gte=4).select_related("product")[:100]:
        add(r.product, SIGNAL_WEIGHTS["review"])
    for v in ProductView.objects.filter(user=user).select_related("product")[:50]:
        add(v.product, SIGNAL_WEIGHTS["view"])
    return profile, purchased_ids


def _match_score(product: Product, profile: Counter) -> float:
    if not profile:
        return 0.0
    keys = [f"cat:{product.category_id}"]
    if product.brand:
        keys.append(f"brand:{product.brand.lower()}")
    keys += [f"tag:{t}" for t in product.tag_list]
    total = sum(profile.values())
    return sum(profile.get(k, 0) for k in keys) / total


def recommend_for_user(user, limit: int = 8):
    candidates = Product.objects.filter(is_active=True, stock__gt=0).select_related("category", "vendor")
    if not user or not user.is_authenticated:
        return trending(limit)

    profile, purchased = build_taste_profile(user)
    if not profile:
        return trending(limit)

    scored = []
    for product in candidates.exclude(id__in=purchased):
        score = 0.75 * _match_score(product, profile) + 0.25 * _popularity(product)
        scored.append((score, product))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [p for _, p in scored[:limit]]


def similar_products(product: Product, limit: int = 8):
    """Products like this one: same category, shared tags, similar price."""
    tags = set(product.tag_list)
    candidates = (
        Product.objects.filter(is_active=True)
        .filter(Q(category=product.category) | Q(brand__iexact=product.brand))
        .exclude(pk=product.pk)
        .select_related("category", "vendor")[:60]
    )
    scored = []
    for c in candidates:
        shared = len(tags & set(c.tag_list)) / (len(tags | set(c.tag_list)) or 1)  # Jaccard similarity
        price_gap = abs(float(c.price) - float(product.price)) / max(float(product.price), 1)
        score = (
            (0.4 if c.category_id == product.category_id else 0)
            + 0.35 * shared
            + 0.15 * max(0, 1 - price_gap)
            + 0.10 * _popularity(c)
        )
        scored.append((score, c))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [p for _, p in scored[:limit]]


def bought_together(product: Product, limit: int = 4):
    """Collaborative signal: products that appear in the same orders."""
    from apps.orders.models import OrderItem

    order_ids = OrderItem.objects.filter(product=product).values_list("order_id", flat=True)[:500]
    rows = (
        OrderItem.objects.filter(order_id__in=list(order_ids), product__is_active=True)
        .exclude(product=product)
        .values("product")
        .annotate(times=Count("id"))
        .order_by("-times")[:limit]
    )
    ids = [r["product"] for r in rows]
    products = {p.id: p for p in Product.objects.filter(id__in=ids).select_related("category", "vendor")}
    result = [products[i] for i in ids if i in products]
    return result or similar_products(product, limit)


def trending(limit: int = 8):
    return list(
        Product.objects.filter(is_active=True, stock__gt=0)
        .select_related("category", "vendor")
        .order_by("-sold_count", "-rating_avg")[:limit]
    )
