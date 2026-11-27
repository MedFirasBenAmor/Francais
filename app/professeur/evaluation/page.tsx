import { ClipboardPenLine } from "lucide-react";
import { TeacherWorkspace } from "@/components/evaluation/teacher-workspace";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = { title: "Évaluation professorale" };

export default function TeacherEvaluationPage() {
  return <><AppHeader area="Évaluation professorale" backHref="/professeur" /><PageContainer><section className="page-intro"><div><p className="eyebrow">Grille professeur</p><h1>Évaluer une présentation</h1><p>La séance active et ses présentations sont chargées depuis cet appareil.</p></div><span className="demo-pill"><ClipboardPenLine size={14} /> Sauvegarde locale</span></section><TeacherWorkspace /></PageContainer></>;
}
