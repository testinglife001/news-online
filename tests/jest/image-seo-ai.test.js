describe("image SEO AI generation", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    jest.resetModules();
    delete process.env.AI_SEO_PROVIDER;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_MODELS;
    global.fetch = originalFetch;
  });

  test("falls back to local SEO generation when no provider is configured", async () => {
    jest.resetModules();
    const { generateAiSeoFields } = require("../../server/services/imageSeoAi.service");

    const result = await generateAiSeoFields({
      title: "Toyota Corolla Hybrid 2026",
      vehicle_make: "Toyota",
      vehicle_model: "Corolla Hybrid",
      city: "Dhaka",
      country: "Bangladesh",
      category: "car",
    });

    expect(result.ai_provider).toBe("local");
    expect(result.ai_fallback_used).toBe(true);
    expect(result.focus_keyword).toContain("Toyota");
    expect(result.meta_title).toContain("Toyota");
    expect(result.meta_description).toContain("Toyota");
    expect(result.search_phrases).toEqual(expect.arrayContaining([
      "Toyota Corolla Hybrid 2026 photo",
      "Toyota Corolla Hybrid 2026 image",
    ]));
  });

  test("uses OpenRouter when configured and normalizes AI output", async () => {
    process.env.AI_SEO_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "test-openrouter-key";
    process.env.OPENROUTER_MODELS = "meta-llama/llama-3.2-3b-instruct:free";
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  title: "Toyota Corolla Hybrid 2026 Red Dhaka",
                  headline: "Toyota Corolla Hybrid in Dhaka",
                  description: "A descriptive vehicle image for SEO",
                  caption: "Toyota Corolla Hybrid shown in Dhaka",
                  alt_text: "Toyota Corolla Hybrid in Dhaka",
                  focus_keyword: "Toyota Corolla Hybrid",
                  keywords: ["Toyota", "Corolla", "Hybrid", "Sedan"],
                  semantic_keywords: ["hybrid sedan", "fuel efficient car"],
                  search_phrases: ["toyota corolla hybrid price", "toyota corolla hybrid for sale"],
                  ai_generated_tags: ["Car", "Hybrid", "Toyota"],
                  hashtags: ["#Toyota", "#CorollaHybrid"],
                  category: "car",
                  subcategory: "sedan",
                  intent: "commercial",
                  audience: "car buyers",
                  brand: "Toyota",
                  model: "Corolla Hybrid",
                }),
              },
            },
          ],
        }),
    });

    jest.resetModules();
    const { generateAiSeoFields } = require("../../server/services/imageSeoAi.service");

    const result = await generateAiSeoFields({
      title: "Toyota Corolla Hybrid 2026",
      city: "Dhaka",
      country: "Bangladesh",
      vehicle_make: "Toyota",
      vehicle_model: "Corolla Hybrid",
      category: "car",
    });

    expect(global.fetch).toHaveBeenCalled();
    expect(result.ai_provider).toBe("openrouter");
    expect(result.ai_model).toBe("meta-llama/llama-3.2-3b-instruct:free");
    expect(result.focus_keyword).toBe("Toyota Corolla Hybrid");
    expect(result.meta_title).toBe("Toyota Corolla Hybrid 2026 Red Dhaka");
    expect(result.og_title).toBe("Toyota Corolla Hybrid 2026 Red Dhaka");
    expect(result.semantic_keywords).toEqual(expect.arrayContaining(["hybrid sedan", "fuel efficient car"]));
    expect(result.search_phrases).toEqual(expect.arrayContaining(["toyota corolla hybrid price", "toyota corolla hybrid for sale"]));
    expect(result.hashtags).toEqual(expect.arrayContaining(["Toyota", "CorollaHybrid"]));
  });

  test("editor SEO task uses the shared AI SEO generator and returns expanded fields", async () => {
    jest.resetModules();
    const { runEditorAiTask } = require("../../server/services/editorAiService");

    const data = await runEditorAiTask({
      task: "seo",
      payload: {
        title: "Toyota Corolla Hybrid 2026",
        summary: "Fuel efficient hybrid sedan in Dhaka",
        city: "Dhaka",
        country: "Bangladesh",
        publisherName: "News Online",
      },
    });

    expect(data.source).toBeDefined();
    expect(data.result.metaTitle).toBeDefined();
    expect(data.result.ogTitle).toBeDefined();
    expect(Array.isArray(data.result.keywords)).toBe(true);
  });
});
