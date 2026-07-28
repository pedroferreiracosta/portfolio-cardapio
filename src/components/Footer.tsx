import { siteConfig } from "@/lib/site-config";
import { Globe } from "@/components/motion/Globe";

export function Footer() {
  return (
    <footer className="px-6 md:px-12 max-w-5xl mx-auto py-10 border-t border-border flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div aria-hidden className="h-10 w-10 shrink-0">
          <Globe
            scale={7}
            speed={1.5}
            smoothing={9}
            dots={{ color: "#60a5fa", size: 4, density: 7, allDots: false }}
            oceanColor="rgba(0,0,0,0)"
            outlineColor="rgba(255,255,255,0.25)"
            showGrid={false}
          />
        </div>
        <p className="font-display text-fg/80">{siteConfig.name}</p>
      </div>
      <nav className="flex gap-6 font-mono text-xs uppercase tracking-wider text-muted-fg">
        <a href="#projetos" className="hover:text-fg transition-colors">Projetos</a>
        <a href={siteConfig.instagramUrl} target="_blank" rel="noopener" className="hover:text-fg transition-colors">
          Instagram
        </a>
        <a href="#contato" className="hover:text-fg transition-colors">Contato</a>
      </nav>
      <p className="font-mono text-xs text-muted-fg w-full sm:w-auto">
        © {new Date().getFullYear()} {siteConfig.name}.
      </p>
    </footer>
  );
}
