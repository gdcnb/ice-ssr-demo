import type { NextApiRequest, NextApiResponse } from 'next';
import { getReviews, type Review } from '@/lib/mock-data';

/** 模拟慢速评价服务：人为延迟 2 秒，供 next/dynamic 加载的 Reviews 组件 fetch。 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ reviews: Review[] } | { message: string }>,
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  await new Promise(resolve => setTimeout(resolve, 2000));
  const handle = String(req.query.handle ?? '');
  return res.status(200).json({ reviews: getReviews(handle) });
}
