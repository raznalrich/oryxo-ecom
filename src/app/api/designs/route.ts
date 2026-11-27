import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getProductByKey } from '@/lib/catalog';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { currentUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const MAX_PREVIEW = 3_000_000; // characters of base64
const MAX_JSON = 600_000; // bytes
const PNG_PREFIX = 'data:image/png;base64,';

/** Stores a customer design (Fabric.js JSON + PNG preview). Supabase when configured, ./.data/designs otherwise (development only). */
export async function POST(req: Request) {
  let body: { productKey?: unknown; json?: unknown; preview?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 });
  }
  const { productKey, json, preview } = body;
  if (typeof productKey !== 'string' || !(await getProductByKey(productKey))) return NextResponse.json({ error: 'unknown product' }, { status: 400 });
  if (typeof preview !== 'string' || !preview.startsWith(PNG_PREFIX) || preview.length > MAX_PREVIEW || !/^[A-Za-z0-9+/=]+$/.test(preview.slice(PNG_PREFIX.length))) {
    return NextResponse.json({ error: 'invalid preview' }, { status: 400 });
  }
  const jsonText = JSON.stringify(json ?? null);
  if (!json || typeof json !== 'object' || !Array.isArray((json as { objects?: unknown }).objects) || jsonText.length > MAX_JSON) {
    return NextResponse.json({ error: 'invalid design data' }, { status: 400 });
  }

  const id = randomUUID();
  const png = Buffer.from(preview.slice(PNG_PREFIX.length), 'base64');
  const db = supabaseAdmin();
  if (db) {
    const user = await currentUser();
    const up = await db.storage.from('designs').upload(`${id}.png`, png, { contentType: 'image/png', upsert: false });
    if (up.error) return NextResponse.json({ error: 'storage failed' }, { status: 500 });
    const ins = await db.from('designs').insert({ id, user_id: user?.id ?? null, product_key: productKey, data: json, preview_path: `${id}.png` });
    if (ins.error) return NextResponse.json({ error: 'database failed' }, { status: 500 });
  } else if (process.env.NODE_ENV !== 'production') {
    const dir = path.join(process.cwd(), '.data', 'designs');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${id}.json`), jsonText);
    fs.writeFileSync(path.join(dir, `${id}.png`), png);
  } else {
    return NextResponse.json({ error: 'storage not configured' }, { status: 503 });
  }
  return NextResponse.json({ id });
}
