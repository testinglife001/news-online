// 📁 utils/readingTime.js
exports.calculateReadingTime = (html) => {
  const text = html.replace(/<[^>]*>/g, "");
  const words = text.split(/\s+/).length;
  return Math.ceil(words / 200);
};
