import type { MenuProject } from "@/lib/projects";

/**
 * O elemento-assinatura do site: uma linha de cardápio (número, nome, leader
 * dots, ano) que expande em <details> nativo — sem JS de cliente, teclado e
 * leitor de tela funcionam de graça — revelando a descrição e a stack como
 * "ingredientes".
 */
export function ProjectRow({ project }: { project: MenuProject }) {
  return (
    <details className="group border-b border-grafite/25">
      <summary
        className="list-none cursor-pointer select-none py-4 flex items-baseline gap-3 md:gap-4 marker:hidden
                   [&::-webkit-details-marker]:hidden focus-visible:outline-none"
      >
        <span className="font-mono text-cobre text-sm w-6 shrink-0 tabular-nums">
          {String(project.number).padStart(2, "0")}
        </span>
        <span className="font-display text-xl md:text-2xl text-papel group-hover:text-cobre transition-colors truncate">
          {project.name}
        </span>
        <span className="leader-dots hidden sm:block" aria-hidden="true" />
        <span className="font-mono text-xs md:text-sm text-grafite shrink-0 tabular-nums">
          {project.year}
        </span>
        <span
          className="font-mono text-grafite text-xs shrink-0 transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        >
          ▾
        </span>
      </summary>

      <div className="pl-9 pb-6 pr-2 -mt-1">
        <p className="text-papel/75 max-w-prose mb-4 leading-relaxed">{project.description}</p>

        <ul className="flex flex-wrap gap-2 mb-5" aria-label="Stack técnica (ingredientes)">
          {project.stack.map((item) => (
            <li
              key={item}
              className="font-mono text-xs px-2.5 py-1 rounded border border-grafite/40 text-papel/70"
            >
              {item}
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener"
            className="text-cobre hover:underline"
          >
            Ver esse projeto no ar →
          </a>
          {project.codeUrl && (
            <a
              href={project.codeUrl}
              target="_blank"
              rel="noopener"
              className="text-grafite hover:text-papel transition-colors"
            >
              Ver a receita (código) →
            </a>
          )}
        </div>
      </div>
    </details>
  );
}
