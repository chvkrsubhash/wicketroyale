/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  transpilePackages: [
    '@wicket-royale/shared-types',
    '@wicket-royale/game-config',
    '@wicket-royale/validation',
  ],
};

export default nextConfig;

