import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { supabaseAdmin } from './supabase/admin';
import { storeMode } from './orders';

export interface DesignView { index: number; label: string; png: Buffer | null }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Reads a saved design (every view + its PNG preview). Supabase (private bucket "designs") or ./.data/designs. */
function readLocalDesign(designId: string): DesignView[] {
  const dir = path.join(process.cwd(), '.data', 'designs');
  let meta: { index?: number; label?: string }[] = [];
  try { meta = JSON.parse(fs.readFileSync(path.join(dir, `${designId}.json`), 'utf8')).views ?? []; } catch { return []; }
  return meta.map((v, i) => {
    let png: Buffer | null = null;
    try { png = fs.readFileSync(path.join(dir, `${designId}-${i}.png`)); } catch { /* missing preview */ }
    return { index: typeof v.index === 'number' ? v.index : i, label: v.label ?? '', png };
  });
}

export async function getDesignViews(designId: string): Promise<DesignView[]> {
  if (!UUID.test(designId)) return [];
  if (storeMode() === 'local') return readLocalDesign(designId);
  const fromDb = await readSupabaseDesign(designId);
  // Development fallback mirrors the save fallback in /api/designs.
  if (fromDb.length === 0 && process.env.NODE_ENV !== 'production') return readLocalDesign(designId);
  return fromDb;
}

async function readSupabaseDesign(designId: string): Promise<DesignView[]> {
  let meta: { index?: number; label?: string }[] = [];
  const db = supabaseAdmin();
  if (!db) return [];
  const { data } = await db.from('designs').select('data').eq('id', designId).maybeSingle();
  meta = (data?.data as { views?: typeof meta } | null)?.views ?? [];
  const out: DesignView[] = [];
  for (let i = 0; i < meta.length; i++) {
    const dl = await db.storage.from('designs').download(`${designId}-${i}.png`);
    const png = dl.data ? Buffer.from(await dl.data.arrayBuffer()) : null;
    out.push({ index: typeof meta[i].index === 'number' ? (meta[i].index as number) : i, label: meta[i].label ?? '', png });
  }
  return out;
}
