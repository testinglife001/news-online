import json
import shutil
import subprocess
from pathlib import Path


class XMPService:
    def extract_xmp(self, image_path: str) -> dict:
        result = subprocess.run(
            ["exiftool", "-XMP:All", "-j", image_path],
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode != 0 or not result.stdout:
            return {}
        payload = json.loads(result.stdout)
        return payload[0] if payload else {}

    def embed_xmp(self, image_path: str, metadata: dict) -> str:
        path = Path(image_path)
        output_path = str(path.with_name(f"{path.stem}.xmp{path.suffix}"))
        shutil.copy2(image_path, output_path)
        args = ["exiftool", "-overwrite_original"]
        mappings = {
            "title": "XMP-dc:Title",
            "description": "XMP-dc:Description",
            "author": "XMP-dc:Creator",
            "copyright": "XMP-dc:Rights",
            "headline": "XMP-photoshop:Headline",
            "caption": "XMP-dc:Description",
            "source_url": "XMP-xmp:Identifier",
            "canonical_url": "XMP-xmp:Identifier",
        }
        for key, tag in mappings.items():
            if metadata.get(key):
                args.append(f"-{tag}={metadata[key]}")
        keywords = metadata.get("keywords")
        if isinstance(keywords, str):
            keywords = [item.strip() for item in keywords.split(",") if item.strip()]
        for keyword in keywords or []:
            args.append(f"-XMP-dc:Subject+={keyword}")
        args.append(output_path)
        subprocess.run(args, capture_output=True, text=True, check=False)
        return output_path
