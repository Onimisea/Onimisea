import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/blog", "@workspace/ui"],
  // Frontend instructions are maintained in the workspace root.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
}

export default nextConfig
