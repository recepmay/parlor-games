import type { NextConfig } from 'next';

// Empty locally. The GitHub Pages workflow sets it to '/<repository-name>'.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const nextConfig: NextConfig = {
  basePath,
  images: { unoptimized: true },
  // GitHub Pages serves static files only, so the app is exported to ./out.
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
};

export default nextConfig;
