from django.contrib.syndication.views import Feed
from django.utils.feedgenerator import Atom1Feed

from apps.content.models import Article


class LatestArticlesFeed(Feed):
    title = "Latest articles"
    link = "/"
    description = "Latest published articles"

    def items(self):
        return Article.objects.filter(status="published").order_by("-publish_date")[:30]

    def item_title(self, item):
        return item.title

    def item_description(self, item):
        return item.short_summary or item.excerpt


class AtomArticlesFeed(LatestArticlesFeed):
    feed_type = Atom1Feed
    subtitle = LatestArticlesFeed.description
