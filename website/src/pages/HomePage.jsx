import React from 'react';
import HeroSection from '../components/HeroSection';
import TrustBadges from '../components/TrustBadges';
import StatsSection from '../components/StatsSection';
import KioskWorkflow from '../components/KioskWorkflow';
import ServiceCatalog from '../components/ServiceCatalog';
import WhyFinfit from '../components/WhyFinfit';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <TrustBadges />
      <StatsSection />
      <KioskWorkflow />
      <ServiceCatalog />
      <WhyFinfit />
    </>
  );
}
