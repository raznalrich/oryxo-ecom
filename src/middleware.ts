import { NextResponse, type NextRequest } from 'next/server';

/**
 * Keeps the original URL structure: English lives at the root (/customize/x), Arabic under /ar.
 * English paths are rewritten (not redirected) to /en/... internally.
 * Admin, API and static paths are excluded by the matcher below.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/ar' || pathname.startsWith('/ar/')) return NextResponse.next();
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    // /en/... is an internal prefix only: send visitors to the canonical un-prefixed URL.
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/^\/en/, '') || '/';
    return NextResponse.redirect(url, 308);
  }
  const url = req.nextUrl.clone();
  url.pathname = '/en' + (pathname === '/' ? '' : pathname);
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!api|admin|_next|media|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)'],
};
