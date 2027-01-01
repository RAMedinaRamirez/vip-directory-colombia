import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Jost, Manrope } from "next/font/google";
import "./globals.css";
import Encabezado from "@/components/Encabezado";
import Pie from "@/components/Pie";
import BotonAyuda from "@/components/BotonAyuda";
import AvisoEdad from "@/components/AvisoEdad";
import ProteccionMedios from "@/components/ProteccionMedios";

const bodoni = Bodoni_Moda({ variable: "--font-bodoni", subsets: ["latin"], style: ["normal", "italic"] });
const jost = Jost({ variable: "--font-jost", subsets: ["latin"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "VIP Directory Colombia", template: "%s · VIP Directory Colombia" },
  description: "Directorio publicitario independiente de perfiles verificados de personas adultas en Colombia.",
  icons: {
    icon: [
      { url: "/marca/favicon.svg", type: "image/svg+xml" },
      { url: "/marca/favicon-32.png", sizes: "32x32" },
    ],
    apple: "/marca/apple-touch-icon.png",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#0B0B0C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" className={`${bodoni.variable} ${jost.variable} ${manrope.variable} antialiased`}>
      <body className="flex min-h-screen flex-col bg-onix text-marfil">
        <p className="bg-champagne px-4 py-1.5 text-center font-label text-xs tracking-wider text-onix">
          Solo mayores de 18 años · Todos los perfiles se revisan antes de publicarse
        </p>
        <Encabezado />
        <main className="flex-1">{children}</main>
        <Pie />
        <BotonAyuda />
        <AvisoEdad />
        <ProteccionMedios />
      </body>
    </html>
  );
}
