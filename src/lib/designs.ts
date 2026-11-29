import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { supabaseAdmin } from './supabase/admin';
import { storeMode } from './orders';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface DesignData { index: number; label: string; json: { objects: unknown[] } }

/** The editable Fabric.js JSON of every view of a saved design (for the admin design viewer / exporter). */
export async function getDesignData(designId: string): Promise<DesignData[]> {
  if (!UUID.test(designId)) return [];
  type Raw = { index?: number; label?: string; json?: { objects?: unknown[] } };
  const clean = (views: Raw[]): DesignData[] =>
    views
      .filter((v) => v && v.json && Array.isArray(v.json.objects))
      .map((v, i) => ({ index: typeof v.index === 'number' ? v.index : i, label: v.label ?? '', json: v.json as { objects: unknown[] } }));
  const readLocal = (): DesignData[] => {
    try { return clean(JSON.parse(fs.readFileSync(path.join(process.cwd(), '.data', 'designs', `${designId}.json`), 'utf8')).views ?? []); } catch { return []; }
  };
  if (storeMode() === 'local') return readLocal();
  const db = supabaseAdmin();
  let views: DesignData[] = [];
  if (db) {
    const { data } = await db.from('designs').select('data').eq('id', designId).maybeSingle();
    views = clean(((data?.data as { views?: Raw[] } | null)?.views ?? []));
  }
  // Development fallback mirrors the save fallback in /api/designs.
  if (views.length === 0 && process.env.NODE_ENV !== 'production') return readLocal();
  return views;
}
