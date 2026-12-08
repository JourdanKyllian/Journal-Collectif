import type { Metadata } from "next";
import { Montserrat, Poppins, Raleway } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", weight: ["400", "600", "700", "900"] });
const poppins = Poppins({ subsets: ["latin"], weight: ["700", "900"], variable: "--font-poppins" });
const raleway = Raleway({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-raleway" });

/**
 * Métadonnées globales de l'application Next.js.
 */
export const metadata: Metadata = {
  title: "Journal Collectif | Média Local & Participation Citoyenne",
  description: "Actualités locales, alertes mairie, outils citoyens et édition multi-communes.",
};

/**
 * Interface représentant les propriétés du composant RootLayout.
 * 
 * @interface RootLayoutProps
 * @property {React.ReactNode} children - Les composants enfants à rendre dans le layout.
 */
interface RootLayoutProps {
  children: React.ReactNode;
}

/**
 * Composant de mise en page racine (Root Layout).
 * Configure les polices Google, les classes globales et la langue du document.
 * 
 * @param {RootLayoutProps} props - Les propriétés du composant.
 * @returns {JSX.Element} La structure HTML racine de l'application.
 */
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="fr" className="scroll-smooth" suppressHydrationWarning>
      <body className={`${montserrat.variable} ${poppins.variable} ${raleway.variable} font-montserrat antialiased bg-blanc text-noir dark:bg-[#0D1117] dark:text-[#F0F6FC] min-h-screen`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}