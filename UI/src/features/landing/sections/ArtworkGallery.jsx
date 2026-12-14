import React, { useRef, useState } from 'react';
import { galleryAlt } from './useStyleGallery.js';
import { usePhotoReveal } from './usePhotoReveal.js';

export default function ArtworkGallery({ images, markFailed, t, language }) {
  const [selected, setSelected] = useState(null);
  const dialog = useRef(null);
  const opener = useRef(null);
  const { revealed, photoPress, recordPointer } = usePhotoReveal();

  function openImage(event, image) {
    if (photoPress(event, image.id)) return;
    opener.current = event.currentTarget;
    setSelected(image);
    dialog.current.showModal();
  }

  return (
    <>
      <p className="photo-touch-hint">{t.gallery.touchHint}</p>
      <div className="artwork-grid">
        {images.map((image) => {
          const alt = galleryAlt(image, t, language);
          return (
            <figure key={image.id} className="gallery-card">
              <button type="button" className="photo-card portfolio-image" data-revealed={revealed === image.id || undefined}
                onPointerDown={recordPointer} onClick={(event) => openImage(event, image)}
                aria-label={`${t.gallery.enlarge} · ${alt}`}>
                <img src={image.imageUrl} alt={alt} width={image.width} height={image.height} loading="lazy" decoding="async"
                  onError={image.demo ? undefined : () => markFailed(image.id)} />
              </button>
              <figcaption>
                <p>{alt}</p>
                {image.demo && <p className="gallery-demo-label">{t.demoImage}</p>}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <dialog className="portfolio-dialog" ref={dialog} aria-label={t.gallery.enlarge} onClose={() => {
        setSelected(null);
        opener.current?.focus();
      }}>
        <button autoFocus type="button" className="portfolio-filter" onClick={() => dialog.current.close()}>{t.gallery.close}</button>
        {selected && <figure>
          <img src={selected.imageUrl} alt={galleryAlt(selected, t, language)} />
          <figcaption>{galleryAlt(selected, t, language)}{selected.demo && ` · ${t.demoImage}`}</figcaption>
        </figure>}
      </dialog>
    </>
  );
}
