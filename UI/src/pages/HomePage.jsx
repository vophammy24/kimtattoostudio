import React, { useEffect } from 'react';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import HeroSection from '../features/landing/sections/HeroSection.jsx';
import AboutSection from '../features/landing/sections/AboutSection.jsx';
import StylesSection from '../features/landing/sections/StylesSection.jsx';
import ReviewsSection from '../features/landing/sections/ReviewsSection.jsx';
import ContactSection from '../features/landing/sections/ContactSection.jsx';
import AppointmentSection from '../features/appointment/AppointmentSection.jsx';

export default function HomePage({ t, preferences }) {
  // A policy-to-section link may be resolved before React has mounted its target.
  useEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <Navbar t={t} page="home" preferences={preferences} />
      <main id="main" tabIndex={-1}>
        <HeroSection t={t} />
        <AboutSection t={t} />
        <StylesSection t={t} />
        <ReviewsSection t={t} />
        <AppointmentSection t={t} />
        <ContactSection t={t} />
      </main>
      <Footer t={t} page="home" />
    </>
  );
}
