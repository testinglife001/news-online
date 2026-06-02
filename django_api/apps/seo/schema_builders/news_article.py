from .article import build_article_schema


def build_news_article_schema(article) -> dict:
    schema = build_article_schema(article)
    schema["@type"] = "NewsArticle"
    schema["dateline"] = article.geo_location or article.city
    schema["printSection"] = article.category
    schema["isAccessibleForFree"] = True
    return schema
