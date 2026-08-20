import Navigation from "@/components/navigation";
import HeroSection from "@/components/hero-section";
import RoomsSection from "@/components/rooms-section";
import AmenitiesSection from "@/components/amenities-section";
import AboutSection from "@/components/about-section";
import TestimonialsSection from "@/components/testimonials-section";
import BookingSection from "@/components/booking-section";
import Footer from "@/components/footer";
import LiveChat from "@/components/live-chat";
import { SEOHead, seoConfigs } from "@/components/seo-head";
import { FadeInOnScroll, PageLoad, ScrollProgress } from "@/components/animated";

export default function Home() {
  return (
    <div className="min-h-screen">
      <SEOHead {...seoConfigs.home} />
      <ScrollProgress />
      <Navigation />
      <PageLoad>
        <HeroSection />
      </PageLoad>
      <FadeInOnScroll variant="up" delay={80}>
        <RoomsSection />
      </FadeInOnScroll>
      <FadeInOnScroll variant="up" delay={80}>
        <AmenitiesSection />
      </FadeInOnScroll>
      <FadeInOnScroll variant="up" delay={80}>
        <AboutSection />
      </FadeInOnScroll>
      <FadeInOnScroll variant="up" delay={80}>
        <TestimonialsSection />
      </FadeInOnScroll>
      <FadeInOnScroll variant="up" delay={80}>
        <BookingSection />
      </FadeInOnScroll>
      <Footer />
      <LiveChat />
    </div>
  );
}
