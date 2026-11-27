import { ArrowDown, CheckCircle2, Presentation, School, Users } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { RoleCard } from "@/components/session/role-card";

const steps = [
  { icon: Presentation, title: "Préparer", text: "Le professeur organise la séance et les passages." },
  { icon: Users, title: "Observer", text: "La classe écoute chaque présentation avec attention." },
  { icon: CheckCircle2, title: "Évaluer", text: "Chacun s’appuie sur une grille commune et transparente." },
];

export default function Home() {
  return <><AppHeader /><PageContainer className="home-page"><section className="hero"><span className="demo-pill">Prototype pédagogique · Phase 1</span><p className="eyebrow">L’oral, évalué autrement</p><h1>Des retours plus clairs.<br /><span>Des oraux plus confiants.</span></h1><p className="hero-copy">Éval&apos;Prés facilite l’évaluation collective des présentations orales, dans un cadre simple, équitable et bienveillant.</p><a href="#espaces" className="discover">Choisir mon espace <ArrowDown size={16} /></a></section><section id="espaces" className="roles" aria-labelledby="roles-title"><div className="center-heading"><p className="eyebrow">Commencer</p><h2 id="roles-title">Choisissez votre espace</h2><p>Deux parcours distincts, une même grille d’évaluation.</p></div><div className="role-grid"><RoleCard title="J’évalue une présentation" description="Consultez la séance en cours, choisissez une présentation et découvrez la grille d’évaluation." href="/etudiant" label="Accéder à l’espace étudiant" icon={Users} tone="student" /><RoleCard title="Je pilote la séance" description="Préparez les passages, suivez les évaluations et consultez une synthèse des résultats." href="/professeur" label="Accéder au tableau de bord" icon={School} tone="teacher" /></div></section><section className="how"><div className="center-heading"><p className="eyebrow">Un cadre partagé</p><h2>Comment ça fonctionne ?</h2></div><div className="steps">{steps.map((step, i) => <article key={step.title}><span className="step-number">0{i + 1}</span><div className="step-icon"><step.icon size={22} /></div><h3>{step.title}</h3><p>{step.text}</p></article>)}</div></section></PageContainer><footer>Éval&apos;Prés · Outil pédagogique de démonstration</footer></>;
}
