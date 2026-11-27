import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/cart', '/ar/cart', '/design', '/ar/design', '/account', '/ar/account', '/login', '/ar/login', '/checkout', '/ar/checkout'] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
