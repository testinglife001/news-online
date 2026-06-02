import { Grid3X3, List, Table2 } from "lucide-react";

const MODES = [
  { key: "table", label: "Table", icon: Table2 },
  { key: "grid", label: "Grid", icon: Grid3X3 },
  { key: "list", label: "List", icon: List },
];

export default function ViewModeToggle({ mode, setMode }) {
  return (
    <div className="inline-flex overflow-hidden rounded-xl border border-slate-300 bg-white p-1 shadow-sm">
      {MODES.map((entry) => {
        const active = mode === entry.key;
        const Icon = entry.icon;
        return (
          <button
            key={entry.key}
            type="button"
            onClick={() => setMode(entry.key)}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition-all",
              active
                ? "bg-slate-900 text-white shadow"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            ].join(" ")}
          >
            <Icon size={14} />
            {entry.label}
          </button>
        );
      })}
    </div>
  );
}
