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

export function ProjectCard({ project }: { project: MenuProject }) {
  return (
    <article className="group rounded-2xl border border-border bg-surface overflow-hidden transition-colors hover:bg-surface-hover">
      <a
        href={project.liveUrl}
        target="_blank"
        rel="noopener"
        className="block relative aspect-video overflow-hidden border-b border-border bg-bg"
      >
        <img
          src={previewUrl(project.liveUrl)}
          alt={`Prévia do site ${project.name}`}
          width={1280}
          height={800}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
      </a>

      <div className="p-6">
        <div className="flex items-center gap-3 mb-3 font-mono text-xs tabular-nums">
          <span className="text-accent">{String(project.number).padStart(2, "0")}</span>
          <span className="text-muted-fg">{project.year}</span>
        </div>

        <h3 className="font-display text-xl font-semibold text-fg mb-2">{project.name}</h3>
        {project.description && (
          <p className="text-muted-fg text-sm leading-relaxed mb-5">{project.description}</p>
        )}

        <ul className="flex flex-wrap gap-2 mb-5" aria-label="Stack técnica">
          {project.stack.map((item) => (
            <li
              key={item}
              className="font-mono text-xs px-2.5 py-1 rounded border border-border text-muted-fg"
            >
              {item}
            </li>
          ))}
        </ul>

        {project.testimonial && (
          <blockquote className="border-l-2 border-accent-solid pl-4 mb-5">
            <p className="text-fg/85 text-sm italic leading-relaxed">
              &ldquo;{project.testimonial.quote}&rdquo;
            </p>
            <footer className="font-mono text-xs text-muted-fg mt-2">
              {project.testimonial.author}
            </footer>
          </blockquote>
        )}

        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-medium -mx-1">
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener"
            className="px-1 py-2 text-accent hover:underline"
          >
            Ver no ar →
          </a>
          {project.codeUrl && (
            <a
              href={project.codeUrl}
              target="_blank"
              rel="noopener"
              className="px-1 py-2 text-muted-fg hover:text-fg transition-colors"
            >
              Ver o código →
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
