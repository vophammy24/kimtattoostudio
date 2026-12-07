import React from 'react';
import Heading from '../../../components/Heading.jsx';
import { media } from '../../../sitePaths.js';
import { styleIds, styleNames } from '../../../i18n/content.js';

export default function StylesSection({ t }) {
  return (
    <section id="styles" tabIndex={-1} className="section container gallery">
      <div className="section-heading">
        <Heading {...t.gallery} />
        <p className="eyebrow">{t.demoImage}</p>
      </div>
      <div className="gallery-grid">
        {styleIds.map((id) => {
          const [description, alt] = t.gallery.examples[id];
          return (
            <figure key={id} className="gallery-card">
              <img src={media(id)} alt={alt} width="640" height="800" loading="lazy" decoding="async" />
              <figcaption>
                <h3>{styleNames[id]}</h3>
                <p>{description}</p>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
