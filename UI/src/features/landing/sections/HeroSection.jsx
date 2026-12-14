import React from 'react';
import Heading from '../../../components/Heading.jsx';
import { bookingLink, media, stylesLink } from '../../../sitePaths.js';

export default function HeroSection({ t }) {
  return (
    <section className="hero" id="home" tabIndex={-1}>
      <img className="hero-image" src={media('hero')} alt={t.hero.alt} width={3000} height={4000} fetchPriority="high" />
      <div className="container">
        <div className="hero-content">
          <Heading as="h1" {...t.hero} />
          <p className="hero-styles">{t.footer.description}</p>
          <div className="hero-actions">
            <a href={stylesLink()} className="button button-primary">{t.hero.explore}</a>
            <a href={bookingLink} className="button button-ghost">{t.hero.book}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
