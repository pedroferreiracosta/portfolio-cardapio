export type GithubRepo = {
  name: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  topics: string[];
  pushedAt: string;
  stars: number;
  isPrivate: boolean;
};

export type GithubResult = {
  repos: GithubRepo[];
  error: string | null;
};

/**
 * Repos do usuário, sem forks nem arquivados — inclui privados, porque o
 * critério de entrada no cardápio é ter deploy público na Vercel, não o
 * repositório em si ser público (o código de um cliente pode ser privado
 * mesmo com o site no ar). `isPrivate` viaja com cada repo pra quem montar o
 * card decidir se mostra o link do código-fonte. Nunca lança — se o token
 * faltar ou a API do GitHub falhar, devolve lista vazia + motivo, e quem
 * chama decide o fallback (dados mock), pra a página nunca quebrar por
 * causa disso.
 */
export async function fetchGithubRepos(): Promise<GithubResult> {
  const username = process.env.GITHUB_USERNAME;
  const token = process.env.GITHUB_API_TOKEN;

  if (!token && !username) {
    return { repos: [], error: "GITHUB_USERNAME nem GITHUB_API_TOKEN configurados" };
  }

  // `/users/:username/repos` só devolve repositórios públicos, mesmo com
  // token — é assim que a API do GitHub funciona pra consultar outra conta.
  // Pra enxergar os privados também, é preciso usar `/user/repos`, que lê a
  // identidade a partir do próprio token (username vira redundante nesse
  // caso, mas continua servindo de fallback sem token).
  const url = token
    ? "https://api.github.com/user/repos?per_page=100&sort=pushed&affiliation=owner"
    : `https://api.github.com/users/${encodeURIComponent(username!)}/repos?per_page=100&sort=pushed`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: 60 * 60 * 24 },
    });

    if (!res.ok) {
      return { repos: [], error: `GitHub respondeu ${res.status}` };
    }

    const data = (await res.json()) as Array<{
      name: string;
      description: string | null;
      html_url: string;
      homepage: string | null;
      language: string | null;
      topics?: string[];
      pushed_at: string;
      stargazers_count: number;
      fork: boolean;
      private: boolean;
      archived: boolean;
    }>;

    const repos: GithubRepo[] = data
      .filter((repo) => !repo.fork && !repo.archived)
      .map((repo) => ({
        name: repo.name,
        description: repo.description,
        htmlUrl: repo.html_url,
        homepage: repo.homepage || null,
        language: repo.language,
        topics: repo.topics ?? [],
        pushedAt: repo.pushed_at,
        stars: repo.stargazers_count,
        isPrivate: repo.private,
      }));

    return { repos, error: null };
  } catch (err) {
    return {
      repos: [],
      error: err instanceof Error ? err.message : "Falha desconhecida ao buscar repositórios",
    };
  }
}
