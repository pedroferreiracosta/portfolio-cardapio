export type GithubRepo = {
  name: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  topics: string[];
  pushedAt: string;
  stars: number;
};

export type GithubResult = {
  repos: GithubRepo[];
  error: string | null;
};

/**
 * Repos públicos do usuário, sem forks. Nunca lança — se o token faltar ou a
 * API do GitHub falhar, devolve lista vazia + motivo, e quem chama decide o
 * fallback (dados mock), pra a página nunca quebrar por causa disso.
 */
export async function fetchGithubRepos(): Promise<GithubResult> {
  const username = process.env.GITHUB_USERNAME;
  const token = process.env.GITHUB_API_TOKEN;

  if (!username) {
    return { repos: [], error: "GITHUB_USERNAME não configurado" };
  }

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        next: { revalidate: 60 * 60 * 24 },
      }
    );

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
      .filter((repo) => !repo.fork && !repo.private && !repo.archived)
      .map((repo) => ({
        name: repo.name,
        description: repo.description,
        htmlUrl: repo.html_url,
        homepage: repo.homepage || null,
        language: repo.language,
        topics: repo.topics ?? [],
        pushedAt: repo.pushed_at,
        stars: repo.stargazers_count,
      }));

    return { repos, error: null };
  } catch (err) {
    return {
      repos: [],
      error: err instanceof Error ? err.message : "Falha desconhecida ao buscar repositórios",
    };
  }
}
