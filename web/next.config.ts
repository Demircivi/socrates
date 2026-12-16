import type { NextConfig } from "next";

export default {
  // Both settings: no generated AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Both are TypeScript without a build step, so Next compiles them.
  transpilePackages: ["@socrates/answer", "@socrates/rag"],
} satisfies NextConfig;
