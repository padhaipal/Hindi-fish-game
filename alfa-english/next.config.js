/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

// `STATIC_EXPORT=1 npm run build` writes a fully static copy of the site to
// out/ — used to bundle the games inside the offline Android app (android/), next to the Hindi games.
if (process.env.STATIC_EXPORT === "1") {
  nextConfig.output = "export";
  nextConfig.trailingSlash = true;
  nextConfig.images = { unoptimized: true };
}

module.exports = nextConfig;
