import React, { useRef } from 'react';
import Heading from '../../components/Heading.jsx';
import AppointmentForm from './AppointmentForm.jsx';

export default function AppointmentSection({ t }) {
  const dialog = useRef(null);

  function openBooking(event) {
    event.currentTarget.focus();
    dialog.current.showModal();
  }

  return (
    <>
      <section id="appointment" tabIndex={-1} className="section container">
        <div className="appointment-panel">
          <Heading {...t.appointment} />
          <p>{t.appointment.body}</p>
          <button className="button button-primary" type="button" onClick={openBooking}>{t.appointment.button}</button>
        </div>
        <div className="contact">
          <h3>{t.appointment.contact}</h3>
          <p>{t.appointment.pending}</p>
        </div>
      </section>
      <AppointmentForm t={t} dialog={dialog} />
    </>
  );
}
