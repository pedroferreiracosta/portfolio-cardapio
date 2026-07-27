import { siteConfig, whatsappLink } from "@/lib/site-config";

export function Header() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 md:px-12 py-4 md:py-5 backdrop-blur-sm bg-tinta/70 border-b border-grafite/20">
      <a href="#hero" className="font-display font-700 text-lg tracking-tight text-papel">
        {siteConfig.name}
      </a>
      <a
        href={whatsappLink("Oi! Vi seu cardápio de projetos e quero conversar.")}
        target="_blank"
        rel="noopener"
        className="font-mono text-xs uppercase tracking-wider px-4 py-2 rounded-full bg-cobre text-tinta font-medium hover:bg-papel transition-colors"
      >
        Falar no WhatsApp
      </a>
    </header>
  );
}
