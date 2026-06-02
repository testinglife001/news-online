const ContentVersion = require("../server/models/ContentVersion");
const EditorAiAudit = require("../server/models/EditorAiAudit");
const OperationalEvent = require("../server/models/OperationalEvent");
const Report = require("../server/models/Report");
const packageJson = require("../package.json");
const fs = require("fs");
const path = require("path");

const assertPath = (schema, path, label) => {
  if (!schema.path(path)) {
    throw new Error(`${label} is missing schema path: ${path}`);
  }
};

const checks = [
  () => {
    const requiredDocs = [
      "CHANGELOG.md",
      "docs/editor-production-readiness.md",
      "docs/editor-release-checklist.md",
      "docs/deployment-runbook.md",
    ];
    const missing = requiredDocs.filter((docPath) => !fs.existsSync(path.join(__dirname, "..", docPath)));
    if (missing.length) throw new Error(`missing release docs: ${missing.join(", ")}`);
  },
  () => assertPath(ContentVersion.schema, "note", "ContentVersion"),
  () => assertPath(ContentVersion.schema, "source", "ContentVersion"),
  () => assertPath(EditorAiAudit.schema, "blockId", "EditorAiAudit"),
  () => assertPath(OperationalEvent.schema, "type", "OperationalEvent"),
  () => assertPath(OperationalEvent.schema, "severity", "OperationalEvent"),
  () => assertPath(OperationalEvent.schema, "actor.name", "OperationalEvent actor"),
  () => assertPath(Report.schema, "comments.assignee", "Report comments"),
  () => assertPath(Report.schema, "comments.resolvedAt", "Report comments"),
  () => assertPath(Report.schema, "suggestions.assignee", "Report suggestions"),
  () => assertPath(Report.schema, "suggestions.reviewedAt", "Report suggestions"),
  () => {
    const requiredScripts = ["check:backend", "build:client", "test:smoke", "test:ai:smoke", "test:workflow:api"];
    const missing = requiredScripts.filter((script) => !packageJson.scripts?.[script]);
    if (missing.length) throw new Error(`package.json missing scripts: ${missing.join(", ")}`);
  },
];

try {
  checks.forEach((check) => check());
  console.log("Production readiness checks passed.");
} catch (error) {
  console.error("Production readiness check failed:", error.message);
  process.exit(1);
}
