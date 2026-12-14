import React from 'react';
import Heading from '../../components/Heading.jsx';
import { bookingLink } from '../../sitePaths.js';

export default function AppointmentSection({ t }) {
  return (
    <section id="appointment" tabIndex={-1} className="section container">
      <div className="appointment-panel">
        <Heading {...t.appointment} />
        <p>{t.appointment.body}</p>
        <a className="button button-primary" href={bookingLink}>{t.appointment.button}</a>
      </div>
    </section>
  );
}
