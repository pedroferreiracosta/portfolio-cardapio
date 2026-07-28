import { siteConfig, whatsappLink } from "@/lib/site-config";
import { Reveal } from "@/components/motion/Reveal";
import { FlashlightText } from "@/components/motion/FlashlightText";

export function ContactCta() {
  return (
    <section id="contato" className="px-6 md:px-12 max-w-5xl mx-auto py-24 md:py-32 border-t border-border">
      <Reveal>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent mb-4">
          Próximo passo
        </p>
        <div className="mb-10 max-w-3xl">
          <FlashlightText
            text="Bora tirar seu projeto do papel e colocar no ar?"
            dimColor="#fafafa"
            brightColor="#60a5fa"
            maskSize={260}
            font={{
              fontFamily: "var(--font-display)",
              fontWeight: 900,
              fontSize: "clamp(2.25rem, 6vw, 3.75rem)",
              lineHeight: "1.02em",
            }}
          />
        </div>

        <div className="flex flex-wrap gap-4">
          <a
            href={whatsappLink("Oi! Quero tirar meu projeto do papel e colocar no ar.")}
            target="_blank"
            rel="noopener"
            className="px-7 py-3.5 rounded-full bg-accent-solid text-on-accent font-semibold hover:bg-fg hover:text-bg transition-colors"
          >
            Chamar no WhatsApp
          </a>
          <a
            href={`mailto:${siteConfig.email}`}
            className="px-7 py-3.5 rounded-full border border-border text-fg hover:border-fg transition-colors"
          >
            Mandar um e-mail
          </a>
        </div>
      </Reveal>
    </section>
  );
}
