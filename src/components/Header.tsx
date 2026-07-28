import { siteConfig, whatsappLink } from "@/lib/site-config";

const NAV_LINKS = [
  { href: "#projetos", label: "Projetos" },
  { href: "#processo", label: "Processo" },
  { href: "#contato", label: "Contato" },
];

export function Header() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 md:px-12 py-4 backdrop-blur-md bg-bg/75 border-b border-border">
      <a href="#hero" className="font-display font-bold text-lg tracking-tight text-fg">
        {siteConfig.name}
      </a>
      <nav className="hidden md:flex items-center gap-8 font-mono text-xs uppercase tracking-wider text-muted-fg">
        {NAV_LINKS.map((link) => (
          <a key={link.href} href={link.href} className="hover:text-fg transition-colors">
            {link.label}
          </a>
        ))}
      </nav>
      <a
        href={whatsappLink("Oi! Vi seu portfólio e quero conversar.")}
        target="_blank"
        rel="noopener"
        className="font-mono text-xs uppercase tracking-wider px-4 py-2 rounded-full bg-accent-solid text-on-accent font-medium hover:bg-fg hover:text-bg transition-colors"
      >
        Falar no WhatsApp
      </a>
    </header>
  );
}
