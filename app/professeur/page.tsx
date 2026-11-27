import { BarChart3, ClipboardPenLine, FileText, Presentation, Settings2, Users } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { PresentationCard } from "@/components/session/presentation-card";
import { ButtonLink } from "@/components/ui/button-link";
import { SectionHeader } from "@/components/ui/section-header";
import { StatCard } from "@/components/ui/stat-card";
import { demoSession, demoStats } from "@/lib/demo-data";

export const metadata = { title: "Tableau de bord professeur" };

export default function TeacherPage() {
  return <><AppHeader area="Espace professeur" /><PageContainer><section className="page-intro"><div><p className="eyebrow">Tableau de bord</p><h1>Pilotez votre séance</h1><p>Gardez une vue d’ensemble sur les passages et les évaluations.</p></div><span className="demo-pill">Données de démonstration</span></section><section className="teacher-session"><div><small>Séance active · {demoSession.className}</small><h2>{demoSession.title}</h2><p>12 novembre 2026 · 10 h 00 — 11 h 30</p></div><ButtonLink href="/professeur/seance" className="secondary"><Settings2 size={16} /> Configurer</ButtonLink></section><div className="stats"><StatCard label="Présentations" value={demoSession.presentations.length} detail="1 passage terminé" icon={Presentation} /><StatCard label="Évaluations reçues" value={demoStats.evaluations} detail="Démonstration Phase 1" icon={FileText} /><StatCard label="Participants" value={demoSession.participants.length} detail="Élèves inscrits" icon={Users} /></div><div className="dashboard-grid"><section className="panel"><SectionHeader eyebrow="Déroulé" title="Présentations" description="Suivez l’avancement des passages." /><div className="presentation-list">{demoSession.presentations.map((p) => <PresentationCard key={p.id} presentation={p} compact />)}</div></section><aside className="quick-actions"><SectionHeader eyebrow="Accès rapide" title="Actions" /><ButtonLink href="/professeur/evaluation" className="action-link"><span><ClipboardPenLine size={20} /></span><div><strong>Évaluer une présentation</strong><small>Grille et appréciation professorales</small></div></ButtonLink><ButtonLink href="/professeur/resultats" className="action-link"><span><BarChart3 size={20} /></span><div><strong>Consulter les résultats</strong><small>Synthèse et notes de démonstration</small></div></ButtonLink><ButtonLink href="/professeur/seance" className="action-link"><span><Settings2 size={20} /></span><div><strong>Configurer la séance</strong><small>Classe, date et participants</small></div></ButtonLink></aside></div></PageContainer></>;
}
