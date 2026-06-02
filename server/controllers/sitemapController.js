const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const SITEMAP_DIR = path.join(__dirname, "..", "..", "public");

exports.regenerate = async (req, res) => {
  try {
    const scriptPath = path.join(__dirname, "..", "scripts", "generate-sitemap.js");
    const result = execSync(`node "${scriptPath}"`, {
      encoding: "utf-8",
      timeout: 60000,
    });
    res.json({ success: true, message: "Sitemaps regenerated successfully.", output: result });
  } catch (error) {
    console.error("Sitemap generation error:", error);
    res.status(500).json({ success: false, message: "Failed to regenerate sitemaps.", error: error.message });
  }
};

exports.status = async (req, res) => {
  try {
    const files = ["sitemap.xml", "sitemap-index.xml", "image-sitemap.xml", "news-sitemap.xml", "robots.txt"].map((f) => {
      const filePath = path.join(SITEMAP_DIR, f);
      let exists = false;
      let mtime = null;
      let size = 0;
      try {
        const stat = fs.statSync(filePath);
        exists = stat.isFile();
        mtime = stat.mtime;
        size = stat.size;
      } catch {}
      return { file: f, exists, lastModified: mtime, sizeBytes: size };
    });
    res.json({ success: true, data: files });
  } catch (error) {
    console.error("Sitemap status error:", error);
    res.status(500).json({ success: false, message: "Failed to check sitemap status." });
  }
};
