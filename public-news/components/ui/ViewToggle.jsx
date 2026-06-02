"use client";

import { cn } from "@/lib/utils";

const modes = [
  { key: "grid", label: "Grid", icon: "▦" },
  { key: "list", label: "List", icon: "☰" },
  { key: "compact", label: "Compact", icon: "—" },
];

export default function ViewToggle({ value, onChange, className }) {
  return (
    <div className={cn("inline-flex items-center border border-line rounded-lg overflow-hidden", className)}>
      {modes.map((m) => (
        <button
          key={m.key}
          onClick={() => onChange(m.key)}
          className={cn(
            "px-3 py-1.5 text-xs font-bold transition-colors",
            value === m.key ? "bg-ink text-paper" : "text-muted hover:text-ink bg-paper"
          )}
          title={m.label}
        >
          {m.icon} <span className="hidden sm:inline ml-1">{m.label}</span>
        </button>
      ))}
    </div>
  );
}
