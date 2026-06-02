import { useState } from "react";

const getAuthorLabel = (author) => {
  if (!author) return "Anonymous";
  if (typeof author === "string") return author;
  if (typeof author === "object" && author.name) return author.name;
  return "Anonymous";
};

export default function CommentThread({
  comments = [],
  onAdd,
  onResolve,
  availableAssignees = [],
  onNotify,
}) {
  const [text, setText] = useState("");
  const [assignee, setAssignee] = useState("");

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || typeof onAdd !== "function") return;
    onAdd({ text: trimmed, author: "Admin", assignee: assignee || "" });
    if (assignee && typeof onNotify === "function") {
      onNotify({
        type: "comment-assigned",
        title: "Comment assigned",
        message: `Assigned a review comment to ${assignee}.`,
      });
    }
    setText("");
    setAssignee("");
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 className="m-0 text-sm font-black text-slate-950">Review Comments</h4>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-black uppercase tracking-widest text-slate-500">
          {comments.length} total
        </span>
      </div>
      {comments.map((comment, index) => {
        const entry = typeof comment === "string" ? { text: comment } : comment;
        return (
          <div
            key={`${entry.id || entry.text || "comment"}-${index}`}
            className={entry.resolved ? "mb-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3" : "mb-2 rounded-xl border border-amber-100 bg-amber-50 p-3"}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="m-0 text-sm text-slate-700">
                <strong className="text-slate-950">{getAuthorLabel(entry.author)}</strong>: {entry.text || ""}
              </p>
              <span className={entry.resolved ? "rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-black uppercase text-emerald-700" : "rounded-full bg-amber-100 px-2 py-1 text-[10px] font-black uppercase text-amber-700"}>
                {entry.resolved ? "Resolved" : "Open"}
              </span>
            </div>
            {!!entry.assignee && (
              <p className="mt-1 text-xs font-semibold text-slate-600">
                Assignee: <span className="text-slate-900">{entry.assignee}</span>
              </p>
            )}
            <p className="mt-1 text-[11px] font-semibold text-slate-500">
              {entry.createdAt ? `Created ${new Date(entry.createdAt).toLocaleString()}` : "New comment"}
              {entry.resolvedAt ? ` | Resolved ${new Date(entry.resolvedAt).toLocaleString()}` : ""}
            </p>
            {typeof onResolve === "function" && (
              <button
                type="button"
                onClick={() => onResolve(index, !entry.resolved)}
                className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700"
              >
                {entry.resolved ? "Reopen" : "Resolve"}
              </button>
            )}
          </div>
        );
      })}
      {!comments.length && <p className="text-sm text-slate-500">No review comments for this block.</p>}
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
          placeholder="Add comment"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500"
        />
        <button type="button" onClick={submit} className="rounded-xl bg-slate-950 px-3 py-2 text-sm font-bold text-white">
          Add
        </button>
      </div>
    </div>
  );
}
