from django.db import models
from seo.models import SEOContentBaseModel

class Article(SEOContentBaseModel):
    # Additional fields specific to Articles can go here
    def __str__(self):
        return self.title
        
    def get_absolute_url(self):
        return f"/articles/{self.slug}/"
