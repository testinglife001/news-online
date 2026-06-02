const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(relativePath, text) {
  const content = read(relativePath);
  if (!content.includes(text)) {
    throw new Error(`${relativePath} is missing ${text}`);
  }
}

const checks = [
  ["server/.env.example", "CLOUDINARY_CLOUD_NAME="],
  ["server/.env.example", "CLOUDINARY_API_KEY="],
  ["server/.env.example", "CLOUDINARY_API_SECRET="],
  ["server/.env.example", "SITE_URL=https://yourdomain.com"],
  ["server/.env.example", "SITE_NAME=Your Site Name"],
  ["server/.env.example", "GOOGLE_SITE_VERIFICATION=your_token"],
  ["server/.env.example", "BING_SITE_VERIFICATION=your_token"],
  ["server/.env.example", "BAIDU_SITE_VERIFICATION=your_token"],
  ["server/.env.example", "YANDEX_SITE_VERIFICATION=your_token"],
  ["server/.env.example", "GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX"],
  ["server/.env.example", "INDEXNOW_KEY="],
  ["public-news/.env.example", "NEXT_PUBLIC_SITE_URL=https://"],
  ["public-news/.env.example", "NEXT_PUBLIC_GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX"],
  ["public-news/.env.example", "NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION="],
  ["public-news/.env.example", "NEXT_PUBLIC_BING_SITE_VERIFICATION="],
  ["public-news/.env.example", "NEXT_PUBLIC_YANDEX_SITE_VERIFICATION="],
  ["public-news/.env.example", "NEXT_PUBLIC_BAIDU_SITE_VERIFICATION="],
  ["client/.env.example", "VITE_SITE_URL=https://yourdomain.com"],
  ["client/.env.example", "VITE_GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX"],
  ["client/.env.example", "VITE_GOOGLE_SITE_VERIFICATION=your_token"],
  ["client/.env.example", "VITE_BING_SITE_VERIFICATION=your_token"],
  ["client/.env.example", "VITE_BAIDU_SITE_VERIFICATION=your_token"],
  ["client/.env.example", "VITE_YANDEX_SITE_VERIFICATION=your_token"],
  ["server/config/env.js", "CLOUDINARY_CLOUD_NAME"],
  ["server/config/env.js", "CLOUDINARY_NAME"],
  ["server/config/env.js", "getPublicSiteUrl"],
];

try {
  checks.forEach(([file, text]) => assertIncludes(file, text));
  console.log("Environment alignment checks passed.");
} catch (error) {
  console.error("Environment alignment check failed:", error.message);
  process.exit(1);
}
