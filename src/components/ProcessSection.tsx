import { Reveal, RevealStagger, RevealItem } from "@/components/motion/Reveal";

const STEPS = [
  {
    step: "1",
    title: "Pedido",
    // TODO: revisar texto do processo de trabalho
    text: "Você me conta o que precisa — mesmo que ainda esteja bagunçado na sua cabeça.",
  },
  {
    step: "2",
    title: "Prato do dia",
    text: "Eu volto com uma proposta de escopo, prazo e valor, baseada em projetos parecidos.",
  },
  {
    step: "3",
    title: "Preparo",
    text: "Desenvolvimento com atualizações frequentes — sem sumiço, sem surpresa no final.",
  },
  {
    step: "4",
    title: "Serviço",
    text: "Deploy, ajustes finos e entrega no ar, com um período de suporte incluso.",
  },
];

export function ProcessSection() {
  return (
    <section id="processo" className="px-6 md:px-12 max-w-5xl mx-auto py-20 md:py-28 border-t border-grafite/20">
      <Reveal>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cobre mb-3">
          Como funciona
        </p>
        <h2 className="font-display font-bold text-3xl md:text-4xl mb-14 text-papel">
          Monte seu pedido.
        </h2>
      </Reveal>

      <RevealStagger className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8" stagger={0.1}>
        {STEPS.map((s) => (
          <RevealItem key={s.step}>
            <span className="font-mono text-cobre text-sm">{s.step}</span>
            <h3 className="font-display text-xl font-semibold text-papel mt-2 mb-2">{s.title}</h3>
            <p className="text-papel/65 text-sm leading-relaxed">{s.text}</p>
          </RevealItem>
        ))}
      </RevealStagger>
    </section>
  );
}
