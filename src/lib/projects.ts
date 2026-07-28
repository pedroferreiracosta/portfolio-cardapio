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
    label: "Landing pages",
    tagline: "Rápidas, diretas, feitas pra converter",
  },
  principais: {
    key: "principais",
    label: "Sites institucionais",
    tagline: "A base sólida de qualquer marca",
  },
  especialidade: {
    key: "especialidade",
    label: "E-commerce & dashboards",
    tagline: "Projetos autorais, com mais camadas",
  },
  sobremesa: {
    key: "sobremesa",
    label: "Experimentos",
    tagline: "Estudos e projetos pessoais",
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
 * Curadoria manual: slugs (nome do repo normalizado) que nunca devem
 * aparecer no portfólio, mesmo tendo deploy de produção ativo. Ajuste essa
 * lista conforme novos projetos entram no ar.
 * - "pedrodesigner": é este mesmo site — mostrá-lo como projeto dele mesmo
 *   é confuso (o visitante clicaria e cairia de volta aqui).
 * - "minhasmusicas": ferramenta pessoal com dado de teste visível
 *   ("TESTE cloudinary apagar") — não está pronta pra vitrine.
 * - "ferreiradetetive": entrega real, mas o layout (ícones genéricos,
 *   corte abrupto pro branco) fica abaixo do nível visual dos outros
 *   projetos da lista.
 */
const EXCLUDED_SLUGS = new Set(["pedrodesigner", "minhasmusicas", "ferreiradetetive"]);

/**
 * Descrições revisadas manualmente pra quando o repositório no GitHub não
 * tem (ou tem uma) descrição fraca — evita cair no fallback vazio e, pior,
 * evita mostrar qualquer texto de placeholder pro visitante. Escritas a
 * partir de uma visita real a cada site. Chave é o slug (nome do repo
 * normalizado).
 */
const DESCRIPTION_OVERRIDES: Record<string, string> = {
  adscalesite:
    "Landing page de captação para agência de performance em e-commerce, com formulário de diagnóstico gratuito.",
  ducarmo:
    "Site para professora de canto e técnica vocal, com aulas gravadas, player de músicas e agendamento direto.",
  noveonprojeto:
    "Site para lanchonete de bairro, com cardápio, status de funcionamento ao vivo e pedido pelo WhatsApp.",
  sjcelulares:
    "Landing page para loja de iPhones seminovos, com avaliações do Google e parcelamento em destaque.",
  sjscooters:
    "Site para loja de scooters elétricas, com modelos, agendamento de test-ride e loja integrada.",
  snapreceipt:
    "SaaS que usa IA pra transformar foto de recibo em despesa organizada, sem planilha e sem digitação manual.",
};

/**
 * Cruza repositórios do GitHub com projetos da Vercel pelo nome. Critério de
 * entrada no portfólio: só repositórios com deploy de produção ativo na
 * Vercel e fora da curadoria manual acima — sem link ao vivo, sem card no
 * portfólio. Sem descrição própria e sem override, o card some parte de
 * "descrição" em vez de mostrar qualquer placeholder — texto tipo "TODO"
 * na tela pra um visitante é pior do que não ter descrição nenhuma.
 */
function mergeProjects(repos: GithubRepo[], vercelProjects: VercelProject[]): MenuProject[] {
  const vercelByName = new Map(vercelProjects.map((p) => [normalize(p.name), p]));

  const matched = repos
    .map((repo) => {
      const slug = normalize(repo.name);
      if (EXCLUDED_SLUGS.has(slug)) return null;

      const vp = vercelByName.get(slug);
      if (!vp || !vp.productionUrl) return null;

      const deployedAt = vp.lastDeployedAt ?? repo.pushedAt;

      const project: MenuProject = {
        slug,
        number: 0,
        name: repo.name,
        description: DESCRIPTION_OVERRIDES[slug] ?? repo.description ?? "",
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
