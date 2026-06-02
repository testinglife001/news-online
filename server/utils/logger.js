const LEVELS = ["debug", "info", "warn", "error"];

function serialize(value) {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
    };
  }

  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, serialize(item)]));
  }

  return value;
}

function write(level, context, message, meta) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    context,
    message,
    ...(meta ? { meta: serialize(meta) } : {}),
  };

  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

function createLogger(context = "app") {
  return LEVELS.reduce(
    (logger, level) => ({
      ...logger,
      [level]: (message, meta) => write(level, context, message, meta),
      child: (childContext) => createLogger([context, childContext].filter(Boolean).join(":")),
    }),
    {}
  );
}

module.exports = {
  createLogger,
  logger: createLogger(process.env.LOGGER_CONTEXT || "metadata"),
};
