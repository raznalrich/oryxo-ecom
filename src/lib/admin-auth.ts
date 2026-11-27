import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { isAdmin } from './supabase/server';

/**
 * Admin access = a signed-in Supabase user whose profiles.role is "admin".
 *
 * DEVELOPMENT ONLY shortcut: when NODE_ENV !== "production" AND ALLOW_DEV_ADMIN=true, a simple username/password
 * login (DEV_ADMIN_USER / DEV_ADMIN_PASS, default admin / admin) is accepted. It is impossible in a production build.
 */
const COOKIE = 'mlm_dev_admin';

export const devAdminEnabled = () => process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_ADMIN === 'true';
const devUser = () => process.env.DEV_ADMIN_USER || 'admin';
const devPass = () => process.env.DEV_ADMIN_PASS || 'admin';
const token = () => createHmac('sha256', `dev-admin:${devPass()}`).update(devUser()).digest('hex');

export function devLoginCheck(user: string, pass: string): boolean {
  if (!devAdminEnabled()) return false;
  const a = Buffer.from(`${user}\n${pass}`);
  const b = Buffer.from(`${devUser()}\n${devPass()}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function devLoginCookie() {
  return { name: COOKIE, value: token(), options: { httpOnly: true, sameSite: 'strict' as const, path: '/', maxAge: 60 * 60 * 8 } };
}

export function devLogout() {
  cookies().delete(COOKIE);
}

function hasDevCookie(): boolean {
  if (!devAdminEnabled()) return false;
  const v = cookies().get(COOKIE)?.value;
  if (!v) return false;
  const a = Buffer.from(v), b = Buffer.from(token());
  return a.length === b.length && timingSafeEqual(a, b);
}

/** True when the current request may use the admin area. */
export async function isAdminUser(): Promise<boolean> {
  if (hasDevCookie()) return true;
  return isAdmin();
}

/** Throws unless admin - call at the top of every admin server action / route handler. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdminUser())) throw new Error('forbidden');
}
