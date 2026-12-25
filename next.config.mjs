/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Keep owner sign-in details and draft text out of the development terminal.
  logging: { serverFunctions: false },
  reactStrictMode: true,
  devIndicators: false,
};

export default nextConfig;
