import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getProductByKey } from '@/lib/catalog';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { currentUser } from '@/lib/supabase/server';
import { storeMode } from '@/lib/orders';

export const dynamic = 'force-dynamic';

const MAX_PREVIEW = 3_000_000; // characters of base64 per view
const MAX_JSON = 600_000; // bytes per view
const MAX_VIEWS = 4;
const PNG_PREFIX = 'data:image/png;base64,';

interface ViewIn { index?: unknown; label?: unknown; json?: unknown; preview?: unknown }
interface View { index: number; label: string; json: { objects: unknown[] }; png: Buffer }

function parseView(v: ViewIn): View | null {
  if (typeof v.preview !== 'string' || !v.preview.startsWith(PNG_PREFIX) || v.preview.length > MAX_PREVIEW) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(v.preview.slice(PNG_PREFIX.length))) return null;
  const json = v.json as { objects?: unknown } | null;
  if (!json || typeof json !== 'object' || !Array.isArray(json.objects) || JSON.stringify(json).length > MAX_JSON) return null;
  return {
    index: typeof v.index === 'number' && v.index >= 0 && v.index < MAX_VIEWS ? Math.floor(v.index) : 0,
    label: typeof v.label === 'string' ? v.label.slice(0, 40) : '',
    json: json as { objects: unknown[] },
    png: Buffer.from(v.preview.slice(PNG_PREFIX.length), 'base64'),
  };
}

/**
 * Stores a customer design: one Fabric.js JSON + PNG preview per view (front/back/right/left).
 * Supabase (table designs + private bucket "designs") when configured; ./.data/designs in development otherwise.
 */
export async function POST(req: Request) {
  let body: { productKey?: unknown; views?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 });
  }
  if (typeof body.productKey !== 'string' || !(await getProductByKey(body.productKey))) return NextResponse.json({ error: 'unknown product' }, { status: 400 });
  if (!Array.isArray(body.views) || body.views.length < 1 || body.views.length > MAX_VIEWS) return NextResponse.json({ error: 'invalid views' }, { status: 400 });

  const views: View[] = [];
  for (const raw of body.views as ViewIn[]) {
    const v = raw && typeof raw === 'object' ? parseView(raw) : null;
    if (!v) return NextResponse.json({ error: 'invalid view data' }, { status: 400 });
    views.push(v);
  }
  if (!views.some((v) => v.json.objects.length > 0)) return NextResponse.json({ error: 'design is empty' }, { status: 400 });

  const id = randomUUID();
  const data = { views: views.map((v) => ({ index: v.index, label: v.label, json: v.json })) };
  const db = storeMode() === 'supabase' ? supabaseAdmin() : null;
  let stored = false;
  if (db) {
    try {
      const user = await currentUser();
      for (let i = 0; i < views.length; i++) {
        const up = await db.storage.from('designs').upload(`${id}-${i}.png`, views[i].png, { contentType: 'image/png', upsert: false });
        if (up.error) throw new Error(`storage: ${up.error.message}`);
      }
      const ins = await db.from('designs').insert({ id, user_id: user?.id ?? null, product_key: body.productKey, data, preview_path: `${id}-0.png` });
      if (ins.error) throw new Error(`database: ${ins.error.message}`);
      stored = true;
    } catch (e) {
      // Surfaces the real cause (missing bucket/table, TLS interception, wrong key ...) in the server log.
      console.error('[api/designs] Supabase save failed:', e instanceof Error ? e.message : e);
      if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'could not store the design' }, { status: 500 });
    }
  }
  if (!stored) {
    if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'storage not configured' }, { status: 503 });
    // Development fallback: keep the design on disk so the designer remains usable without Supabase.
    const dir = path.join(process.cwd(), '.data', 'designs');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(data));
    views.forEach((v, i) => fs.writeFileSync(path.join(dir, `${id}-${i}.png`), v.png));
  }
  return NextResponse.json({ id });
}
