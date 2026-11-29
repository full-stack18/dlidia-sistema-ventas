import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

// Importamos la fuente DMSans de Google Fonts
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "D' Lidia - Chifa y Pollería",
  description: "El mejor sabor de Quilmaná directo a tu mesa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      {/* Aplicamos la fuente a todo el cuerpo del documento */}
      <body className={manrope.variable}>{children}</body>
    </html>
  );
}