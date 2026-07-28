import { Reveal, RevealStagger, RevealItem } from "@/components/motion/Reveal";

// TODO: substituir pelos depoimentos/clientes reais (ou remover a seção se ainda não tiver nenhum).
const TESTIMONIALS = [
  {
    quote: "TODO: cole aqui um depoimento real de cliente.",
    author: "Nome do cliente, Empresa",
  },
  {
    quote: "TODO: segundo depoimento, se tiver.",
    author: "Nome do cliente, Empresa",
  },
];

export function SocialProof() {
  return (
    <section className="px-6 md:px-12 max-w-5xl mx-auto py-20 md:py-28 border-t border-border">
      <Reveal>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent mb-3">
          Quem já trabalhou comigo
        </p>
        <h2 className="font-display font-bold text-3xl md:text-4xl mb-14 text-fg">
          Não é só a minha palavra.
        </h2>
      </Reveal>

      <RevealStagger className="grid md:grid-cols-2 gap-8" stagger={0.15}>
        {TESTIMONIALS.map((t, i) => (
          <RevealItem key={i}>
            <blockquote className="border-l-2 border-accent-solid pl-6">
              <p className="font-display italic text-lg text-fg/85 mb-3">&ldquo;{t.quote}&rdquo;</p>
              <footer className="font-mono text-xs text-muted-fg">{t.author}</footer>
            </blockquote>
          </RevealItem>
        ))}
      </RevealStagger>
    </section>
  );
}
