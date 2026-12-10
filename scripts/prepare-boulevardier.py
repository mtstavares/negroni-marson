"""Export responsive copies of the supplied Boulevardier artwork."""
from pathlib import Path
from PIL import Image, ImageOps

ASSETS = Path(__file__).resolve().parent.parent / 'assets'
SOURCE = ASSETS / 'WhatsApp Image 2026-12-09 at 18.38.23.jpeg'

with Image.open(SOURCE) as original:
    artwork = ImageOps.exif_transpose(original).convert('RGB')
    for width in [480, 800, artwork.width]:
        image = artwork.resize(
            (width, round(width * artwork.height / artwork.width)),
            Image.Resampling.LANCZOS,
        )
        image.save(ASSETS / f'boulevardier-oficial-{width}.webp', quality=92, method=6)
        image.save(ASSETS / f'boulevardier-oficial-{width}.avif', quality=75, speed=6)
