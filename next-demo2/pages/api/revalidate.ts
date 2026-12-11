import type { NextApiRequest, NextApiResponse } from 'next';

/**
 * 按需 ISR（On-demand Revalidation）—— Pages Router 版。
 *
 * 与 App Router 的 revalidateTag/revalidatePath 不同：
 * - 这里用 res.revalidate(path) 直接**主动重新生成**页面，不需要等下一次请求；
 * - 因为 Pages Router 的缓存是路径级的，没有 tag 索引，所以按路径列表批量再生；
 * - 传 paths 数组，默认再生 /products 和三个商品详情页。
 */
type Body = { secret?: string; paths?: string[] };
type Result = { revalidated: boolean; paths?: string[]; at?: string; message?: string };

export default async function handler(req: NextApiRequest, res: NextApiResponse<Result>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ revalidated: false, message: 'Method not allowed' });
  }

  const { secret, paths } = (req.body ?? {}) as Body;
  // demo 用固定 secret；生产应校验签名并限制来源 IP
  if (secret !== 'demo-secret') {
    return res.status(401).json({ revalidated: false, message: 'invalid secret' });
  }

  const targets = Array.isArray(paths) && paths.length > 0
    ? paths
    : ['/products', '/product/viture-beast-xr-glasses', '/product/viture-luma-pro', '/product/viture-pro-2'];

  try {
    for (const path of targets) {
      await res.revalidate(path);
    }
    return res.status(200).json({
      revalidated: true,
      paths: targets,
      at: new Date().toISOString(),
    });
  } catch (error) {
    // 再生失败时 Next 继续展示上一次成功生成的页面（和 App Router 一致）
    return res.status(500).json({
      revalidated: false,
      message: error instanceof Error ? error.message : 'revalidate failed',
    });
  }
}
