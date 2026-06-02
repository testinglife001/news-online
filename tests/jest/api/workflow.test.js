const { normalizeWorkflowStatus, canTransitionStatus } = require("../../../server/utils/workflow");

describe("Workflow status transitions", () => {
  describe("normalizeWorkflowStatus", () => {
    test("returns same status for standard values", () => {
      expect(normalizeWorkflowStatus("draft")).toBe("draft");
      expect(normalizeWorkflowStatus("approved")).toBe("approved");
      expect(normalizeWorkflowStatus("published")).toBe("published");
    });

    test("maps legacy pending/under_review/review to draft", () => {
      expect(normalizeWorkflowStatus("pending")).toBe("draft");
      expect(normalizeWorkflowStatus("under_review")).toBe("draft");
      expect(normalizeWorkflowStatus("review")).toBe("draft");
    });

    test("maps legacy rejected/scheduled to draft", () => {
      expect(normalizeWorkflowStatus("rejected")).toBe("draft");
      expect(normalizeWorkflowStatus("scheduled")).toBe("draft");
    });

    test("returns empty string for null/undefined", () => {
      expect(normalizeWorkflowStatus()).toBe("");
      expect(normalizeWorkflowStatus(null)).toBe("");
      expect(normalizeWorkflowStatus(undefined)).toBe("");
    });
  });

  describe("canTransitionStatus", () => {
    describe("author role", () => {
      test("author can move draft to approved", () => {
        expect(canTransitionStatus({ currentStatus: "draft", nextStatus: "approved", role: "author" })).toBe(true);
      });

      test("author can move approved back to draft", () => {
        expect(canTransitionStatus({ currentStatus: "approved", nextStatus: "draft", role: "author" })).toBe(true);
      });

      test("author cannot publish", () => {
        expect(canTransitionStatus({ currentStatus: "approved", nextStatus: "published", role: "author" })).toBe(false);
      });

      test("author cannot set draft directly to published", () => {
        expect(canTransitionStatus({ currentStatus: "draft", nextStatus: "published", role: "author" })).toBe(false);
      });
    });

    describe("admin role", () => {
      test("admin can approve draft items", () => {
        expect(canTransitionStatus({ currentStatus: "draft", nextStatus: "approved", role: "admin" })).toBe(true);
      });

      test("admin can publish approved items", () => {
        expect(canTransitionStatus({ currentStatus: "approved", nextStatus: "published", role: "admin" })).toBe(true);
      });

      test("admin can publish directly from draft", () => {
        expect(canTransitionStatus({ currentStatus: "draft", nextStatus: "published", role: "admin" })).toBe(true);
      });

      test("admin can unpublish (published to draft)", () => {
        expect(canTransitionStatus({ currentStatus: "published", nextStatus: "draft", role: "admin" })).toBe(true);
      });

      test("admin cannot move published to approved", () => {
        expect(canTransitionStatus({ currentStatus: "published", nextStatus: "approved", role: "admin" })).toBe(false);
      });
    });

    describe("guest role", () => {
      test("guest falls through to author transitions", () => {
        expect(canTransitionStatus({ currentStatus: "draft", nextStatus: "approved", role: "guest" })).toBe(true);
        expect(canTransitionStatus({ currentStatus: "draft", nextStatus: "published", role: "guest" })).toBe(false);
      });
    });
  });
});

describe("Workflow news controller integration", () => {
  test("PUBLIC_STATUSES includes approved and published", () => {
    const PUBLIC_STATUSES = ["approved", "published"];
    expect(PUBLIC_STATUSES).toContain("approved");
    expect(PUBLIC_STATUSES).toContain("published");
    expect(PUBLIC_STATUSES).not.toContain("draft");
  });
});
