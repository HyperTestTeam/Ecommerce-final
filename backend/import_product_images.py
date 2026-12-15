
import os
import django
from pathlib import Path
from django.core.files import File

# Django setup
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from products.models import Product, ProductImage

# Backend folder path
BASE_DIR = Path(__file__).resolve().parent

# Dummy images folder
IMAGE_FOLDER = BASE_DIR / "dummy_product_images"

added = 0
skipped = 0
missing = []

# Get all products
products = Product.objects.all()

for product in products:

    image_path = IMAGE_FOLDER / f"{product.product_id}.jpg"

    # Check image exists
    if not image_path.exists():
        missing.append(product.product_id)
        continue

    # Avoid duplicate images
    if ProductImage.objects.filter(product=product).exists():
        skipped += 1
        continue

    # Upload image to Django media folder
    with open(image_path, "rb") as image_file:
        ProductImage.objects.create(
            product=product,
            image=File(image_file, name=image_path.name)
        )

    added += 1

# Final report
print("\n================================")
print("ZAYLO IMAGE IMPORT COMPLETED")
print("================================")
print("Total products:", products.count())
print("Images added:", added)
print("Already existing:", skipped)
print("Missing images:", missing)
print("Total images in database:", ProductImage.objects.count())
print("================================")
