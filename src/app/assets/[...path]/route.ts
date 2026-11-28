import fs from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

const TYPES: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
};

/**
 * Serves the images in ./assets (category banners, product and customization pictures).
 * Only image files inside that folder can be read: no traversal, no dotfiles, no other file types (SVG is excluded on purpose).
 */
export async function GET(_req: Request, { params }: { params: { path: string[] } }) {
  const root = path.resolve(process.cwd(), 'assets');
  const segs = params.path.map((s) => {
    try { return /%[0-9a-f]{2}/i.test(s) ? decodeURIComponent(s) : s; } catch { return s; }
  });
  if (segs.some((s) => !s || s === '.' || s === '..' || s.startsWith('.') || /[\\/\0]/.test(s))) return new Response('Not found', { status: 404 });
  const file = path.resolve(root, ...segs);
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type || !file.startsWith(root + path.sep)) return new Response('Not found', { status: 404 });
  try {
    const buf = await fs.readFile(file);
    return new Response(new Uint8Array(buf), {
      headers: {
        'Content-Type': type,
        'Cache-Control': process.env.NODE_ENV === 'production' ? 'public, max-age=3600, stale-while-revalidate=86400' : 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
