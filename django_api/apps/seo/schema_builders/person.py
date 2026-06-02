def build_person_schema(name: str, bio: str = "") -> dict:
    return {"@context": "https://schema.org", "@type": "Person", "name": name, "description": bio}
