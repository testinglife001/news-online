import shutil
from pathlib import Path

from iptcinfo3 import IPTCInfo


class IPTCService:
    def extract_iptc(self, image_path: str) -> dict:
        info = IPTCInfo(image_path, force=True)
        return {str(key): value for key, value in info._data.items() if value}

    def embed_iptc(self, image_path: str, metadata: dict) -> str:
        path = Path(image_path)
        output_path = str(path.with_name(f"{path.stem}.iptc{path.suffix}"))
        shutil.copy2(image_path, output_path)
        info = IPTCInfo(output_path, force=True)
        mappings = {
            "headline": "headline",
            "caption": "caption/abstract",
            "author": "by-line",
            "copyright": "copyright notice",
            "city": "city",
            "country": "country/primary location name",
            "category": "category",
        }
        for key, tag in mappings.items():
            if metadata.get(key):
                info[tag] = str(metadata[key])
        keywords = metadata.get("keywords")
        if isinstance(keywords, str):
            keywords = [item.strip() for item in keywords.split(",") if item.strip()]
        if keywords:
            info["keywords"] = keywords
        info.save()
        return output_path
