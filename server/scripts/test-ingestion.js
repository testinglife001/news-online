const mongoose = require("mongoose");
const { ingestSource } = require("../services/ingestion.service");
const Source = require("../models/Source");
const News = require("../models/News");
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
console.log("CWD:", process.cwd());
console.log("ENV PATH:", require("path").join(__dirname, "../.env"));
console.log("MONGO_URI:", process.env.MONGO_URI);


async function test() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to DB");

  // Create a test source
  const source = await Source.findOneAndUpdate(
    { name: "Test Source" },
    {
      name: "Test Source",
      feedUrl: "https://news.ycombinator.com/rss", // Using a real RSS feed for testing
      type: "rss",
      status: "active",
    },
    { upsert: true, new: true }
  );

  console.log("Source:", source._id);
  const articles = await ingestSource(source._id);
  console.log("Ingested:", articles.length, "new articles");
  
  process.exit(0);
}

test();
