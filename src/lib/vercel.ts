export type VercelProject = {
  name: string;
  productionUrl: string | null;
  lastDeployedAt: string | null;
  framework: string | null;
};

export type VercelResult = {
  projects: VercelProject[];
  error: string | null;
};

/**
 * A API da Vercel devolve, em `url`, o endereço do deployment específico
 * (com hash aleatório — muda a cada deploy). O domínio estável do projeto
 * vem em `alias`: preferimos um domínio próprio, depois o `*.vercel.app`
 * curto, e só caímos pro `url` bruto se nada mais existir.
 */
function pickProductionUrl(
  target: { url?: string; alias?: string[] } | undefined
): string | null {
  if (!target) return null;
  const aliases = (target.alias ?? []).filter(
    (a) => !a.includes("-git-") && !a.endsWith("-projects.vercel.app")
  );
  const customDomain = aliases.find((a) => !a.endsWith(".vercel.app"));
  const shortVercelAlias = aliases.find((a) => a.endsWith(".vercel.app"));
  const chosen = customDomain ?? shortVercelAlias ?? target.url;
  return chosen ? `https://${chosen}` : null;
}

/**
 * Projetos com deploy de produção na Vercel. Nunca lança — sem token, ou com
 * a API fora do ar, devolve lista vazia + motivo, e quem chama decide o
 * fallback (dados mock), pra a página nunca quebrar por causa disso.
 */
export async function fetchVercelProjects(): Promise<VercelResult> {
  const token = process.env.VERCEL_API_TOKEN;
  const teamId = process.env.VERCEL_TEAM_ID;

  if (!token) {
    return { projects: [], error: "VERCEL_API_TOKEN não configurado" };
  }

  try {
    const url = new URL("https://api.vercel.com/v9/projects");
    url.searchParams.set("limit", "100");
    if (teamId) url.searchParams.set("teamId", teamId);

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 60 * 60 * 24 },
    });

    if (!res.ok) {
      return { projects: [], error: `Vercel respondeu ${res.status}` };
    }

    const data = (await res.json()) as {
      projects: Array<{
        name: string;
        framework: string | null;
        targets?: {
          production?: { url?: string; alias?: string[]; readyState?: string; createdAt?: number };
        };
        latestDeployments?: Array<{
          url?: string;
          alias?: string[];
          target?: string | null;
          readyState?: string;
          createdAt?: number;
        }>;
      }>;
    };

    const projects: VercelProject[] = data.projects.map((project) => {
      const prod =
        project.targets?.production ??
        project.latestDeployments?.find((d) => d.target === "production" && d.readyState === "READY");

      return {
        name: project.name,
        productionUrl: pickProductionUrl(prod),
        lastDeployedAt: prod?.createdAt ? new Date(prod.createdAt).toISOString() : null,
        framework: project.framework,
      };
    });

    return { projects, error: null };
  } catch (err) {
    return {
      projects: [],
      error: err instanceof Error ? err.message : "Falha desconhecida ao buscar projetos da Vercel",
    };
  }
}
