import type { MenuProject } from "@/lib/projects";

/** Hotlinks microlink.io's free screenshot API — `embed=screenshot.url` makes
 * it 302-redirect straight to the rendered PNG, so a plain <img src> gets a
 * live preview of the deployed project with no server-side fetch or API key. */
function previewUrl(liveUrl: string) {
  const params = new URLSearchParams({
    url: liveUrl,
    screenshot: "true",
    meta: "false",
    embed: "screenshot.url",
    "viewport.width": "1280",
    "viewport.height": "800",
  });
  return `https://api.microlink.io/?${params.toString()}`;
}

/**
 * O elemento-assinatura do site: uma linha de cardápio (número, nome, leader
 * dots, ano) que expande em <details> nativo — sem JS de cliente, teclado e
 * leitor de tela funcionam de graça — revelando a descrição e a stack como
 * "ingredientes". No hover (ou foco, via teclado) do nome, uma prévia — o
 * screenshot ao vivo do site — aparece flutuando sobre o cardápio, como a
 * foto de um prato.
 */
export function ProjectRow({ project }: { project: MenuProject }) {
  return (
    <details className="group relative border-b border-grafite/25">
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

        <div
          aria-hidden="true"
          className="hidden md:block absolute right-0 top-full z-20 mt-2 w-80 -translate-y-1 scale-95 opacity-0
                     pointer-events-none transition-all duration-200 ease-out
                     group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100
                     group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100"
        >
          <img
            src={previewUrl(project.liveUrl)}
            alt=""
            width={1280}
            height={800}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="aspect-video w-full rounded-lg border border-grafite/40 bg-tinta-alta object-cover shadow-2xl shadow-black/50"
          />
        </div>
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
