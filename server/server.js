// server.js
require("dotenv").config({ path: __dirname + "/.env" });

const Sentry = require("@sentry/node");
const { nodeProfilingIntegration } = require("@sentry/profiling-node");

const SENTRY_DSN = process.env.SENTRY_DSN;
if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    integrations: [nodeProfilingIntegration()],
    tracesSampleRate: 0.1,
    profilesSampleRate: 0.1,
    environment: process.env.NODE_ENV || "development",
  });
}

const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const path = require("path");
const mongoose = require("mongoose");
const { execFileSync } = require("child_process");

const dbConnect = require("./config/dbConnect");
const { validateEnv } = require("./config/env");
const { notFound, errorHandler } = require("./middlewares/errorMiddleware");
const { generalLimiter } = require("./middlewares/rateLimiter");
const initSocket = require("./socket/socketServer");
const { renderAssetStaticOptions, uploadStaticRoot } = require("./services/renderAssetDelivery.service");

const app = express();
const env = validateEnv();
dbConnect();
let didRetryPortCleanup = false;

const cleanupPort = () => {
  const script = path.join(__dirname, "scripts", "kill-port.js");
  execFileSync(process.execPath, [script, String(env.port)], {
    stdio: "inherit",
    timeout: 15000,
  });
};

process.on("uncaughtException", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${env.port} is already in use. Close the existing backend terminal/process or set a different PORT in server/.env.`
    );
    process.exit(1);
  }

  console.error("Uncaught server exception", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

const allowedOrigins = (process.env.CORS_ORIGINS || env.clientUrl)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());
app.use(morgan(process.env.LOG_LEVEL || "dev"));
if (SENTRY_DSN) app.use(Sentry.Handlers.requestHandler());
app.use("/api", generalLimiter);
app.use(express.json({
  limit: process.env.JSON_LIMIT || "5mb",
  verify: (req, res, buf) => {
    req.rawBody = buf.toString("utf8");
  },
}));
app.use("/uploads", express.static(uploadStaticRoot(), renderAssetStaticOptions()));
app.use(express.static(process.env.PUBLIC_DIR || path.join(__dirname, "public")));

// --- API Routes ---
app.use("/api", require("./routes/authRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/subcategories", require("./routes/subCategoryRoutes"));
app.use("/api/tags", require("./routes/tagRoutes"));
app.use("/api/reports", require("./routes/reportRoutes"));
app.use("/api/news", require("./routes/newsRoutes"));
app.use("/api/ingestion", require("./routes/ingestion.routes"));
app.use("/api/media-assets", require("./routes/mediaAssetRoutes"));
app.use("/api/public", require("./routes/publicContentRoutes"));
app.use("/api/public", require("./routes/publicRoutes"));
app.use("/api/cms", require("./routes/cmsRoutes"));
app.use("/api/editor", require("./routes/editorProfileRoutes"));
app.use("/api/publisher-profiles", require("./routes/publisherProfileRoutes"));
app.use("/api", require("./routes/uploadRoutes"));
app.use("/api/ai", require("./routes/editorAiRoutes"));
app.use("/api/home", require("./routes/homeRoutes"));
app.use("/api", require("./routes/headerRoutes"));
app.use("/api", require("./routes/navigationRoutes"));
app.use("/api", require("./routes/breakingRoutes"));
app.use("/api/system", require("./routes/systemRoutes"));
app.use("/api/content", require("./routes/content.routes"));
app.use("/api/articles", require("./routes/article.routes"));
app.use("/api/images", require("./routes/image.routes"));
app.use("/api/seo-images", require("./routes/seoImage.routes"));
app.use("/api/seo/content", require("./routes/seoContent.routes"));
app.use("/api/seo/images", require("./routes/seoImage.routes"));
app.use("/api/seo", require("./routes/seo.routes"));
app.use("/api/indexnow", require("./routes/indexing.routes"));
app.use("/api/social", require("./routes/socialAutomation.routes"));
app.use("/api/ai-studio", require("./routes/aiNewsStudio.routes"));
app.use("/api/ai-render", require("./routes/aiRender.routes"));
app.use("/api/comments", require("./routes/commentRoutes"));
app.use("/api/newsletter", require("./routes/newsletterRoutes"));
app.use("/api/bookmarks", require("./routes/bookmarkRoutes"));
app.use("/api/search", require("./routes/searchRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/versions", require("./routes/versionRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/settings", require("./routes/siteSettingRoutes"));
app.use("/api/sitemap", require("./routes/sitemapRoutes"));
app.use("/api/redirects", require("./routes/redirectRoutes"));
app.use("/api/videos", require("./routes/videoRoutes"));
app.use("/api", require("./routes/contactRoutes"));
app.use("/", require("./routes/discovery.routes"));

// --- Scheduler ---
require("./utils/scheduler");
require("./utils/seoMonitorScheduler").startSeoMonitor();

// --- HTTP Server + Socket.IO ---
const server = http.createServer(app);
server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    if (!didRetryPortCleanup) {
      didRetryPortCleanup = true;
      console.warn(`Port ${env.port} is already in use. Cleaning it up and retrying once...`);

      try {
        cleanupPort();
        return server.listen(env.port);
      } catch (cleanupError) {
        console.error(`Could not free port ${env.port}.`, cleanupError.message);
      }
    }

    console.error(`Port ${env.port} is still in use after cleanup. Stop the other backend process and retry.`);
    return process.exit(1);
  }

  console.error("Server failed to start", error);
  process.exit(1);
});
initSocket(server);


// ========================
// Health check
// ========================
// ✅ Default API status check
app.get('/', (req, res) => {
  res.send('MERN Backend is Live! API is running...');
});

app.get("/api/health", (req, res) => {
  const mongoStates = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  res.json({
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.round(process.uptime()),
    mongo: {
      state: mongoose.connection.readyState,
      label: mongoStates[mongoose.connection.readyState] || "unknown",
    },
    uploads: {
      uploadDir: env.uploadDir,
      maxBytes: env.maxUploadBytes,
      publicPath: "/uploads",
      cloudinaryConfigured: Boolean(
        process.env.CLOUDINARY_NAME &&
          process.env.CLOUDINARY_KEY &&
          process.env.CLOUDINARY_SECRET
      ),
    },
    cms: {
      publicCacheTtlMs: env.cmsPublicCacheTtlMs,
      publishCron: env.publishCron,
    },
    cors: {
      allowedOrigins,
    },
  });
});

app.use(notFound);
if (SENTRY_DSN) app.use(Sentry.Handlers.errorHandler());
app.use(errorHandler);

const PORT = env.port;
server.listen(PORT, () => console.log(`Server Running on ${PORT}`));
