import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";

export function AppHeader({ area, backHref = "/" }: { area?: string; backHref?: string }) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="Éval'Prés — Accueil">
          <span className="brand-mark"><GraduationCap size={21} /></span>
          <span>Éval&apos;Prés</span>
        </Link>
        {area && (
          <div className="header-side">
            <span className="area-label">{area}</span>
            <Link href={backHref} className="back-link"><ArrowLeft size={16} /> Retour</Link>
          </div>
        )}
      </div>
    </header>
  );
}
