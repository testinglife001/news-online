import cloudinary.api
import cloudinary.uploader


class CloudinaryService:
    def upload_with_seo(self, image_path: str, seo_image) -> dict:
        folder = "/".join(part for part in [seo_image.category, seo_image.subcategory] if part)
        tags = sorted(set((seo_image.tags or []) + (seo_image.cloudinary_tags or [])))
        context = {
            "alt": seo_image.alt_text,
            "caption": seo_image.caption,
            "headline": seo_image.headline,
            "author": seo_image.author,
            "language": seo_image.language,
            "category": seo_image.category,
        }
        metadata = {
            "focus_keyword": seo_image.focus_keyword,
            "copyright_owner": seo_image.copyright_owner,
            "license_url": seo_image.license_url,
            "canonical_url": seo_image.canonical_url,
        }
        return cloudinary.uploader.upload(
            image_path,
            public_id=seo_image.seo_filename or None,
            folder=folder or None,
            tags=tags,
            context={k: v for k, v in context.items() if v},
            metadata={k: v for k, v in metadata.items() if v},
            resource_type="image",
            overwrite=True,
        )

    def sync_metadata(self, public_id: str, seo_image) -> bool:
        if not public_id:
            return False
        cloudinary.api.update(
            public_id,
            tags=sorted(set((seo_image.tags or []) + (seo_image.cloudinary_tags or []))),
            context={
                "alt": seo_image.alt_text,
                "caption": seo_image.caption,
                "headline": seo_image.headline,
                "author": seo_image.author,
                "language": seo_image.language,
                "category": seo_image.category,
            },
            metadata=seo_image.cloudinary_metadata or {},
            resource_type="image",
        )
        return True

    def delete(self, public_id: str) -> bool:
        if not public_id:
            return False
        response = cloudinary.uploader.destroy(public_id, resource_type="image")
        return response.get("result") in {"ok", "not found"}
