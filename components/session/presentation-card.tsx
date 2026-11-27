import type { Presentation } from "@/types/evaluation";
import { CheckCircle2, Clock3, Radio } from "lucide-react";

const statusMeta = {
  completed: { label: "Terminée", icon: CheckCircle2 },
  "in-progress": { label: "En cours", icon: Radio },
  upcoming: { label: "À venir", icon: Clock3 },
};

export function PresentationCard({ presentation, compact = false }: { presentation: Presentation; compact?: boolean }) {
  const meta = statusMeta[presentation.status];
  const Icon = meta.icon;
  return (
    <article className={`presentation-card ${presentation.status}`}>
      <span className="order">{presentation.order}</span>
      <div className="presentation-main"><h3>{presentation.title}</h3><p>{presentation.speakers.map((s) => `${s.firstName} ${s.lastName}`).join(" · ")}</p></div>
      <span className="status"><Icon size={14} />{meta.label}</span>
      {!compact && <button disabled type="button" className="text-button">Évaluer <span className="sr-only">{presentation.title}</span></button>}
    </article>
  );
}
