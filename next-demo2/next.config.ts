import type { NextConfig } from 'next';

/**
 * Pages Router 版面试 demo。
 * Next.js 16 起 dev / build 默认使用 Turbopack，无需 flag；
 * 回退 webpack 时显式传 --webpack。
 */
const nextConfig: NextConfig = {
  // 孤立的子项目，明确 tracing 根目录，避免 Next 误认父级的 pnpm-lock.yaml
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
