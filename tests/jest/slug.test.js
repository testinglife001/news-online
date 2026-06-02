const { toSlug, buildUniqueSlug } = require("../../server/utils/slug");

describe("toSlug", () => {
  test("lowercases and hyphenates", () => {
    expect(toSlug("Hello World")).toBe("hello-world");
  });

  test("strips special characters", () => {
    expect(toSlug("Hello! World?")).toBe("hello-world");
  });

  test("returns untitled for empty input", () => {
    expect(toSlug("")).toBe("untitled");
    expect(toSlug(null)).toBe("untitled");
    expect(toSlug(undefined)).toBe("untitled");
  });

  test("handles Bangla text", () => {
    const slug = toSlug("বাংলা সংবাদ");
    expect(slug).toBeTruthy();
    expect(slug.length).toBeGreaterThan(0);
  });

  test("collapses multiple hyphens", () => {
    expect(toSlug("a   b")).toBe("a-b");
  });
});

describe("buildUniqueSlug", () => {
  const mockModel = (existingSlugs) => ({
    exists: (query) => {
      const candidate = query.slug;
      return Promise.resolve(existingSlugs.includes(candidate) ? { _id: "exists" } : null);
    },
  });

  test("returns base slug when no conflict", async () => {
    const slug = await buildUniqueSlug(mockModel([]), "hello world");
    expect(slug).toBe("hello-world");
  });

  test("appends suffix on conflict", async () => {
    const slug = await buildUniqueSlug(mockModel(["hello-world"]), "hello world");
    expect(slug).toBe("hello-world-2");
  });

  test("increments suffix for multiple conflicts", async () => {
    const slug = await buildUniqueSlug(mockModel(["hello-world", "hello-world-2", "hello-world-3"]), "hello world");
    expect(slug).toBe("hello-world-4");
  });

  test("excludes currentId from conflict check", async () => {
    const model = {
      exists: (query) => {
        if (query._id && query._id.$ne === "existing-id") return Promise.resolve(null);
        return Promise.resolve(query.slug === "hello-world" ? { _id: "other" } : null);
      },
    };
    const slug = await buildUniqueSlug(model, "hello world", "existing-id");
    expect(slug).toBe("hello-world");
  });

  test("falls back to timestamp suffix after 999 attempts", async () => {
    const conflicts = Array.from({ length: 998 }, (_, i) =>
      i === 0 ? "hello-world" : `hello-world-${i + 1}`
    );
    const slug = await buildUniqueSlug(mockModel(conflicts), "hello world");
    expect(slug).toMatch(/^hello-world-\d{13}$/);
  });
});
