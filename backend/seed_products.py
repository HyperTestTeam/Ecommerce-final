
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from products.models import Product

products = [
    # WOMEN
    ("ZAYLO-W001", "Floral Kurti", "Women", "Kurtis", 999, 799, "Cotton"),
    ("ZAYLO-W002", "Mint T-Shirt", "Women", "T-Shirts", 799, 599, "Cotton"),
    ("ZAYLO-W003", "Women Jeans", "Women", "Jeans", 1299, 999, "Denim"),
    ("ZAYLO-W004", "Party Wear Dress", "Women", "Dresses", 1999, 1499, "Polyester"),
    ("ZAYLO-W005", "Casual Top", "Women", "Tops", 699, 499, "Cotton"),

    # MEN
    ("ZAYLO-M001", "Casual Shirt", "Men", "Shirts", 1199, 899, "Cotton"),
    ("ZAYLO-M002", "Black T-Shirt", "Men", "T-Shirts", 699, 499, "Cotton"),
    ("ZAYLO-M003", "Slim Fit Jeans", "Men", "Jeans", 1599, 1199, "Denim"),
    ("ZAYLO-M004", "Hoodie", "Men", "Hoodies", 1299, 999, "Fleece"),
    ("ZAYLO-M005", "Formal Trousers", "Men", "Trousers", 1199, 899, "Polyester"),

    # KIDS
    ("ZAYLO-K001", "Kids T-Shirt", "Kids", "T-Shirts", 399, 299, "Cotton"),
    ("ZAYLO-K002", "Kids Frock", "Kids", "Frocks", 799, 599, "Cotton"),
    ("ZAYLO-K003", "Kids Jeans", "Kids", "Jeans", 699, 499, "Denim"),
    ("ZAYLO-K004", "Kids Hoodie", "Kids", "Hoodies", 899, 699, "Fleece"),
    ("ZAYLO-K005", "Kids Party Wear", "Kids", "Party Wear", 1199, 899, "Polyester"),
]

created_count = 0
existing_count = 0

for product_id, name, category, subcategory, mrp, price, fabric in products:

    product, created = Product.objects.update_or_create(
        product_id=product_id,
        defaults={
            "product_name": name,
            "brand": "ZAYLO",
            "category": category,
            "subcategory": subcategory,
            "description": f"{name} from ZAYLO fashion collection.",
            "quality_fabric_type": fabric,
            "sizes": "S, M, L, XL, XXL",
            "mrp": mrp,
            "selling_price": price,
            "stock_quantity": 25,
            "affiliate_enabled": False,
            "status": True,
        }
    )

    if created:
        created_count += 1
    else:
        existing_count += 1

print("--------------------------------")
print("ZAYLO DUMMY PRODUCTS COMPLETED")
print("New products:", created_count)
print("Updated products:", existing_count)
print("Total products:", Product.objects.count())
print("--------------------------------")
