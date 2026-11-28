/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // Local-data mode reads ./data at runtime; make sure Vercel ships it with the functions.
  experimental: {
    outputFileTracingIncludes: { '/**': ['./data/**/*', './assets/**/*'] },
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
