// Uploads the bundled images to the public Supabase Storage bucket "media", keeping their paths.
// Usage: node --env-file=.env.local scripts/upload-media.mjs [sourceDir]
// Default source: ../build/merchlist-migration/bundle  (layout: wp-content/uploads/...)
// Then set NEXT_PUBLIC_MEDIA_BASE=https://<project>.supabase.co/storage/v1/object/public/media
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Missing Supabase env vars'); process.exit(1); }
const root = path.resolve(process.argv[2] ?? path.join(process.cwd(), '..', 'build', 'merchlist-migration', 'bundle'));
if (!fs.existsSync(root)) { console.error('Source directory not found:', root); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });

const types = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (types[path.extname(e.name).toLowerCase()]) files.push(p);
  }
})(root);
console.log(`${files.length} files to upload from ${root}`);

let done = 0, skipped = 0, failed = 0;
async function worker() {
  while (files.length) {
    const f = files.pop();
    const rel = path.relative(root, f).split(path.sep).join('/');
    const { error } = await db.storage.from('media').upload(rel, fs.readFileSync(f), {
      contentType: types[path.extname(f).toLowerCase()], upsert: false, cacheControl: '31536000',
    });
    if (!error) done++;
    else if (/already exists|Duplicate/i.test(error.message)) skipped++;
    else { failed++; console.error('FAILED', rel, error.message); }
    if ((done + skipped + failed) % 100 === 0) console.log(`${done} uploaded, ${skipped} existing, ${failed} failed`);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`finished: ${done} uploaded, ${skipped} already present, ${failed} failed`);
