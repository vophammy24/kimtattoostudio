import { useEffect, useState } from 'react';
import { media } from '../../../sitePaths.js';

const demoSize = { fineline: [3000, 4000], lettering: [1668, 1455], mini: [1536, 2048], oldschool: [1080, 1350] };

export function useStyleGallery(style) {
  const [items, setItems] = useState([]);
  const [failed, setFailed] = useState(() => new Set());

  useEffect(() => {
    const controller = new AbortController();
    const query = style ? `?${new URLSearchParams({ style })}` : '';
    fetch(`/api/v1/gallery${query}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json();
      if (!controller.signal.aborted && Array.isArray(data.items)) setItems(data.items);
    }).catch(() => {});
    return () => controller.abort();
  }, [style]);

  return {
    items: items.filter((image) => !failed.has(image.id) && (!style || image.style === style)),
    markFailed: (id) => setFailed((previous) => new Set([...previous, id])),
  };
}

export function styleImages(items, style) {
  const images = items.filter((image) => image.style === style);
  const [width, height] = demoSize[style];
  return images.length ? images : [{ id: `demo-${style}`, style, imageUrl: media(style), demo: true, width, height }];
}

export function galleryAlt(image, t, language) {
  return image.demo ? t.gallery.examples[image.style][1] : image.alt[language];
}
