import type { NextApiRequest, NextApiResponse } from 'next';
import { addToCartStore, cartCount, DEMO_CART_ID } from '@/lib/cart';
import type { AddToCartPayload, AddToCartResult } from '@/lib/types';

/**
 * Pages Router 版「写操作」：API Route，对应 App Router 的 Server Action。
 *
 * 差异：
 * - 要自己处理 method、请求体、错误响应；
 * - 客户端要手写 fetch + pending 状态；
 * - 但 res.revalidate() 可以**立即主动再生**指定页面，比 revalidatePath 的「等下一次请求」更强。
 *
 * 真实站点：这里调 Shopify cartLinesAdd，拿到 checkoutUrl 交回前端跳结账。
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AddToCartResult | { message: string }>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { handle, variantId, quantity } = (req.body ?? {}) as Partial<AddToCartPayload>;
  if (!handle || !variantId) {
    return res.status(400).json({ message: 'handle 与 variantId 必填' });
  }

  try {
    // 模拟 Storefront API 网络往返
    await new Promise(resolve => setTimeout(resolve, 600));
    addToCartStore(DEMO_CART_ID, {
      handle,
      variantId,
      quantity: Math.max(1, Number(quantity) || 1),
    });

    // 写操作后主动让列表页再生：下一次 /products 请求直接拿到新缓存
    await res.revalidate('/products');

    return res.status(200).json({
      status: 'success',
      message: `已加入购物车：${variantId} × ${quantity}`,
      cartCount: cartCount(DEMO_CART_ID),
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : '加入购物车失败',
      cartCount: cartCount(DEMO_CART_ID),
    });
  }
}
