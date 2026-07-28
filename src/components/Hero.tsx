import { siteConfig, whatsappLink } from "@/lib/site-config";
import { HeroReveal } from "@/components/motion/HeroReveal";
import { ParticleSphere } from "@/components/motion/ParticleSphere";
import { TextMorph } from "@/components/motion/TextMorph";

const PROJECT_KINDS = ["site", "landing page", "e-commerce", "dashboard", "sistema"];

export function Hero() {
  return (
    <section
      id="hero"
      className="relative min-h-[92svh] flex flex-col justify-center pt-24 overflow-hidden"
    >
      <div
        aria-hidden
        className="absolute top-2 right-2 h-40 w-40 opacity-60
                   sm:h-52 sm:w-52 sm:opacity-70
                   lg:top-10 lg:right-6 lg:h-72 lg:w-72 lg:opacity-90
                   xl:top-1/2 xl:right-[3%] xl:h-[420px] xl:w-[420px] xl:-translate-y-1/2 xl:opacity-100"
      >
        <ParticleSphere sphereColor="#2563eb" particlesCount={2000} />
      </div>
      <div className="relative max-w-5xl w-full mx-auto px-6 md:px-12">
        <HeroReveal delay={0}>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent mb-6">
            Portfólio de projetos
          </p>
        </HeroReveal>
        <HeroReveal delay={0.1}>
          <h1 className="font-display font-bold text-[clamp(2.4rem,7vw,5rem)] leading-[0.97] mb-7 text-fg">
            {siteConfig.name}
            <br />
            <span className="font-medium text-fg/60">
              coloca o seu{" "}
              <TextMorph words={PROJECT_KINDS} className="text-accent" />
              {" "}no ar também.
            </span>
          </h1>
        </HeroReveal>
        <HeroReveal delay={0.2}>
          <p className="max-w-xl text-fg/75 text-lg leading-relaxed mb-10">
            {/* TODO: revisar bio curta */}
            Cada projeto abaixo é um site ou sistema real que eu já publiquei,
            não protótipo, não mockup. Escolha o que mais se parece com o
            que você precisa, e a gente conversa sobre o seu.
          </p>
        </HeroReveal>
        <HeroReveal delay={0.3}>
          <div className="flex flex-wrap gap-4">
            <a
              href={whatsappLink("Oi! Quero um projeto parecido com o que vi no seu portfólio.")}
              target="_blank"
              rel="noopener"
              className="px-6 py-3 rounded-full bg-accent-solid text-on-accent font-semibold hover:bg-fg hover:text-bg transition-colors"
            >
              Chamar no WhatsApp
            </a>
            <a
              href="#projetos"
              className="px-6 py-3 rounded-full border border-border text-fg hover:border-fg transition-colors"
            >
              Ver os projetos
            </a>
          </div>
        </HeroReveal>
      </div>
    </section>
  );
}
