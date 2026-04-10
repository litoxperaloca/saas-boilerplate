import type { NextConfig } from 'next';

const remotePatterns: NonNullable<NextConfig['images']>['remotePatterns'] = [
  {
    protocol: 'https',
    hostname: 'picsum.photos',
    port: '',
    pathname: '/**',
  },
];

const logoUrl = process.env.NEXT_PUBLIC_SITE_LOGO_URL;
if (logoUrl) {
  try {
    const parsed = new URL(logoUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      remotePatterns.push({
        protocol: parsed.protocol.replace(':', '') as 'http' | 'https',
        hostname: parsed.hostname,
        port: parsed.port,
        pathname: '/**',
      });
    }
  } catch {
    // Keep defaults if logo URL is not a valid absolute URL.
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns,
  },
  output: 'standalone',
  webpack: (config, { dev }) => {
    // Optional: disable file watching in constrained environments.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
