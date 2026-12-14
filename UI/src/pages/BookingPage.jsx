import React from 'react';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import AppointmentForm from '../features/appointment/AppointmentForm.jsx';
import { styleIds } from '../i18n/content.js';

export default function BookingPage({ t, preferences }) {
  const style = new URLSearchParams(window.location.search).get('style');
  return (
    <>
      <Navbar t={t} page="booking" preferences={preferences} />
      <main id="main" tabIndex={-1} className="container booking-page">
        <AppointmentForm t={t} language={preferences.language} initialStyle={styleIds.includes(style) ? style : ''} />
      </main>
      <Footer t={t} page="booking" />
    </>
  );
}
