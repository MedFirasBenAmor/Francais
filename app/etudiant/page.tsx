import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { StudentWorkspace } from "@/components/evaluation/student-workspace";
export const metadata={title:"Évaluation étudiante"};
export default function StudentPage(){return <><AppHeader area="Espace étudiant"/><PageContainer><section className="page-intro"><div><p className="eyebrow">Évaluation par les pairs</p><h1>Importer, observer, évaluer</h1><p>Chargez la séance transmise par votre professeur puis choisissez votre identité déclarée.</p></div><span className="demo-pill">Stockage local uniquement</span></section><StudentWorkspace/></PageContainer></>}
