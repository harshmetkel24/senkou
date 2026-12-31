import type { ReactNode } from "react";

type HighlightCardProps = {
  label: string;
  value: string;
  icon: ReactNode;
};

export function HighlightCard({ label, value, icon }: HighlightCardProps) {
  if (value === "TBD" || value === "N/A") return null;
  return (
    <div className="rounded-3xl border border-white/15 bg-black/65 p-4 text-left text-white">
      <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-white/90">
        {icon}
        {label}
      </div>
      <p className="mt-3 text-base font-semibold wrap-anywhere xl:text-xl">{value}</p>
    </div>
  );
}
