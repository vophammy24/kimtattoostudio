export const base = import.meta.env.BASE_URL;
export const media = (name) => `${base}images/${name}.webp`;
export const homeLink = (page, id) => `${page === 'home' ? '' : base}#${id}`;
export const policyLink = (id) => `${base}${id}/`;
