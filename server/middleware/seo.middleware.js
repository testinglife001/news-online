function noIndex(req, res, next) {
  res.set("X-Robots-Tag", "noindex, nofollow");
  next();
}

function cacheSeoDocument(req, res, next) {
  res.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  next();
}

module.exports = {
  cacheSeoDocument,
  noIndex,
};
