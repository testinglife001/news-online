import { cn } from "@/lib/utils";

const variants = {
  default: "bg-accent text-white",
  breaking: "bg-accent text-white animate-pulse-glow",
  "editors-pick": "bg-amber-500 text-white",
  trending: "bg-blue text-white",
  outline: "border border-line text-muted bg-paper",
  category: "bg-soft text-muted border border-line",
};

export default function Badge({ children, variant = "default", className, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-widest rounded-full",
        variants[variant] || variants.default,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
