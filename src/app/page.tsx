import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { TextRevealWall } from "@/components/motion/TextRevealWall";
import { MenuSection } from "@/components/MenuSection";
import { ProcessSection } from "@/components/ProcessSection";
import { SocialProof } from "@/components/SocialProof";
import { ContactCta } from "@/components/ContactCta";
import { Footer } from "@/components/Footer";
import { getMenuProjects } from "@/lib/projects";

// Revalida uma vez por dia: projetos novos na Vercel/GitHub aparecem no
// cardápio sozinhos, sem precisar editar ou fazer novo deploy do site.
export const revalidate = 86400;

export default async function Home() {
  const { projects, warnings } = await getMenuProjects();

  if (warnings.length > 0) {
    // Fica só no log do servidor — quem visita o site nunca vê isso, o
    // cardápio sempre renderiza (com dados mock se precisar).
    console.warn("[cardapio] avisos ao buscar projetos:", warnings.join("; "));
  }

  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <div className="border-y border-grafite/20 bg-tinta-alta/40 py-6">
          <TextRevealWall className="max-w-5xl mx-auto px-6 md:px-12" style={{ height: 90 }} />
        </div>
        <MenuSection projects={projects} />
        <ProcessSection />
        <SocialProof />
        <ContactCta />
      </main>
      <Footer />
    </>
  );
}
