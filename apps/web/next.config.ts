import type { NextConfig } from "next";

/**
 * `WEB_EXPORT=1` builds the site as plain files in `out/`, which is what AWS
 * serves. Without it the build is what Vercel has always made. Both exist only
 * until the move is finished: docs/plans/web-hosting.md.
 */
const exportSite = process.env.WEB_EXPORT === "1";

const nextConfig: NextConfig = {
  // Compile the shared TypeScript package (@poker/core) from source.
  transpilePackages: ["@poker/core"],
  ...(exportSite && {
    output: "export",
    // Resizing images needs a server. The files in `src/assets` are therefore
    // already the size they are shown at: keep it that way when adding one.
    images: { unoptimized: true },
  }),
};

export default nextConfig;
