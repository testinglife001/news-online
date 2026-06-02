// Defines the structure for guidance steps.
// Used by both Admin and Public portals.
export const guidanceSchema = {
  id: "string", // Unique ID for the tour
  title: "string",
  steps: [
    {
      target: "string", // CSS selector
      content: "string",
      title: "string",
      delay: "number", // milliseconds
      autoplay: "boolean",
    },
  ],
};

// Example Configuration for News Creation
export const newsCreationGuide = {
  id: "news-creation",
  title: "How to Create News",
  steps: [
    {
      target: "#news-title-input",
      content: "Enter the main headline here. For example: 'Global Markets Surge'",
      title: "Title Input",
      delay: 2000,
      autoplay: true,
    },
    {
      target: "#news-ai-generate-button",
      content: "Click here to automatically generate content based on your title.",
      title: "AI Generation",
      delay: 3000,
      autoplay: true,
    },
  ],
};
