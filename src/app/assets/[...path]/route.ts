import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ASSETS_DIR, assetUrl } from '@/lib/asset-folders';

export const runtime = 'nodejs';

const TYPES: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
};
const RESIZABLE = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);

// Small in-memory cache of resized copies, keyed by file + modified time + width (so replacing a file refreshes it).
const resized = new Map<string, Buffer>();
const MAX_CACHED = 40;

const CACHE = () => (process.env.NODE_ENV === 'production' ? 'public, max-age=3600, stale-while-revalidate=86400' : 'no-store');

/**
 * Serves the images in ./assets (category banners, product and customization pictures, home banners).
 * Only image files inside that folder can be read: no traversal, no dotfiles, no other file types (SVG is excluded on purpose).
 * Optional ?w=<pixels> returns a resized WebP (widths are rounded up to a multiple of 200, max 3000) so big originals stay fast.
 */
export async function GET(req: Request, { params }: { params: { path: string[] } }) {
  const root = path.resolve(ASSETS_DIR());
  const segs = params.path.map((s) => {
    try { return /%[0-9a-f]{2}/i.test(s) ? decodeURIComponent(s) : s; } catch { return s; }
  });
  if (segs.some((s) => !s || s === '.' || s === '..' || s.startsWith('.') || /[\\/\0]/.test(s))) return new Response('Not found', { status: 404 });
  const file = path.resolve(root, ...segs);
  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext];
  if (!type || !file.startsWith(root + path.sep)) return new Response('Not found', { status: 404 });

  // Production: pictures are static files in /img (see scripts/build-assets.mjs). Old /assets links are redirected.
  const built = assetUrl(...segs);
  if (built.startsWith('/img/')) return Response.redirect(new URL(built, req.url), 308);

  try {
    const wParam = Number(new URL(req.url).searchParams.get('w'));
    if (RESIZABLE.has(ext) && Number.isFinite(wParam) && wParam >= 16) {
      const width = Math.min(3000, Math.ceil(wParam / 200) * 200);
      const stat = await fs.stat(file);
      const key = `${file}|${stat.mtimeMs}|${width}`;
      let out = resized.get(key);
      if (!out) {
        out = await sharp(file).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
        if (resized.size >= MAX_CACHED) resized.delete(resized.keys().next().value as string);
        resized.set(key, out);
      }
      return new Response(new Uint8Array(out), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': CACHE(), 'X-Content-Type-Options': 'nosniff' } });
    }
    const buf = await fs.readFile(file);
    return new Response(new Uint8Array(buf), { headers: { 'Content-Type': type, 'Cache-Control': CACHE(), 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
