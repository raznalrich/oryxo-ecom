import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export function POST() {
  cookies().delete('mlm_cart');
  return NextResponse.json({ ok: true });
}
