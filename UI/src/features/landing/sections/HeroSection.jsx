import React from 'react';
import Heading from '../../../components/Heading.jsx';
import { media } from '../../../sitePaths.js';
import BrandLogo from '../../../components/brand/BrandLogo.jsx';

export default function HeroSection({ t }) {
  return (
    <section className="hero" id="home" tabIndex={-1}>
      <img className="hero-image" src={media('hero')} srcSet={`${media('hero-small')} 768w, ${media('hero')} 1536w`}
        sizes="100vw" alt="" width="1536" height="1024" fetchPriority="high" />
      <div className="container hero-content">
        <BrandLogo placement="hero" />
        <Heading as="h1" {...t.hero} />
        <p className="hero-styles">{t.footer.description}</p>
        <div className="hero-actions">
          <a href="#styles" className="button button-primary">{t.hero.explore}</a>
          <a href="#appointment" className="button button-ghost">{t.hero.book}</a>
        </div>
      </div>
      <span className="hero-caption">{t.demoImage}</span>
    </section>
  );
}
