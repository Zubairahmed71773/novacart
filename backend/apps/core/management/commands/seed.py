"""
Fill the database with realistic demo data.

    python manage.py seed           # add demo data (safe to run again)
    python manage.py seed --reset   # wipe catalog/orders first, then add demo data

Creates:
  - Admin:     admin@novacart.com / Admin@12345
  - Customer:  demo@novacart.com  / Demo@12345
  - 6 categories, 5 vendors, 24 products with real photos (Unsplash)
  - coupons, reviews and ~60 past orders so the analytics charts look alive
"""
import random
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.orders.models import Coupon, Order, OrderItem, OrderStatusEvent
from apps.orders.services import calculate_totals, money
from apps.products.models import Category, Product, ProductImage, Review, Vendor

User = get_user_model()


def img(photo_id: str, w: int = 900) -> str:
    return f"https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w={w}&q=80"


CATEGORIES = [
    ("Electronics", "cpu", "photo-1498049794561-7780e7231661", "Headphones, phones, laptops and smart gadgets."),
    ("Fashion", "shirt", "photo-1445205170230-053b83016050", "Timeless clothing and footwear."),
    ("Accessories", "watch", "photo-1523275335684-37898b6baf30", "Watches, bags and sunglasses."),
    ("Beauty", "sparkles", "photo-1596462502278-27bfdc403348", "Skincare and fragrances."),
    ("Home & Living", "home", "photo-1513694203232-719a280e022f", "Furniture, lighting and decor."),
    ("Sports & Outdoors", "dumbbell", "photo-1517836357463-d25dfeac3438", "Gear for an active life."),
]

VENDORS = [
    ("Aurora Tech", "Premium audio and smart devices.", True),
    ("Maison Elan", "Parisian-inspired fashion and accessories.", True),
    ("Urban Thread", "Everyday streetwear essentials.", False),
    ("Nordic Home", "Scandinavian furniture and decor.", True),
    ("Glow Lab", "Clean, cruelty-free beauty.", True),
]

# name, category, vendor, brand, price, compare_at, stock, photo, tags, specs, short description
PRODUCTS = [
    ("Aurora Pro Wireless Headphones", "Electronics", "Aurora Tech", "Aurora", 249, 329, 40,
     "photo-1505740420928-5e560c06d30e", "audio,wireless,noise-cancelling,premium",
     {"Battery": "40 hours", "Connectivity": "Bluetooth 5.3", "Weight": "250 g", "Noise cancelling": "Yes"},
     "Studio-grade sound with adaptive noise cancelling."),
    ("Pulse True Wireless Earbuds", "Electronics", "Aurora Tech", "Aurora", 129, 159, 65,
     "photo-1590658268037-6bf12165a8df", "audio,wireless,earbuds,compact",
     {"Battery": "8 h + 24 h case", "Connectivity": "Bluetooth 5.3", "Weight": "5 g each", "Water resistance": "IPX4"},
     "Tiny earbuds, huge sound, all-day comfort."),
    ("Nova Smartphone 15", "Electronics", "Aurora Tech", "Nova", 899, 999, 25,
     "photo-1511707171634-5f897ff02aa9", "phone,smart,camera,5g",
     {"Display": "6.1\" OLED", "Storage": "256 GB", "Camera": "48 MP", "Battery": "4,200 mAh"},
     "A flagship camera and display in a slim design."),
    ("Zenbook Air 14 Laptop", "Electronics", "Aurora Tech", "Zen", 1199, 1349, 18,
     "photo-1496181133206-80ce9b88a853", "laptop,work,portable,premium",
     {"Display": "14\" 2.8K", "Memory": "16 GB", "Storage": "1 TB SSD", "Weight": "1.2 kg"},
     "Ultralight laptop for study, work and play."),
    ("Orbit Smartwatch Series 5", "Electronics", "Aurora Tech", "Orbit", 349, None, 30,
     "photo-1579586337278-3befd40fd17a", "watch,smart,fitness,wireless",
     {"Display": "1.9\" AMOLED", "Battery": "2 days", "Water resistance": "50 m", "GPS": "Yes"},
     "Health tracking, GPS and notifications on your wrist."),
    ("Boom Portable Speaker", "Electronics", "Aurora Tech", "Aurora", 99, 129, 4,
     "photo-1608043152269-423dbba4e7e1", "audio,wireless,speaker,outdoor",
     {"Battery": "20 hours", "Water resistance": "IP67", "Weight": "540 g", "Connectivity": "Bluetooth 5.0"},
     "360-degree sound that goes everywhere you do."),
    ("Instant Retro Camera", "Electronics", "Aurora Tech", "Lumo", 139, None, 22,
     "photo-1526170375885-4d8ecf77b99f", "camera,photo,retro,gift",
     {"Film": "Instant", "Flash": "Auto", "Weight": "490 g", "Colors": "3"},
     "Print memories the moment you take them."),
    ("Mechanical Keyboard K2", "Electronics", "Aurora Tech", "Keyo", 119, 149, 35,
     "photo-1587829741301-dc798b83add3", "keyboard,work,gaming,wireless",
     {"Switches": "Brown tactile", "Layout": "75%", "Backlight": "RGB", "Connectivity": "USB-C / Bluetooth"},
     "Satisfying keys for writers, coders and gamers."),
    ("Classic Leather Jacket", "Fashion", "Maison Elan", "Maison Elan", 289, 360, 15,
     "photo-1551028719-00167b16eac5", "jacket,leather,men,premium",
     {"Material": "Genuine leather", "Fit": "Regular", "Lining": "Viscose", "Care": "Professional clean"},
     "A timeless jacket that gets better with age."),
    ("Essential Cotton T-Shirt", "Fashion", "Urban Thread", "Urban Thread", 29, None, 120,
     "photo-1521572163474-6864f9cf17ab", "tshirt,cotton,basics,unisex",
     {"Material": "100% organic cotton", "Fit": "Relaxed", "Weight": "180 gsm", "Care": "Machine wash"},
     "The perfect everyday tee in soft organic cotton."),
    ("Runner Pro Sneakers", "Fashion", "Urban Thread", "Stride", 139, 169, 50,
     "photo-1542291026-7eec264c27ff", "shoes,sneakers,running,sport",
     {"Upper": "Engineered mesh", "Sole": "Rubber", "Drop": "8 mm", "Weight": "280 g"},
     "Lightweight cushioning for city miles."),
    ("Street Court Sneakers", "Fashion", "Urban Thread", "Stride", 119, None, 3,
     "photo-1606107557195-0e29a4b5b4aa", "shoes,sneakers,casual,unisex",
     {"Upper": "Leather", "Sole": "Rubber cupsole", "Fit": "True to size", "Colors": "White / Red"},
     "Clean court style for every outfit."),
    ("Minimalist Silver Watch", "Accessories", "Maison Elan", "Maison Elan", 219, 279, 28,
     "photo-1523275335684-37898b6baf30", "watch,classic,gift,premium",
     {"Case": "40 mm steel", "Movement": "Quartz", "Strap": "Leather", "Water resistance": "30 m"},
     "Understated elegance for every occasion."),
    ("Aviator Sunglasses", "Accessories", "Maison Elan", "Solace", 159, None, 44,
     "photo-1572635196237-14b3f281503f", "sunglasses,summer,uv,unisex",
     {"Lens": "Polarized", "UV protection": "UV400", "Frame": "Metal", "Case": "Included"},
     "Polarized lenses with a classic silhouette."),
    ("Signature Leather Handbag", "Accessories", "Maison Elan", "Maison Elan", 329, 420, 12,
     "photo-1584917865442-de89df76afd3", "bag,leather,women,premium",
     {"Material": "Full-grain leather", "Size": "32 x 24 x 12 cm", "Closure": "Zip", "Strap": "Adjustable"},
     "Handcrafted leather with room for everything."),
    ("Everyday Travel Backpack", "Accessories", "Urban Thread", "Nomad", 89, 110, 60,
     "photo-1553062407-98eeb64c6a62", "bag,travel,laptop,waterproof",
     {"Capacity": "22 L", "Laptop sleeve": "15\"", "Material": "Recycled nylon", "Water resistant": "Yes"},
     "Organized, water-resistant and laptop-ready."),
    ("Eau de Parfum No. 7", "Beauty", "Glow Lab", "Glow Lab", 119, 149, 40,
     "photo-1541643600914-78b084683601", "fragrance,perfume,gift,premium",
     {"Volume": "100 ml", "Notes": "Amber, vanilla, cedar", "Longevity": "8+ hours", "Type": "EDP"},
     "A warm, elegant signature scent."),
    ("Hydrating Skincare Set", "Beauty", "Glow Lab", "Glow Lab", 79, 99, 55,
     "photo-1556228578-8c89e6adf883", "skincare,set,gift,vegan",
     {"Includes": "Cleanser, serum, cream", "Skin type": "All", "Vegan": "Yes", "Cruelty-free": "Yes"},
     "Three steps to calm, glowing skin."),
    ("Ceramic Coffee Mug Set", "Home & Living", "Nordic Home", "Nordic Home", 39, None, 80,
     "photo-1514228742587-6b1558fcca3d", "kitchen,coffee,ceramic,gift",
     {"Pieces": "4", "Capacity": "350 ml", "Material": "Stoneware", "Dishwasher safe": "Yes"},
     "Hand-glazed mugs for slow mornings."),
    ("Lounge Armchair", "Home & Living", "Nordic Home", "Nordic Home", 459, 549, 8,
     "photo-1567538096630-e0c55bd6374c", "furniture,chair,living-room,premium",
     {"Material": "Oak & wool", "Dimensions": "78 x 82 x 80 cm", "Assembly": "Minimal", "Warranty": "5 years"},
     "Scandinavian comfort with a sculpted oak frame."),
    ("Arc Table Lamp", "Home & Living", "Nordic Home", "Nordic Home", 89, None, 2,
     "photo-1507473885765-e6ed057f782c", "lighting,lamp,decor,living-room",
     {"Bulb": "E27 LED", "Height": "45 cm", "Material": "Metal & linen", "Dimmable": "Yes"},
     "Soft, warm light for cosy evenings."),
    ("Monstera Plant & Pot", "Home & Living", "Nordic Home", "Green Corner", 49, 59, 25,
     "photo-1485955900006-10f4d324d411", "plant,decor,green,gift",
     {"Height": "60 cm", "Pot": "Ceramic", "Light": "Indirect", "Care level": "Easy"},
     "Bring life to any room - easy to care for."),
    ("Pro Yoga Mat", "Sports & Outdoors", "Urban Thread", "Flowfit", 59, 75, 70,
     "photo-1601925260368-ae2f83cf8b7f", "yoga,fitness,mat,eco",
     {"Thickness": "6 mm", "Material": "Natural rubber", "Size": "183 x 61 cm", "Non-slip": "Yes"},
     "Grippy, cushioned and eco-friendly."),
    ("Adjustable Dumbbell Set", "Sports & Outdoors", "Urban Thread", "Flowfit", 199, 249, 14,
     "photo-1638536532686-d610adfc8e5c", "fitness,gym,weights,home-workout",
     {"Weight range": "2-24 kg", "Adjustment": "Dial", "Pieces": "2", "Warranty": "2 years"},
     "A full rack of weights in one compact set."),
]

REVIEW_TEXTS = [
    (5, "Absolutely love it", "Exceeded my expectations. Quality feels premium and delivery was quick."),
    (5, "Worth every penny", "Beautifully made. I would definitely buy from NovaCart again."),
    (4, "Very good", "Great product overall, packaging could be a little better."),
    (4, "Happy with my purchase", "Looks exactly like the photos and works perfectly."),
    (3, "Decent", "Good for the price, but delivery took a few extra days."),
    (5, "Perfect gift", "Bought it as a gift and they loved it!"),
]

DEMO_CUSTOMERS = [
    ("sara.khan@demo.novacart.com", "Sara Khan"), ("ali.raza@demo.novacart.com", "Ali Raza"),
    ("emma.wilson@demo.novacart.com", "Emma Wilson"), ("omar.farooq@demo.novacart.com", "Omar Farooq"),
    ("lina.ahmed@demo.novacart.com", "Lina Ahmed"), ("james.lee@demo.novacart.com", "James Lee"),
    ("ayesha.malik@demo.novacart.com", "Ayesha Malik"), ("noah.brown@demo.novacart.com", "Noah Brown"),
]

CITIES = ["Islamabad", "Lahore", "Karachi", "Rawalpindi", "Peshawar", "Dubai", "London", "Toronto"]


class Command(BaseCommand):
    help = "Seed the database with demo data for NovaCart."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete catalog & orders before seeding.")

    @transaction.atomic
    def handle(self, *args, **options):
        random.seed(42)
        if options["reset"]:
            self.stdout.write("Clearing old data...")
            OrderItem.objects.all().delete()
            Order.objects.all().delete()
            Review.objects.all().delete()
            Product.objects.all().delete()
            Category.objects.all().delete()
            Vendor.objects.all().delete()
            Coupon.objects.all().delete()

        admin = self._user("admin@novacart.com", "Admin@12345", "Store Admin", staff=True)
        demo = self._user("demo@novacart.com", "Demo@12345", "Demo Customer")
        customers = [demo] + [self._user(e, "Demo@12345", n) for e, n in DEMO_CUSTOMERS]

        categories = {}
        for name, icon, photo, desc in CATEGORIES:
            categories[name], _ = Category.objects.update_or_create(
                name=name, defaults={"icon": icon, "image": img(photo, 800), "description": desc}
            )
        vendors = {}
        for name, desc, verified in VENDORS:
            vendors[name], _ = Vendor.objects.update_or_create(
                name=name, defaults={"description": desc, "is_verified": verified}
            )

        products = []
        for i, (name, cat, ven, brand, price, compare, stock, photo, tags, specs, short) in enumerate(PRODUCTS):
            product, created = Product.objects.update_or_create(
                name=name,
                defaults={
                    "category": categories[cat], "vendor": vendors[ven], "brand": brand,
                    "price": Decimal(price), "compare_at_price": Decimal(compare) if compare else None,
                    "stock": stock, "image": img(photo), "tags": tags, "specifications": specs,
                    "short_description": short,
                    "description": (
                        f"{short}\n\nCrafted by {brand} and sold by {ven}, the {name} combines thoughtful design "
                        "with everyday durability. Every NovaCart product is quality-checked before shipping "
                        "and covered by our 30-day return promise."
                    ),
                    "is_featured": i % 3 == 0,
                    "sold_count": random.randint(5, 180),
                },
            )
            if created or not product.images.exists():
                product.images.all().delete()
                ProductImage.objects.create(product=product, url=img(photo, 1200), alt=name, position=0)
                # A second, cropped angle of the same photo for the gallery
                ProductImage.objects.create(
                    product=product,
                    url=f"https://images.unsplash.com/{photo}?auto=format&fit=crop&w=1200&h=1200&q=80&crop=entropy",
                    alt=f"{name} detail", position=1,
                )
            products.append(product)

        # Reviews from demo customers
        for product in products:
            for customer in random.sample(customers[1:], k=random.randint(2, 5)):
                rating, title, comment = random.choice(REVIEW_TEXTS)
                Review.objects.get_or_create(
                    product=product, user=customer,
                    defaults={"rating": rating, "title": title, "comment": comment, "is_verified_purchase": True},
                )
            product.refresh_rating()

        now = timezone.now()
        Coupon.objects.update_or_create(code="WELCOME10", defaults={
            "description": "10% off your order", "discount_type": "percent", "value": 10})
        Coupon.objects.update_or_create(code="SAVE20", defaults={
            "description": "$20 off orders over $150", "discount_type": "fixed", "value": 20,
            "min_order_amount": 150})
        Coupon.objects.update_or_create(code="NOVA25", defaults={
            "description": "25% off - limited to 100 uses", "discount_type": "percent", "value": 25,
            "max_uses": 100, "valid_to": now + timedelta(days=60)})

        # Past orders so the analytics dashboard has real-looking data
        if not Order.objects.exists():
            statuses = ["delivered"] * 6 + ["shipped", "processing", "confirmed", "pending", "cancelled"]
            for n in range(60):
                customer = random.choice(customers)
                picks = random.sample(products, k=random.randint(1, 3))
                subtotal = sum((p.price for p in picks), Decimal("0"))
                created_at = now - timedelta(days=random.randint(0, 59), hours=random.randint(0, 23))
                status = random.choice(statuses) if created_at < now - timedelta(days=5) else random.choice(
                    ["pending", "confirmed", "processing", "shipped"])
                order = Order.objects.create(
                    user=customer, status=status, payment_method=random.choice(["cod", "card"]),
                    full_name=customer.full_name, email=customer.email, phone="+92 300 1234567",
                    address_line1=f"{random.randint(1, 200)} Main Boulevard", city=random.choice(CITIES),
                    postal_code="44000", country="Pakistan", created_at=created_at,
                    **calculate_totals(subtotal),
                )
                order.payment_status = "paid" if status == "delivered" or order.payment_method == "card" else "unpaid"
                order.save(update_fields=["payment_status"])
                running = Decimal("0")
                for p in picks:
                    qty = 1
                    OrderItem.objects.create(
                        order=order, product=p, vendor=p.vendor, product_name=p.name, product_image=p.image,
                        product_slug=p.slug, unit_price=p.price, quantity=qty, line_total=money(p.price * qty),
                    )
                    running += p.price * qty
                # keep the stored totals consistent with the items
                Order.objects.filter(pk=order.pk).update(**calculate_totals(running))
                OrderStatusEvent.objects.create(order=order, status="pending", note="Order placed.", created_at=created_at)
                if status != "pending":
                    OrderStatusEvent.objects.create(order=order, status=status, created_at=created_at + timedelta(days=2))

        self.stdout.write(self.style.SUCCESS(
            f"Done! {Product.objects.count()} products, {Order.objects.count()} orders.\n"
            f"  Admin login:    admin@novacart.com / Admin@12345\n"
            f"  Customer login: demo@novacart.com  / Demo@12345"
        ))

    def _user(self, email, password, name, staff=False):
        user = User.objects.filter(email=email).first()
        if user:
            return user
        if staff:
            return User.objects.create_superuser(email=email, password=password, full_name=name)
        return User.objects.create_user(email=email, password=password, full_name=name, is_email_verified=True)
