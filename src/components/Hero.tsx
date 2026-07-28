import { siteConfig, whatsappLink } from "@/lib/site-config";
import { HeroReveal } from "@/components/motion/HeroReveal";
import { BlackHole } from "@/components/motion/BlackHole";
import { TextMorph } from "@/components/motion/TextMorph";

const PROJECT_KINDS = ["site", "landing page", "e-commerce", "dashboard", "sistema"];

export function Hero() {
  return (
    <section
      id="hero"
      className="relative min-h-[92svh] flex flex-col justify-center px-6 md:px-12 max-w-5xl mx-auto pt-24 overflow-hidden"
    >
      <BlackHole />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-tinta/20 via-tinta/55 to-tinta pointer-events-none"
      />
      <div className="relative">
        <HeroReveal delay={0}>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-cobre mb-6">
            Cardápio de projetos
          </p>
        </HeroReveal>
        <HeroReveal delay={0.1}>
          <h1 className="font-display font-bold text-[clamp(2.4rem,7vw,5rem)] leading-[0.97] mb-7 text-papel">
            {siteConfig.name}
            <br />
            <span className="font-medium text-papel/60">
              coloca o seu{" "}
              <TextMorph words={PROJECT_KINDS} className="text-cobre" />
              {" "}no ar também.
            </span>
          </h1>
        </HeroReveal>
        <HeroReveal delay={0.2}>
          <p className="max-w-xl text-papel/75 text-lg leading-relaxed mb-10">
            {/* TODO: revisar bio curta */}
            Cada linha do cardápio abaixo é um site ou sistema real que eu já
            publiquei — não protótipo, não mockup. Escolha o prato que mais se
            parece com o que você precisa, e a gente conversa sobre o seu.
          </p>
        </HeroReveal>
        <HeroReveal delay={0.3}>
          <div className="flex flex-wrap gap-4">
            <a
              href={whatsappLink("Oi! Quero um projeto parecido com o que vi no seu cardápio.")}
              target="_blank"
              rel="noopener"
              className="px-6 py-3 rounded-full bg-cobre text-tinta font-semibold hover:bg-papel transition-colors"
            >
              Chamar no WhatsApp
            </a>
            <a
              href="#cardapio"
              className="px-6 py-3 rounded-full border border-grafite/50 text-papel hover:border-papel transition-colors"
            >
              Ver o cardápio
            </a>
          </div>
        </HeroReveal>
      </div>
    </section>
  );
}
