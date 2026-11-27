import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { ResultsDashboard } from "@/components/results/results-dashboard";
export const metadata={title:"Résultats"};
export default function ResultsPage(){return <><AppHeader area="Résultats" backHref="/professeur"/><PageContainer><section className="page-intro"><div><p className="eyebrow">Consolidation</p><h1>Résultats de la séance</h1><p>Importez les évaluations des élèves, analysez les moyennes et exportez le bilan.</p></div></section><ResultsDashboard/></PageContainer></>}
