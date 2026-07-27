import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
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
        <MenuSection projects={projects} />
        <ProcessSection />
        <SocialProof />
        <ContactCta />
      </main>
      <Footer />
    </>
  );
}
