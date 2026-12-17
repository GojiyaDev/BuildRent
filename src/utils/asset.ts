// Prefix a local asset path with the app base path.
// On GitHub Pages the app lives under /<repo>/, so "/images/x.webp" must become "/<repo>/images/x.webp".
// Full URLs (http, https, data, blob) are returned unchanged.
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

export function assetUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) return path;
  return `${BASE}${path.replace(/^\/+/, '')}`;
}
