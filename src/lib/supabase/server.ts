import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

/** Per-request Supabase client acting as the logged-in user (anon key + RLS). Null when not configured. */
export function supabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const store = cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a Server Component: session refresh is handled by the middleware-less flow */
        }
      },
    },
  });
}

export async function currentUser() {
  const db = supabaseServer();
  if (!db) return null;
  const { data } = await db.auth.getUser();
  return data.user ?? null;
}

export async function isAdmin(): Promise<boolean> {
  const db = supabaseServer();
  const user = await currentUser();
  if (!db || !user) return false;
  const { data } = await db.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return data?.role === 'admin';
}
