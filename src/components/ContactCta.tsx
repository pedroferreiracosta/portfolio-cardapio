import { siteConfig, whatsappLink } from "@/lib/site-config";
import { Reveal } from "@/components/motion/Reveal";

export function ContactCta() {
  return (
    <section id="contato" className="px-6 md:px-12 max-w-5xl mx-auto py-24 md:py-32 border-t border-grafite/20">
      <Reveal>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cobre mb-4">
          A conta, por favor
        </p>
        <h2 className="font-display font-black text-4xl md:text-6xl leading-[1.02] mb-10 text-papel max-w-3xl">
          Bora tirar seu projeto do cardápio e colocar no ar?
        </h2>

        <div className="flex flex-wrap gap-4">
          <a
            href={whatsappLink("Oi! Quero tirar meu projeto do cardápio e colocar no ar.")}
            target="_blank"
            rel="noopener"
            className="px-7 py-3.5 rounded-full bg-cobre text-tinta font-semibold hover:bg-papel transition-colors"
          >
            Chamar no WhatsApp
          </a>
          <a
            href={`mailto:${siteConfig.email}`}
            className="px-7 py-3.5 rounded-full border border-grafite/50 text-papel hover:border-papel transition-colors"
          >
            Mandar um e-mail
          </a>
        </div>
      </Reveal>
    </section>
  );
}
