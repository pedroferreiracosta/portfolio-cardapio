import { siteConfig } from "@/lib/site-config";

export function Footer() {
  return (
    <footer className="px-6 md:px-12 max-w-5xl mx-auto py-10 border-t border-grafite/20 flex flex-wrap items-center justify-between gap-4">
      <p className="font-display text-papel/80">{siteConfig.name}</p>
      <nav className="flex gap-6 font-mono text-xs uppercase tracking-wider text-grafite">
        <a href="#cardapio" className="hover:text-papel transition-colors">Cardápio</a>
        <a href={siteConfig.instagramUrl} target="_blank" rel="noopener" className="hover:text-papel transition-colors">
          Instagram
        </a>
        <a href="#contato" className="hover:text-papel transition-colors">Contato</a>
      </nav>
      <p className="font-mono text-xs text-grafite w-full sm:w-auto">
        © {new Date().getFullYear()} {siteConfig.name}.
      </p>
    </footer>
  );
}
