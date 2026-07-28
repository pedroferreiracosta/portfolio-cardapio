import { CATEGORIES, type MenuProject, type CategoryKey } from "@/lib/projects";
import { ProjectCard } from "./ProjectCard";
import { Reveal, RevealStagger, RevealItem } from "@/components/motion/Reveal";

const ORDER: CategoryKey[] = ["entradas", "principais", "especialidade", "sobremesa"];

export function ProjectsSection({ projects }: { projects: MenuProject[] }) {
  const byCategory = ORDER.map((key) => ({
    category: CATEGORIES[key],
    items: projects.filter((p) => p.category === key),
  })).filter((group) => group.items.length > 0);

  return (
    <section id="projetos" className="px-6 md:px-12 max-w-5xl mx-auto py-20 md:py-28">
      <Reveal>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent mb-3">
          Projetos
        </p>
        <h2 className="font-display font-bold text-3xl md:text-4xl mb-14 text-fg">
          Projetos que já coloquei no ar.
        </h2>
      </Reveal>

      <div className="flex flex-col gap-16">
        {byCategory.map(({ category, items }) => (
          <div key={category.key}>
            <Reveal>
              <div className="flex items-baseline gap-3 mb-1">
                <h3 className="font-display text-sm uppercase tracking-[0.15em] text-fg font-bold px-3 py-1 rounded-full border border-border">
                  {category.label}
                </h3>
              </div>
              <p className="text-muted-fg text-sm mb-6 ml-1">{category.tagline}</p>
            </Reveal>

            <RevealStagger className="grid sm:grid-cols-2 gap-6" stagger={0.1}>
              {items.map((project) => (
                <RevealItem key={project.slug}>
                  <ProjectCard project={project} />
                </RevealItem>
              ))}
            </RevealStagger>
          </div>
        ))}
      </div>
    </section>
  );
}
