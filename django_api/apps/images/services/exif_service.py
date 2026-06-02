from pathlib import Path

import exifread
import piexif
from PIL import Image


def _xp(value):
    return str(value or "").encode("utf-16le")


def _deg_to_dms_rational(value):
    value = abs(float(value))
    degrees = int(value)
    minutes_float = (value - degrees) * 60
    minutes = int(minutes_float)
    seconds = round((minutes_float - minutes) * 60 * 10000)
    return ((degrees, 1), (minutes, 1), (seconds, 10000))


class EXIFService:
    def extract_exif(self, image_path: str) -> dict:
        with open(image_path, "rb") as fh:
            data = {str(key): str(value) for key, value in exifread.process_file(fh, details=False).items()}
        try:
            data["piexif"] = piexif.load(image_path)
        except Exception:
            pass
        return data

    def embed_exif(self, image_path: str, metadata: dict) -> str:
        path = Path(image_path)
        output_path = str(path.with_name(f"{path.stem}.exif{path.suffix}"))
        with Image.open(image_path) as image:
            image.save(output_path)
        exif_dict = piexif.load(output_path)
        zeroth = exif_dict.setdefault("0th", {})
        gps = exif_dict.setdefault("GPS", {})
        if metadata.get("title"):
            zeroth[piexif.ImageIFD.ImageDescription] = str(metadata["title"]).encode("utf-8")
        if metadata.get("author"):
            zeroth[piexif.ImageIFD.Artist] = str(metadata["author"]).encode("utf-8")
        if metadata.get("copyright"):
            zeroth[piexif.ImageIFD.Copyright] = str(metadata["copyright"]).encode("utf-8")
        if metadata.get("description"):
            zeroth[piexif.ImageIFD.XPComment] = _xp(metadata["description"])
        if metadata.get("keywords"):
            zeroth[piexif.ImageIFD.XPKeywords] = _xp(metadata["keywords"])
        if metadata.get("latitude") is not None:
            lat = float(metadata["latitude"])
            gps[piexif.GPSIFD.GPSLatitudeRef] = b"N" if lat >= 0 else b"S"
            gps[piexif.GPSIFD.GPSLatitude] = _deg_to_dms_rational(lat)
        if metadata.get("longitude") is not None:
            lon = float(metadata["longitude"])
            gps[piexif.GPSIFD.GPSLongitudeRef] = b"E" if lon >= 0 else b"W"
            gps[piexif.GPSIFD.GPSLongitude] = _deg_to_dms_rational(lon)
        piexif.insert(piexif.dump(exif_dict), output_path)
        return output_path
