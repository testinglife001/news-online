const { calculateReadingTime } = require("../../server/utils/readingTime");

describe("calculateReadingTime", () => {
  test("returns 1 for short text", () => {
    expect(calculateReadingTime("<p>Hello world</p>")).toBe(1);
  });

  test("strips HTML tags before counting", () => {
    const html = "<p>One</p><p>Two</p><p>Three</p><p>Four</p>";
    expect(calculateReadingTime(html)).toBe(1);
  });

  test("ceil rounds up word count", () => {
    const words = Array.from({ length: 201 }, (_, i) => `word${i}`).join(" ");
    expect(calculateReadingTime(`<div>${words}</div>`)).toBe(2);
  });

  test("handles empty input", () => {
    expect(calculateReadingTime("")).toBe(1);
    expect(calculateReadingTime("<div></div>")).toBe(1);
  });

  test("handles text with mixed tags and attributes", () => {
    const html = '<section class="content"><h1>Title</h1><p>Body text here</p></section>';
    expect(calculateReadingTime(html)).toBe(1);
  });
});
