import Navbar from '@/components/layout/Navbar.jsx';
import Footer from '@/components/layout/Footer.jsx';
import Hero from '@/components/sections/Hero.jsx';
import Features from '@/components/sections/Features.jsx';
import ServicesPreview from '@/components/sections/ServicesPreview.jsx';
import HowItWorks from '@/components/sections/HowItWorks.jsx';
import Pricing from '@/components/sections/Pricing.jsx';
import About from '@/components/sections/About.jsx';
import Testimonials from '@/components/sections/Testimonials.jsx';
import Contact from '@/components/sections/Contact.jsx';
import CallToAction from '@/components/sections/CallToAction.jsx';

/**
 * LandingPage — top-level page component for the "/" route.
 *
 * Sections are appended here in the order they should appear on the page.
 * Each section is a fully self-contained component (own CSS, own content),
 * so this file stays a thin composition layer.
 *
 * The <title>/<meta> tags below are plain JSX — React 19 automatically
 * hoists them into <head> at render time, so no Helmet library is required.
 */
function LandingPage() {
  return (
    <>
      <title>BookSlot — Book Your Next Appointment in Seconds</title>
      <meta
        name="description"
        content="Find trusted barbershops and salons near you, check real-time availability, and book instantly. No calls, no waiting."
      />

      <Navbar />

      <main>
        <Hero />
        <Features />
        <ServicesPreview />
        <HowItWorks />
        <Pricing />
        <About />
        <Testimonials />
        <Contact />
        <CallToAction />
      </main>

      <Footer />
    </>
  );
}

export default LandingPage;
