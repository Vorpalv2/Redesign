import { Preloader } from "@/components/Preloader";
import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { ProcessSection } from "@/components/ProcessSection";
import { SelectedWorkSection } from "@/components/SelectedWorkSection";
import { CapabilitiesDesktopSection } from "@/components/CapabilitiesDesktopSection";
import { ContactMorphSection } from "@/components/ContactMorphSection";
import { Footer } from "@/components/Footer";
import { PortfolioDataProvider } from "@/components/PortfolioDataProvider";
import { getPortfolioData } from "@/lib/portfolio-data";

export default async function HomePage() {
  const data = await getPortfolioData();

  return (
    <PortfolioDataProvider data={data}>
      <Preloader />
      <Header />
      <main className="relative z-10 bg-canvas shadow-[0_14px_45px_rgba(0,0,0,0.12)]">
        <HeroSection />
        <ProcessSection />
        <SelectedWorkSection />
        <CapabilitiesDesktopSection />
        <ContactMorphSection />
      </main>
      <Footer />
    </PortfolioDataProvider>
  );
}
