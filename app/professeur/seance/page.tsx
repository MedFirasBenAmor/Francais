import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { SessionManager } from "@/components/session/session-manager";
export const metadata={title:"Configuration de la séance"};
export default function SessionPage(){return <><AppHeader area="Configuration" backHref="/professeur"/><PageContainer className="narrow"><section className="page-intro"><div><p className="eyebrow">Préparation</p><h1>Configurer la séance</h1><p>Participants, passages et fichier à distribuer aux élèves.</p></div></section><SessionManager/></PageContainer></>}
