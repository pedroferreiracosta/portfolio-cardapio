import { fetchGithubRepos, type GithubRepo } from "./github";
import { fetchVercelProjects, type VercelProject } from "./vercel";

export type CategoryKey = "entradas" | "principais" | "especialidade" | "sobremesa";

export type Category = {
  key: CategoryKey;
  label: string;
  tagline: string;
};

export const CATEGORIES: Record<CategoryKey, Category> = {
  entradas: {
    key: "entradas",
    label: "Entradas",
    tagline: "Landing pages — rápidas, diretas, feitas pra converter",
  },
  principais: {
    key: "principais",
    label: "Pratos principais",
    tagline: "Sites institucionais — a base sólida de qualquer marca",
  },
  especialidade: {
    key: "especialidade",
    label: "Especialidade da casa",
    tagline: "E-commerces e dashboards — autorais, com mais camadas",
  },
  sobremesa: {
    key: "sobremesa",
    label: "Sobremesa",
    tagline: "Experimentos e projetos pessoais",
  },
};

export type MenuProject = {
  slug: string;
  number: number;
  name: string;
  description: string;
  category: CategoryKey;
  stack: string[];
  liveUrl: string;
  codeUrl: string | null; // null quando o repositório é privado — sem link pra ninguém de fora abrir
  year: number;
};

export type MenuResult = {
  projects: MenuProject[];
  usingMockData: boolean;
  warnings: string[];
};

function normalize(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function inferCategory(repo: GithubRepo): CategoryKey {
  const haystack = `${repo.name} ${repo.description ?? ""} ${repo.topics.join(" ")}`.toLowerCase();

  if (/(shop|loja|store|ecommerce|e-commerce|commerce|cart|checkout)/.test(haystack)) {
    return "especialidade";
  }
  if (/(dashboard|admin|painel|crm|erp|saas|app\b)/.test(haystack)) {
    return "especialidade";
  }
  if (/(landing|lp\b|one-?pager|hero)/.test(haystack)) {
    return "entradas";
  }
  if (/(portfolio|experiment|playground|estudo|sandbox)/.test(haystack)) {
    return "sobremesa";
  }
  return "principais";
}

function inferStack(repo: GithubRepo): string[] {
  const stack = new Set<string>();
  if (repo.language) stack.add(repo.language);
  for (const topic of repo.topics) {
    // Topics tend to include the interesting framework/tool names; skip
    // generic organizational tags that wouldn't read as "ingredientes".
    if (!/^(portfolio|website|projeto|project)$/i.test(topic)) {
      stack.add(topic);
    }
  }
  return Array.from(stack).slice(0, 6);
}

/**
 * Cruza repositórios do GitHub com projetos da Vercel pelo nome. Critério de
 * entrada no cardápio: só repositórios com deploy de produção ativo na
 * Vercel — sem link ao vivo, sem prato no cardápio.
 */
function mergeProjects(repos: GithubRepo[], vercelProjects: VercelProject[]): MenuProject[] {
  const vercelByName = new Map(vercelProjects.map((p) => [normalize(p.name), p]));

  const matched = repos
    .map((repo) => {
      const vp = vercelByName.get(normalize(repo.name));
      if (!vp || !vp.productionUrl) return null;

      const deployedAt = vp.lastDeployedAt ?? repo.pushedAt;

      const project: MenuProject = {
        slug: normalize(repo.name),
        number: 0,
        name: repo.name,
        description: repo.description || "TODO: escrever uma descrição curta pra esse projeto.",
        category: inferCategory(repo),
        stack: inferStack(repo),
        liveUrl: vp.productionUrl,
        codeUrl: repo.isPrivate ? null : repo.htmlUrl,
        year: new Date(deployedAt).getFullYear(),
      };
      return project;
    })
    .filter((p): p is MenuProject => p !== null)
    .sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));

  return matched.map((p, i) => ({ ...p, number: i + 1 }));
}

const MOCK_PROJECTS: Omit<MenuProject, "number">[] = [
  {
    slug: "sj-scooters",
    name: "SJ Scooters Elétricas",
    description:
      "One-page em scrolltelling pra loja de scooters elétricas: vitrine dos modelos, especificações técnicas e CTA direto pro WhatsApp.",
    category: "principais",
    stack: ["Three.js", "GSAP", "HTML", "CSS"],
    liveUrl: "https://sj-scooters.vercel.app",
    codeUrl: "https://github.com/exemplo/sj-scooters",
    year: 2026,
  },
  {
    slug: "loja-moveis-lp",
    name: "Loja de Móveis — Landing",
    description: "Landing page de captação de leads pra uma loja de móveis planejados, com formulário e prova social.",
    category: "entradas",
    stack: ["Next.js", "Tailwind", "TypeScript"],
    liveUrl: "https://loja-moveis-lp.vercel.app",
    codeUrl: "https://github.com/exemplo/loja-moveis-lp",
    year: 2025,
  },
  {
    slug: "studio-arquitetura",
    name: "Estúdio de Arquitetura",
    description: "Site institucional com portfólio de obras, galeria filtrável por categoria e formulário de orçamento.",
    category: "principais",
    stack: ["Next.js", "Sanity", "TypeScript"],
    liveUrl: "https://studio-arquitetura.vercel.app",
    codeUrl: "https://github.com/exemplo/studio-arquitetura",
    year: 2025,
  },
  {
    slug: "mercadinho-bairro",
    name: "Mercadinho de Bairro — E-commerce",
    description: "Loja virtual com catálogo, carrinho e checkout via Pix pra um mercadinho de bairro.",
    category: "especialidade",
    stack: ["Next.js", "Stripe", "PostgreSQL", "Prisma"],
    liveUrl: "https://mercadinho-bairro.vercel.app",
    codeUrl: "https://github.com/exemplo/mercadinho-bairro",
    year: 2025,
  },
  {
    slug: "painel-financeiro",
    name: "Painel Financeiro — Dashboard",
    description: "Dashboard interno de controle financeiro com gráficos, metas e exportação de relatórios.",
    category: "especialidade",
    stack: ["React", "Recharts", "Supabase"],
    liveUrl: "https://painel-financeiro.vercel.app",
    codeUrl: "https://github.com/exemplo/painel-financeiro",
    year: 2024,
  },
  {
    slug: "experimento-shader",
    name: "Experimento com Shaders",
    description: "Estudo pessoal de shaders em WebGL — sem cliente, só curiosidade técnica.",
    category: "sobremesa",
    stack: ["WebGL", "GLSL"],
    liveUrl: "https://experimento-shader.vercel.app",
    codeUrl: "https://github.com/exemplo/experimento-shader",
    year: 2024,
  },
];

export async function getMenuProjects(): Promise<MenuResult> {
  const [githubResult, vercelResult] = await Promise.all([
    fetchGithubRepos(),
    fetchVercelProjects(),
  ]);

  const warnings = [githubResult.error, vercelResult.error].filter(
    (w): w is string => w !== null
  );

  const merged = mergeProjects(githubResult.repos, vercelResult.projects);

  if (merged.length === 0) {
    return {
      projects: MOCK_PROJECTS.map((p, i) => ({ ...p, number: i + 1 })),
      usingMockData: true,
      warnings,
    };
  }

  return { projects: merged, usingMockData: false, warnings };
}
