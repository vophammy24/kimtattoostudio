import React from 'react';
import Heading from '../../../components/Heading.jsx';
import { stylesLink } from '../../../sitePaths.js';
import { styleIds, styleNames } from '../../../i18n/content.js';
import { styleImages, useStyleGallery } from './useStyleGallery.js';
import { usePhotoReveal } from './usePhotoReveal.js';
import { useStyleCarousel } from './useStyleCarousel.js';

export function StyleSections({ t, items, markFailed, catalog = false, landing = false }) {
  const Title = catalog ? 'h2' : 'h3';
  const { revealed, photoPress, recordPointer } = usePhotoReveal();
  const { rail, activeIndex } = useStyleCarousel(landing, styleIds.length);
  const styles = landing ? [...styleIds, ...styleIds, ...styleIds] : styleIds;
  return (
    <>
      <p className="photo-touch-hint">{landing ? t.gallery.swipeHint : t.gallery.touchHint}</p>
      <div className={landing ? 'style-groups landing-style-rail' : 'style-groups'} ref={rail}>
        {styles.map((style, index) => {
          const [image] = styleImages(items, style);
          const duplicate = landing && (index < styleIds.length || index >= styleIds.length * 2);
          const titleId = `style-card-${style}-${index}`;
          const actionId = `style-action-${style}-${index}`;
          return (
            <section key={titleId} data-copy={duplicate || undefined} data-active={landing && index === activeIndex || undefined}
              aria-hidden={duplicate || undefined} aria-labelledby={duplicate ? undefined : titleId}>
              <a className="gallery-card style-card" href={stylesLink(style)} aria-labelledby={`${titleId} ${actionId}`}
                tabIndex={duplicate ? -1 : undefined} onPointerDown={recordPointer} onClick={(event) => photoPress(event, style)}>
                <div className="photo-card gallery-media" data-demo-style={image.demo ? style : undefined} data-revealed={revealed === style || undefined}>
                  <img src={image.imageUrl} alt="" width={image.width} height={image.height} loading="lazy" decoding="async"
                    onError={image.demo ? undefined : () => markFailed(image.id)} />
                </div>
                <div className="style-card-caption">
                  <Title id={titleId}>{styleNames[style]}</Title>
                  <p>{t.gallery.examples[style][0]}</p>
                  <span id={actionId} className="style-card-action">{t.gallery.viewStyle} <span aria-hidden="true">→</span></span>
                </div>
              </a>
            </section>
          );
        })}
      </div>
    </>
  );
}

export default function StylesSection({ t }) {
  const { items, markFailed } = useStyleGallery();
  return (
    <section id="styles" tabIndex={-1} className="section gallery landing-styles">
      <div className="container">
        <div className="section-heading"><Heading {...t.gallery} /></div>
        <StyleSections t={t} items={items} markFailed={markFailed} landing />
        <div className="styles-more"><a className="button button-primary" href={stylesLink()}>{t.gallery.viewAllStyles}</a></div>
      </div>
    </section>
  );
}
