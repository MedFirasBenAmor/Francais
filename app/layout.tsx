import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Éval'Prés", template: "%s | Éval'Prés" },
  description: "Évaluer les présentations orales avec clarté et bienveillance.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
