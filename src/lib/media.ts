/**
 * Images are referenced as /media/<path>. In development they are served from public/media.
 * In production set NEXT_PUBLIC_MEDIA_BASE to a CDN / Supabase Storage public URL and every
 * /media/ reference (data fields and HTML content) is rewritten to it.
 */
const BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE ?? '').replace(/\/$/, '');

export function mediaUrl(p: string | undefined): string {
  if (!p) return '';
  if (!BASE || !p.startsWith('/media/')) return p;
  return BASE + encodeURI(p.slice('/media'.length));
}

export function rewriteMedia(html: string): string {
  if (!BASE) return html;
  return html.replace(/(src|href)="\/media\/([^"]+)"/g, (_m, attr: string, rest: string) => `${attr}="${BASE}/${rest}"`);
}
