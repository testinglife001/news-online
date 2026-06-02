from pathlib import Path

from PIL import Image

try:
    import pillow_avif  # noqa: F401
except Exception:
    pillow_avif = None


class ImageOptimizer:
    def generate_webp(self, image_path: str) -> str:
        path = Path(image_path)
        output_path = str(path.with_suffix(".webp"))
        with Image.open(image_path) as image:
            image.convert("RGB").save(output_path, "WEBP", quality=85, method=6)
        return output_path

    def generate_avif(self, image_path: str) -> str:
        path = Path(image_path)
        output_path = str(path.with_suffix(".avif"))
        with Image.open(image_path) as image:
            image.convert("RGB").save(output_path, "AVIF", quality=80)
        return output_path

    def generate_responsive(self, image_path: str, sizes: list) -> dict:
        outputs = {}
        path = Path(image_path)
        with Image.open(image_path) as image:
            for size in sizes:
                if image.width <= size:
                    continue
                ratio = size / image.width
                resized = image.resize((size, int(image.height * ratio)))
                output_path = str(path.with_name(f"{path.stem}-{size}w{path.suffix}"))
                resized.save(output_path, optimize=True, quality=85)
                outputs[size] = output_path
        return outputs

    def optimize(self, image_path: str, quality: int = 85) -> str:
        path = Path(image_path)
        output_path = str(path.with_name(f"{path.stem}.optimized{path.suffix}"))
        with Image.open(image_path) as image:
            image.save(output_path, optimize=True, quality=quality)
        return output_path

    def extract_dimensions(self, image_path: str) -> tuple:
        with Image.open(image_path) as image:
            return image.width, image.height
