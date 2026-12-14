import React from 'react';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import ArtworkGallery from '../features/landing/sections/ArtworkGallery.jsx';
import { StyleSections } from '../features/landing/sections/StylesSection.jsx';
import { styleImages, useStyleGallery } from '../features/landing/sections/useStyleGallery.js';
import { styleIds, styleNames } from '../i18n/content.js';
import { bookingLink, stylesLink } from '../sitePaths.js';

export default function StylesPage({ t, preferences, style }) {
  const { items, markFailed } = useStyleGallery(style);
  const otherImages = items.filter((image) => !image.style);
  const galleryProps = { t, markFailed, language: preferences.language };

  return (
    <>
      <Navbar t={t} page={style ? 'style' : 'styles'} preferences={preferences} />
      <main id="main" tabIndex={-1} className="section container styles-page">
        {style && <a className="text-link" href={stylesLink()}>{t.gallery.backToStyles}</a>}
        <header className="styles-page-heading">
          <h1>{style ? styleNames[style] : t.gallery.title}</h1>
          <p>{style ? t.gallery.examples[style][0] : t.gallery.intro}</p>
          {style && <a className="button button-primary" href={`${bookingLink}?${new URLSearchParams({ style })}`}>{t.gallery.consult}</a>}
        </header>
        {style ? (
          <>
            <ArtworkGallery images={styleImages(items, style)} {...galleryProps} />
            <nav className="style-related" aria-label={t.gallery.otherStyles}>
              <h2>{t.gallery.otherStyles}</h2>
              <ul>{styleIds.filter((id) => id !== style).map((id) => (
                <li key={id}><a className="portfolio-filter" href={stylesLink(id)}>{styleNames[id]}</a></li>
              ))}</ul>
            </nav>
          </>
        ) : (
          <>
            <StyleSections t={t} items={items} markFailed={markFailed} catalog />
            {otherImages.length > 0 && <section className="style-related" aria-labelledby="other-work">
              <h2 id="other-work">{t.gallery.otherWork}</h2>
              <ArtworkGallery images={otherImages} {...galleryProps} />
            </section>}
          </>
        )}
      </main>
      <Footer t={t} page={style ? 'style' : 'styles'} />
    </>
  );
}
