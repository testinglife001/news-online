const express = require("express");
const request = require("supertest");
const { contentValidationSchema } = require("../../server/validations/content.validation");
const indexingController = require("../../server/controllers/indexing.controller");

describe("canonical URL and indexing permission validation", () => {
  test("requires http/https canonical URLs", () => {
    const valid = contentValidationSchema.validate({
      title: "Canonical URL Validation",
      slug: "canonical-url-validation",
      content: "Body",
      canonical_url: "https://example.com/canonical-url-validation",
    });
    expect(valid.error).toBeUndefined();

    const invalid = contentValidationSchema.validate({
      title: "Canonical URL Validation",
      slug: "canonical-url-validation",
      content: "Body",
      canonical_url: "javascript:alert(1)",
    });
    expect(invalid.error).toBeTruthy();
  });

  test("POST /api/indexnow/submit rejects missing URLs", async () => {
    const app = express();
    app.use(express.json());
    app.post("/api/indexnow/submit", indexingController.submitIndexing);
    app.use((err, req, res, next) => res.status(500).json({ message: err.message }));

    const response = await request(app).post("/api/indexnow/submit").send({});
    expect(response.status).toBe(400);
  });

  test("POST /api/indexnow/submit returns controlled per-engine result for allowed URLs", async () => {
    const app = express();
    app.use(express.json());
    app.post("/api/indexnow/submit", indexingController.submitIndexing);
    app.post("/api/indexnow", indexingController.submitIndexing);

    const response = await request(app).post("/api/indexnow/submit").send({ urls: ["https://example.com/news/a"] });
    expect(response.status).toBe(200);
    expect(response.body.urls).toEqual(["https://example.com/news/a"]);
    expect(response.body.results).toHaveProperty("bing");
    expect(response.body.results).toHaveProperty("yahoo");
    expect(response.body.results).toHaveProperty("duckduckgo");

    const indexNowResponse = await request(app).post("/api/indexnow").send({ urls: ["https://example.com/news/a"] });
    expect(indexNowResponse.status).toBe(200);
    expect(indexNowResponse.body.urls).toEqual(["https://example.com/news/a"]);
  });
});
