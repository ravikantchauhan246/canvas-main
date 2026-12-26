/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Keep owner sign-in details and draft text out of the development terminal.
  logging: { serverFunctions: false },
  reactStrictMode: true,
  devIndicators: false,
};

// One-time post-migration verification before releasing the printer.
export default async function config(phase) {
  if (phase === "phase-production-build") await import("./scripts/check-portfolio.mjs");
  return nextConfig;
}
