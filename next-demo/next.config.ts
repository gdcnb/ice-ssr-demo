import type { NextConfig } from 'next';

/**
 * Next.js 16 起 dev / build 默认使用 Turbopack，无需 flag。
 * 需要回退 webpack 时才显式传 --webpack。
 */
const nextConfig: NextConfig = {
  // 孤立的子项目，明确 tracing 根目录，避免 Next 误认父级的 pnpm-lock.yaml
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
