import React from 'react';
import Heading from '../../../components/Heading.jsx';
import { media } from '../../../sitePaths.js';

export default function AboutSection({ t }) {
  return (
    <section id="about" tabIndex={-1} className="section container">
      <div className="about-frame">
        <div className="about-copy">
          <p className="eyebrow">{t.about.label}</p>
          <Heading {...t.about} />
          <p className="intro">{t.about.intro}</p>
          <p>{t.about.body}</p>
        </div>
        <figure className="portrait">
          <img src={media('portrait')} alt={t.about.alt} width="720" height="960" loading="lazy" decoding="async" />
          <figcaption>{t.demoImage}</figcaption>
        </figure>
      </div>
    </section>
  );
}
