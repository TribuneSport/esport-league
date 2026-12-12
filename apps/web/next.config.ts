import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@esport/database", "@esport/competition-engine"],
};

export default nextConfig;