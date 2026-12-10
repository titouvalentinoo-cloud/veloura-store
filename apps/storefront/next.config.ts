import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@noir/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
