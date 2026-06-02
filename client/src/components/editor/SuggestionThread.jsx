import { useState } from "react";

const normalizeSuggestion = (suggestion) => {
  if (typeof suggestion === "string") {
    return { suggestedText: suggestion, status: "pending" };
  }
  return {
    id: suggestion?.id || suggestion?._id || "",
    author: suggestion?.author || "Reviewer",
    suggestedText: suggestion?.suggestedText || "",
    assignee: suggestion?.assignee || "",
    reviewedBy: suggestion?.reviewedBy || null,
    reviewedAt: suggestion?.reviewedAt || "",
    createdAt: suggestion?.createdAt || "",
    status: suggestion?.status || "pending",
  };
};

export default function SuggestionThread({
  suggestions = [],
  onAdd,
  onUpdateStatus,
  availableAssignees = [],
  onNotify,
}) {
  const [text, setText] = useState("");
  const [assignee, setAssignee] = useState("");

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || typeof onAdd !== "function") return;
    onAdd({ suggestedText: trimmed, status: "pending", assignee: assignee || "" });
    if (assignee && typeof onNotify === "function") {
      onNotify({
        type: "suggestion-assigned",
        title: "Suggestion assigned",
        message: `Assigned an editorial suggestion to ${assignee}.`,
      });
    }
    setText("");
    setAssignee("");
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 className="m-0 text-sm font-black text-slate-950">Editorial Suggestions</h4>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-black uppercase tracking-widest text-slate-500">
          {suggestions.length} total
        </span>
      </div>
      {suggestions.map((suggestion, index) => {
        const entry = normalizeSuggestion(suggestion);
        const isPending = entry.status === "pending";
        return (
          <div
            key={`${entry.id || entry.suggestedText}-${index}`}
            className={[
              "mb-2 rounded-xl border p-3",
              entry.status === "accepted" ? "border-emerald-100 bg-emerald-50" : "",
              entry.status === "rejected" ? "border-rose-100 bg-rose-50" : "",
              isPending ? "border-sky-100 bg-sky-50" : "",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="m-0 text-sm text-slate-700">{entry.suggestedText}</p>
              <span className="rounded-full bg-white px-2 py-1 text-[10px] font-black uppercase text-slate-600">
                {entry.status}
              </span>
            </div>
            {!!entry.assignee && (
              <p className="mt-1 text-xs font-semibold text-slate-600">
                Assignee: <span className="text-slate-900">{entry.assignee}</span>
              </p>
            )}
            <p className="mt-1 text-[11px] font-semibold text-slate-500">
              {entry.createdAt ? `Created ${new Date(entry.createdAt).toLocaleString()}` : "New suggestion"}
              {entry.reviewedAt ? ` | Reviewed ${new Date(entry.reviewedAt).toLocaleString()}` : ""}
            </p>
            {typeof onUpdateStatus === "function" && (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => onUpdateStatus(index, "accepted")} className="rounded-lg border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-700">
                  Accept
                </button>
                <button type="button" onClick={() => onUpdateStatus(index, "rejected")} className="rounded-lg border border-rose-200 bg-white px-3 py-1 text-xs font-bold text-rose-700">
                  Reject
                </button>
                {!isPending && (
                  <button type="button" onClick={() => onUpdateStatus(index, "pending")} className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700">
                    Reopen
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {!suggestions.length && <p className="text-sm text-slate-500">No editorial suggestions for this block.</p>}

      <div className="mt-3 flex gap-2">
        <select
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          className="w-36 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500"
        >
          <option value="">Assign</option>
          {availableAssignees.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Suggest edit"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500"
        />

        <button type="button" onClick={submit} className="rounded-xl bg-slate-950 px-3 py-2 text-sm font-bold text-white">
          Suggest
        </button>
      </div>
    </div>
  );
}
