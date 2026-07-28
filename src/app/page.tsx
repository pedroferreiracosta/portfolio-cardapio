import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { TextRevealWall } from "@/components/motion/TextRevealWall";
import { ProjectsSection } from "@/components/ProjectsSection";
import { ProcessSection } from "@/components/ProcessSection";
import { ContactCta } from "@/components/ContactCta";
import { Footer } from "@/components/Footer";
import { getMenuProjects } from "@/lib/projects";

// Revalida uma vez por dia: projetos novos na Vercel/GitHub aparecem no
// portfólio sozinhos, sem precisar editar ou fazer novo deploy do site.
export const revalidate = 86400;

export default async function Home() {
  const { projects, warnings } = await getMenuProjects();

  if (warnings.length > 0) {
    // Fica só no log do servidor — quem visita o site nunca vê isso, a
    // seção de projetos sempre renderiza (com dados mock se precisar).
    console.warn("[projetos] avisos ao buscar projetos:", warnings.join("; "));
  }

  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <div className="border-y border-border bg-surface/40 py-6">
          <TextRevealWall className="max-w-5xl mx-auto px-6 md:px-12" style={{ height: 90 }} />
        </div>
        <ProjectsSection projects={projects} />
        <ProcessSection />
        {/* SocialProof volta quando houver depoimentos reais — ver src/components/SocialProof.tsx */}
        <ContactCta />
      </main>
      <Footer />
    </>
  );
}
