import React from 'react';
import Heading from '../../../components/Heading.jsx';
import { media } from '../../../sitePaths.js';
import TintedPhoto from './TintedPhoto.jsx';

export default function AboutSection({ t }) {
  return (
    <section id="about" tabIndex={-1} className="section container about-layout">
      <div className="about-copy">
        <p className="eyebrow">{t.about.label}</p>
        <Heading {...t.about} />
        <p className="intro">{t.about.intro}</p>
        <p>{t.about.body}</p>
      </div>
      <TintedPhoto className="portrait" label={t.gallery.originalColors} src={media('portrait')}
        alt={t.about.alt} width={927} height={922} loading="lazy" decoding="async" />
    </section>
  );
}
