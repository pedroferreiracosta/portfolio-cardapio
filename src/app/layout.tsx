import type { Metadata } from "next";
import { Archivo, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { GlitterWrap } from "@/components/motion/GlitterWrap";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Pedro Ferreira, Designer & desenvolvedor full-stack",
  description:
    "Projetos reais que já coloquei no ar: sites, sistemas e produtos digitais. Vamos conversar sobre o seu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${archivo.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg text-fg font-body">
        <GlitterWrap
          particleCount={160}
          speed={3.5}
          brightness={45}
          style={{ position: "fixed", inset: 0 }}
        />
        {children}
      </body>
    </html>
  );
}
