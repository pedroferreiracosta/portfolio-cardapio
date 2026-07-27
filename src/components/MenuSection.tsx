import { CATEGORIES, type MenuProject, type CategoryKey } from "@/lib/projects";
import { ProjectRow } from "./ProjectRow";
import { Reveal, RevealStagger, RevealItem } from "@/components/motion/Reveal";

const ORDER: CategoryKey[] = ["entradas", "principais", "especialidade", "sobremesa"];

export function MenuSection({ projects }: { projects: MenuProject[] }) {
  const byCategory = ORDER.map((key) => ({
    category: CATEGORIES[key],
    items: projects.filter((p) => p.category === key),
  })).filter((group) => group.items.length > 0);

  return (
    <section id="cardapio" className="px-6 md:px-12 max-w-5xl mx-auto py-20 md:py-28">
      <Reveal>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cobre mb-3">
          O cardápio
        </p>
        <h2 className="font-display font-bold text-3xl md:text-4xl mb-14 text-papel">
          Escolha um prato — ou peça algo parecido.
        </h2>
      </Reveal>

      <RevealStagger className="flex flex-col gap-14" stagger={0.12}>
        {byCategory.map(({ category, items }) => (
          <RevealItem key={category.key}>
            <div className="flex items-baseline gap-3 mb-1">
              <h3 className="font-display text-sm uppercase tracking-[0.15em] text-musgo font-bold px-3 py-1 rounded-full border border-musgo/60">
                {category.label}
              </h3>
            </div>
            <p className="text-papel/50 text-sm mb-2 ml-1">{category.tagline}</p>
            <ul>
              {items.map((project) => (
                <li key={project.slug}>
                  <ProjectRow project={project} />
                </li>
              ))}
            </ul>
          </RevealItem>
        ))}
      </RevealStagger>
    </section>
  );
}
