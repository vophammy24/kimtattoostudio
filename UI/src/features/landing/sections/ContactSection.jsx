import React from 'react';
import { studioContact } from '../../../studioContact.js';
import './contact.css';

export default function ContactSection({ t }) {
  const { email, phone, address, mapsUrl, mapEmbedUrl } = studioContact;
  const labels = t.contact;

  return (
    <section id="contact" className="section container studio-contact" aria-labelledby="contact-title" tabIndex={-1}>
      <h2 id="contact-title">{labels.title}</h2>
      <div className="studio-contact-grid">
        <div className="studio-contact-map">
          {mapEmbedUrl ? (
            <iframe src={mapEmbedUrl} title={labels.mapTitle} loading="lazy" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin" />
          ) : <p>{labels.mapPending}</p>}
        </div>
        <div className="studio-contact-details">
          <dl>
            <div>
              <dt>{labels.email}</dt>
              <dd>{email ? <a href={`mailto:${email}`}>{email}</a> : labels.pending}</dd>
            </div>
            <div>
              <dt>{labels.phone}</dt>
              <dd>{phone ? <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a> : labels.pending}</dd>
            </div>
            <div>
              <dt>{labels.address}</dt>
              <dd>{address || labels.pending}</dd>
            </div>
          </dl>
          {mapsUrl && <a className="button button-primary" href={mapsUrl} target="_blank" rel="noopener noreferrer">
            {labels.directions}
          </a>}
        </div>
      </div>
    </section>
  );
}
