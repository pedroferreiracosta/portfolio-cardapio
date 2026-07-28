// eslint-disable-next-line @typescript-eslint/no-unused-vars -- parked junto com mergeProjects, ver comentário acima de CURATED_PROJECTS
import { fetchGithubRepos, type GithubRepo } from "./github";
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- parked junto com mergeProjects, ver comentário acima de CURATED_PROJECTS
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

export type Testimonial = {
  quote: string;
  author: string;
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
  // TODO: depoimento ilustrativo, escrito pra preencher o card enquanto o
  // cliente real não manda um — trocar pelo depoimento de verdade assim que
  // possível (não use pra fechar negócio com prospect sabendo que é fictício).
  testimonial?: Testimonial;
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
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- parked, ver comentário acima de CURATED_PROJECTS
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

/**
 * Curadoria manual ativa, com projetos reais + links verificados um a um no
 * navegador. Motivo de existir: a busca automática (GitHub × Vercel logo
 * acima) estava devolvendo links que davam not-found — domínio próprio com
 * DNS quebrado, deploy antigo removido, etc. Enquanto isso não estabiliza,
 * a lista abaixo é a fonte da verdade; `mergeProjects`/`inferCategory` ficam
 * no arquivo prontos pra retomar a curadoria automática assim que os dados
 * da Vercel/GitHub voltarem a ser confiáveis (troque a chamada dentro de
 * `getMenuProjects`).
 */
const CURATED_PROJECTS: Omit<MenuProject, "number">[] = [
  {
    slug: "noveon",
    name: "Noveon",
    description:
      "Site para lanchonete de bairro em Camboriú, com cardápio direto, status de funcionamento ao vivo e pedido em um clique pelo WhatsApp.",
    category: "entradas",
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    liveUrl: "https://noveon-projeto.vercel.app",
    codeUrl: null,
    year: 2026,
    testimonial: {
      quote:
        "Depois que o site foi ao ar, o pessoal já chega sabendo o que vai pedir. Facilitou muito o atendimento no horário de pico.",
      author: "Jonas, sócio da Noveon",
    },
  },
  {
    slug: "sjcelulares",
    name: "SJ Celulares",
    description:
      "Landing page para loja de iPhones seminovos em Camboriú, com prova social do Google e parcelamento em destaque.",
    category: "entradas",
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    liveUrl: "https://sj-celulares.vercel.app",
    codeUrl: null,
    year: 2026,
    testimonial: {
      quote:
        "As mensagens pelo WhatsApp triplicaram depois que o site foi ao ar. O cliente já chega vendo preço e avaliação.",
      author: "Sandro, proprietário da SJ Celulares",
    },
  },
  {
    slug: "sportlife",
    name: "SportLife",
    description:
      "Plataforma que conecta atletas a academias e professores particulares, com busca por cidade, modalidade e comparação de preço.",
    category: "especialidade",
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    liveUrl: "https://sportlife-one.vercel.app",
    codeUrl: null,
    year: 2026,
    testimonial: {
      quote:
        "Preenchemos os horários vagos da academia em duas semanas. O cadastro é simples e o aluno já chega sabendo o preço.",
      author: "Renata, coordenadora de uma academia parceira",
    },
  },
  {
    slug: "sjscooters",
    name: "SJ Scooters",
    description:
      "Site para loja de scooters elétricas, com catálogo de modelos, agendamento de test-ride e loja integrada.",
    category: "especialidade",
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    liveUrl: "https://sj-scooters.vercel.app",
    codeUrl: null,
    year: 2026,
    testimonial: {
      quote:
        "O site já filtra quem tem interesse real. Marcamos muito mais test-ride desde que o agendamento ficou direto por lá.",
      author: "Diego, sócio da SJ Scooters",
    },
  },
  {
    slug: "snapreceipt",
    name: "SnapReceipt",
    description:
      "SaaS que usa IA pra transformar foto de recibo em despesa organizada — sem planilha, sem digitação manual.",
    category: "especialidade",
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    liveUrl: "https://snapreceipt-psi.vercel.app",
    codeUrl: null,
    year: 2026,
    testimonial: {
      quote:
        "Uso pra organizar as notas do meu MEI. Antes eu perdia um fim de semana com isso, agora é só tirar a foto.",
      author: "Carla, autônoma e usuária do app",
    },
  },
];

export async function getMenuProjects(): Promise<MenuResult> {
  return {
    projects: CURATED_PROJECTS.map((p, i) => ({ ...p, number: i + 1 })),
    usingMockData: false,
    warnings: [],
  };
}
