import type { NextConfig } from 'next';

const isExport = process.env.NEXT_EXPORT === 'true' || process.env.TAURI_ENV_PLATFORM !== undefined;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isExport ? { output: 'export', images: { unoptimized: true } } : {}),
};

export default nextConfig;
