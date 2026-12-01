#!/usr/bin/env node
/**
 * Production build step for the hand-edited picture folders in ./assets (runs automatically before `next build`).
 *
 * Why: serving ./assets through a server function meant shipping every picture (~600 MB) inside every function,
 * which breaks Vercel's limits (function size, and the Hobby plan's 12-function cap). Instead:
 *
 *   - every image is converted to a web-sized WebP (max 1600 px wide, quality 82) in public/img/  -> served by the CDN
 *   - the two home banners also get width variants (name.w800.webp ... name.w3000.webp) for srcset
 *   - data/asset-manifest.json lists the files, so the site can find pictures without the ./assets folder
 *
 * Converted files are cached in node_modules/.cache/asset-build (kept between Vercel builds), keyed by content hash,
 * so only new or changed pictures are converted again.
 *
 * Flags: --clean (ignore the cache)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'assets');
const OUT = path.join(ROOT, 'public', 'img');
const CACHE = path.join(ROOT, 'node_modules', '.cache', 'asset-build');
const MANIFEST = path.join(ROOT, 'data', 'asset-manifest.json');
const IMG = /\.(png|jpe?g|webp|gif|avif)$/i;
const MAX_W = 1600;
const BANNERS = new Set(['mainbanner.png', 'main-banner-mobile.png']);
const BANNER_WIDTHS = [800, 1200, 1600, 2400, 3000];
const clean = process.argv.includes('--clean');

sharp.concurrency(2);

function walk(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), r));
    else if (e.isFile() && IMG.test(e.name)) out.push(r);
  }
  return out;
}

/** Output path (relative to public/img) for a source file: same folders, extension .webp (GIFs are copied as-is). */
const outRel = (rel) => (/\.gif$/i.test(rel) ? rel : rel.replace(/\.[^.]+$/, '.webp'));

async function convert(srcFile, width) {
  return sharp(srcFile, { animated: false }).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 82, effort: 4 }).toBuffer();
}

async function main() {
  if (!fs.existsSync(SRC)) {
    console.log('[assets] no ./assets folder: nothing to build');
    fs.writeFileSync(MANIFEST, JSON.stringify({ files: {} }));
    return;
  }
  const t0 = Date.now();
  if (clean) fs.rmSync(CACHE, { recursive: true, force: true });
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(CACHE, { recursive: true });

  const files = walk(SRC);
  const manifest = {}; // source rel path -> output rel path
  let converted = 0, cached = 0, bytes = 0;

  const jobs = [];
  for (const rel of files) {
    const src = path.join(SRC, ...rel.split('/'));
    const outs = [[outRel(rel), MAX_W]];
    if (BANNERS.has(rel)) for (const w of BANNER_WIDTHS) outs.push([rel.replace(/\.[^.]+$/, `.w${w}.webp`), w]);
    manifest[rel] = outs[0][0];
    jobs.push(async () => {
      const buf = fs.readFileSync(src);
      const hash = crypto.createHash('sha1').update(buf).digest('hex');
      for (const [o, w] of outs) {
        const dest = path.join(OUT, ...o.split('/'));
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (/\.gif$/i.test(o)) { fs.writeFileSync(dest, buf); bytes += buf.length; continue; }
        const key = path.join(CACHE, `${hash}-${w}.webp`);
        let data;
        if (fs.existsSync(key)) { data = fs.readFileSync(key); cached++; }
        else {
          try { data = await convert(src, w); } catch (e) { console.warn(`[assets] could not convert ${rel}: ${e.message} (copied as-is)`); data = null; }
          if (data) { fs.writeFileSync(key, data); converted++; }
        }
        if (!data) { // unreadable by sharp: ship the original under its own name
          const raw = path.join(OUT, ...rel.split('/'));
          fs.writeFileSync(raw, buf);
          manifest[rel] = rel;
          bytes += buf.length;
          continue;
        }
        fs.writeFileSync(dest, data);
        bytes += data.length;
      }
    });
  }

  // Run with a small pool so the build machine is not overloaded.
  let next = 0;
  const pool = Array.from({ length: 4 }, async () => { while (next < jobs.length) await jobs[next++](); });
  await Promise.all(pool);

  fs.writeFileSync(MANIFEST, JSON.stringify({ files: manifest }));
  console.log(`[assets] ${files.length} pictures -> public/img (${(bytes / 1048576).toFixed(1)} MB): ${converted} converted, ${cached} from cache, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch((e) => { console.error(e); process.exit(1); });
