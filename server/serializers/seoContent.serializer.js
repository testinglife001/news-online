function serializeSEOContent(content) {
  if (!content) return null;
  const doc = typeof content.toObject === "function" ? content.toObject() : content;
  return {
    ...doc,
    robots: typeof content.buildRobotsDirective === "function" ? content.buildRobotsDirective() : undefined,
  };
}

module.exports = {
  serializeSEOContent,
};
