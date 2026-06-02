import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Hash } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import BanglaField from "../../../components/editor/BanglaField";

const SUGGESTED_TAGS = ["breaking", "analysis", "opinion", "exclusive", "live"];

export default function TagCreate() {
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setError("Login required.");
    if (!name.trim()) return setError("Enter a tag name.");

    try {
      setSaving(true);
      setError("");
      await axiosInstance.post("/tags", { name: name.trim() });
      navigate("/admin/tags");
    } catch (err) {
      console.error("Failed to create tag:", err);
      setError(err.response?.data?.message || "Failed to create tag.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Create Tag</h2>
            <p className="text-sm text-slate-500">Two-step workflow with quick presets.</p>
          </div>
          <Link
            to="/admin/tags"
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={14} />
            Back
          </Link>
        </div>

        <div className="mb-6 grid gap-2 sm:grid-cols-2">
          <div
            className={[
              "rounded-xl border p-3 text-sm",
              step === 1 ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white",
            ].join(" ")}
          >
            <p className="font-semibold text-slate-900">Step 1</p>
            <p className="text-slate-600">Choose or type tag</p>
          </div>
          <div
            className={[
              "rounded-xl border p-3 text-sm",
              step === 2 ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white",
            ].join(" ")}
          >
            <p className="font-semibold text-slate-900">Step 2</p>
            <p className="text-slate-600">Review and save</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {step === 1 && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="block text-sm font-semibold text-slate-700">
                Tag Name
                <BanglaField
                  as="input"
                  placeholder="e.g. election-2026"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-800 outline-none ring-offset-1 transition-all focus-visible:ring-2 focus-visible:ring-slate-400"
                />
              </label>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setName(tag)}
                      className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-white"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-700">Preview</p>
              <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
                <Hash size={14} />
                {name || "untitled"}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowLeft size={14} />
              Back
            </button>

            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Next
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Check size={14} />
                {saving ? "Creating..." : "Create Tag"}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
