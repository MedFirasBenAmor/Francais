import type { LucideIcon } from "lucide-react";

export function StatCard({ label, value, detail, icon: Icon }: { label: string; value: string | number; detail: string; icon: LucideIcon }) {
  return <article className="stat-card"><span className="icon-box"><Icon size={20} /></span><div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div></article>;
}
