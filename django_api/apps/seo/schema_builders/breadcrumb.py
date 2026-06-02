def build_breadcrumb_schema(items: list) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": index, "name": item.get("name"), "item": item.get("url")}
            for index, item in enumerate(items, start=1)
        ],
    }
