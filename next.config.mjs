/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // Local-data mode reads ./data at runtime; make sure Vercel ships it with the functions.
  experimental: {
    // Pictures in ./assets are NOT shipped with the functions: scripts/build-assets.mjs turns them into static files in
    // public/img (served by the CDN). Shipping them made every function huge and broke Vercel's function limits.
    outputFileTracingIncludes: { '/**': ['./data/**/*'] },
    outputFileTracingExcludes: { '/**': ['./assets/**/*', './public/img/**/*', './scripts/**/*', './node_modules/.cache/**/*'] },
    serverActions: { bodySizeLimit: '24mb' }, // four product images per upload (Vercel itself caps request bodies at ~4.5 MB)
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};
export default nextConfig;
