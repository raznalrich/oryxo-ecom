import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Image folders edited by hand (see assets/README.md):
 *
 *   assets/<Category>/banner/banner.*                                  category hero
 *   assets/<Category>/products/<product>/images/*                      shop pictures (first = main)
 *   assets/<Category>/products/<product>/customize/*                   customization editor views
 *
 * A product folder belongs to the product whose URL slug it matches (ignoring case and hyphens),
 * e.g. "short-sleeve-T-shirt" -> /customize/short-sleeve-tshirt.
 */
export interface CategoryMeta { folder: string; eyebrow: string; title: string; eyebrowAr: string; titleAr: string; banner: string | null }
export interface ProductAssets { images: string[]; customize: string[] }

/**
 * The folder name comes from an env-overridable value on purpose: a literal path.join(cwd, 'assets') makes the
 * build's file tracer copy the whole picture folder (~600 MB) into every server function.
 */
export const ASSETS_DIR = () => path.join(process.cwd(), process.env.ASSETS_DIR || 'assets');
const ROOT = ASSETS_DIR;
const IMG = /\.(png|jpe?g|webp|gif|avif)$/i;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

/**
 * Production: pictures are converted at build time (scripts/build-assets.mjs) into public/img and listed in
 * data/asset-manifest.json, so they are served as static files by the CDN and the ./assets folder is not needed at
 * runtime. Development (or no manifest): read ./assets directly, served by the /assets route.
 */
type Manifest = { files: Record<string, string> };
let manifestCache: Manifest | null | undefined;
function manifest(): Manifest | null {
  if (manifestCache === undefined) {
    manifestCache = null;
    if (process.env.NODE_ENV === 'production') {
      try { manifestCache = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'asset-manifest.json'), 'utf8')) as Manifest; } catch { /* not built */ }
      if (manifestCache && Object.keys(manifestCache.files).length === 0) manifestCache = null;
    }
  }
  return manifestCache;
}

const enc = (rel: string) => rel.split('/').map(encodeURIComponent).join('/');

export const assetUrl = (...parts: string[]) => {
  const rel = parts.join('/');
  const m = manifest();
  const out = m?.files[rel];
  return out ? '/img/' + enc(out) : '/assets/' + enc(rel);
};

/** Home banner at a given width: a pre-built variant in production, resized on request in development. */
export function bannerUrl(file: string, width: number): string {
  return manifest()?.files[file] ? `/img/${enc(file.replace(/\.[^.]+$/, `.w${width}.webp`))}` : `/assets/${enc(file)}?w=${width}`;
}

/** Directory listing: from the manifest in production, from the disk otherwise. */
let dirIndex: Map<string, { files: string[]; dirs: string[] }> | null = null;
function listing(dir: string): { files: string[]; dirs: string[] } | null {
  const m = manifest();
  if (!m) return null;
  if (!dirIndex) {
    dirIndex = new Map();
    const get = (d: string) => { let v = dirIndex!.get(d); if (!v) { v = { files: [], dirs: [] }; dirIndex!.set(d, v); } return v; };
    for (const rel of Object.keys(m.files)) {
      const segs = rel.split('/');
      for (let i = 0; i < segs.length; i++) {
        const parent = segs.slice(0, i).join('/');
        const entry = get(parent);
        if (i === segs.length - 1) entry.files.push(segs[i]);
        else if (!entry.dirs.includes(segs[i])) entry.dirs.push(segs[i]);
      }
    }
  }
  const rel = path.relative(ROOT(), dir).split(path.sep).join('/');
  return dirIndex.get(rel === '' ? '' : rel) ?? { files: [], dirs: [] };
}

let metaCache: Record<string, CategoryMeta> | null = null;
export function categoryMeta(): Record<string, CategoryMeta> {
  if (!metaCache) {
    try { metaCache = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'category-meta.json'), 'utf8')); } catch { metaCache = {}; }
  }
  return metaCache as Record<string, CategoryMeta>;
}

interface Index { at: number; exact: Map<string, ProductAssets>; loose: Map<string, ProductAssets>; banners: Map<string, string>; covers: Map<string, string>; brands: string[] }
let index: Index | null = null;

/**
 * Editor views must be in the order front, back, right, left (see VIEW_LABELS). Files named after a side
 * ("front.png", "back.png", "rightside.png", "left-side.jpg", ...) go to that slot; other names keep file-name order after them.
 */
const VIEW_ORDER = ['front', 'back', 'right', 'left'];
const viewRank = (f: string) => {
  const name = f.toLowerCase();
  const i = VIEW_ORDER.findIndex((v) => name.includes(v));
  return i === -1 ? VIEW_ORDER.length : i;
};
const byView = (a: string, b: string) => viewRank(a) - viewRank(b) || natural(a, b);

function files(dir: string): string[] {
  const l = listing(dir);
  if (l) return [...l.files].sort(natural);
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && IMG.test(e.name) && !e.name.startsWith('.')).map((e) => e.name).sort(natural);
  } catch { return []; }
}

function scan(): Index {
  const exact = new Map<string, ProductAssets>();
  const loose = new Map<string, ProductAssets>();
  const banners = new Map<string, string>();
  const covers = new Map<string, string>();
  const brands = files(path.join(ROOT(), 'brands')).map((f) => assetUrl('brands', f));
  for (const [slug, meta] of Object.entries(categoryMeta())) {
    const cdir = path.join(ROOT(), meta.folder);
    const b = files(path.join(cdir, 'banner'))[0];
    if (b) banners.set(slug, assetUrl(meta.folder, 'banner', b));
    // The category picture used on the home page: assets/<Category>/image.* (else the first image in the folder itself).
    const inRoot = files(cdir);
    const cover = inRoot.find((f) => /^image\./i.test(f)) ?? inRoot[0];
    if (cover) covers.set(slug, assetUrl(meta.folder, cover));
    let products: string[] = [];
    const pl = listing(path.join(cdir, 'products'));
    if (pl) products = pl.dirs;
    else try { products = fs.readdirSync(path.join(cdir, 'products'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { /* category folder missing */ }
    for (const pf of products) {
      const base = path.join(cdir, 'products', pf);
      const a: ProductAssets = {
        images: files(path.join(base, 'images')).map((f) => assetUrl(meta.folder, 'products', pf, 'images', f)),
        customize: files(path.join(base, 'customize')).sort(byView).slice(0, 4).map((f) => assetUrl(meta.folder, 'products', pf, 'customize', f)),
      };
      exact.set(pf.toLowerCase(), a);
      if (!loose.has(norm(pf))) loose.set(norm(pf), a);
    }
  }
  return { at: Date.now(), exact, loose, banners, covers, brands };
}

function idx(): Index {
  const ttl = process.env.NODE_ENV === 'production' ? 10 * 60_000 : 5_000; // edit files and refresh within seconds in development
  if (!index || Date.now() - index.at > ttl) index = scan();
  return index;
}

/** Pictures found in the folders for a product slug (exact slug first, then ignoring case and hyphens). */
export function productAssets(slug: string): ProductAssets | undefined {
  const i = idx();
  return i.exact.get(slug.toLowerCase()) ?? i.loose.get(norm(slug));
}

export function categoryBanner(slug: string): string | undefined {
  return idx().banners.get(slug);
}

/** Home-page picture of a category (assets/<Category>/image.png), if the folder has one. */
export function categoryImage(slug: string): string | undefined {
  return idx().covers.get(slug);
}

/** Logos for the home page "Customize world-leading brands" strip: every image in assets/brands/, in file-name order. */
export function brandLogos(): { src: string; name: string }[] {
  return idx().brands.map((src) => {
    const file = decodeURIComponent(src.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
    return { src, name: file.replace(/^\d+[-_ ]*/, '').replace(/[-_]+/g, ' ').trim() };
  });
}
