import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";

export function RoleCard({ title, description, href, label, icon: Icon, tone }: { title: string; description: string; href: string; label: string; icon: LucideIcon; tone: "student" | "teacher" }) {
  return (
    <article className={`role-card ${tone}`}>
      <div className="role-icon"><Icon size={27} /></div>
      <div><p className="role-kicker">Espace {tone === "student" ? "étudiant" : "professeur"}</p><h2>{title}</h2><p>{description}</p></div>
      <ButtonLink href={href}>{label}<ArrowRight size={17} /></ButtonLink>
    </article>
  );
}
