const normalizeWorkflowStatus = (status = "") => {
  const raw = String(status || "").toLowerCase();
  if (["under_review", "review", "pending", "rejected", "scheduled"].includes(raw)) return "draft";
  if (raw === "publish") return "published";
  return raw;
};

const AUTHOR_TRANSITIONS = {
  draft: ["draft", "editing", "approved"],
  editing: ["editing", "draft", "approved"],
  approved: ["approved", "draft", "editing"],
  published: ["published"],
  drop: ["drop"],
};

const ADMIN_TRANSITIONS = {
  draft: ["draft", "editing", "approved", "published", "drop"],
  editing: ["editing", "draft", "approved", "published", "drop"],
  approved: ["approved", "published", "draft", "editing", "drop"],
  published: ["published", "draft", "editing", "drop"],
  drop: ["drop", "draft", "editing", "approved", "published"],
};

const canTransitionStatus = ({ currentStatus = "draft", nextStatus = "draft", role = "guest" }) => {
  const current = normalizeWorkflowStatus(currentStatus) || "draft";
  const next = normalizeWorkflowStatus(nextStatus) || current;
  if (current === next) return true;
  const map = role === "admin" ? ADMIN_TRANSITIONS : AUTHOR_TRANSITIONS;
  return Array.isArray(map[current]) && map[current].includes(next);
};

module.exports = {
  normalizeWorkflowStatus,
  canTransitionStatus,
};
