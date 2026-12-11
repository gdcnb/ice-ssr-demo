'use server';

/**
 * Server Actions 演示
 *
 * 关键点：
 * 1. 'use server' 标记本文件所有导出函数为「只在服务端执行」的 action。
 *    Next.js 会把它编译成 RPC：客户端拿到的是一个 id，调用时发 POST 到当前路由，
 *    服务端反序列化参数、执行函数、把结果序列化回传。
 * 2. 传统 API Route 需要自己写路由、method、校验、错误处理；
 *    action 直接是一个函数，和组件类型安全连在一起，还能被 <form action={fn}> 原生提交。
 * 3. 购物车场景适合 action：写操作天然是 POST 语义，且能在同一个事务里 revalidate 缓存。
 *
 * 真实 VITURE 站点：这里会调用 Shopify Storefront API 的 cartLinesAdd，
 * 再把 checkoutUrl 返回给前端跳回 Shopify 结账。
 */

import { revalidatePath, revalidateTag } from 'next/cache';
import { addToCartStore, cartCount, DEMO_CART_ID } from '@/lib/cart';
import type { AddToCartState } from '@/lib/types';

// 注意：'use server' 文件的导出必须是 async 函数，
// 所以 state 类型 / 初始值放在 lib/types.ts，由客户端 import。

/** 模拟写购物车 + 失效相关缓存。FormData 参数由 <form action> 自动收集。 */
export async function addToCart(
  _prevState: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  const handle = String(formData.get('handle') ?? '');
  const variantId = String(formData.get('variantId') ?? '');
  const quantity = Math.max(1, Number(formData.get('quantity') ?? 1) || 1);

  try {
    // 模拟 Storefront API 网络往返
    await new Promise(resolve => setTimeout(resolve, 600));

    addToCartStore(DEMO_CART_ID, { handle, variantId, quantity });

    // 写操作后主动失效缓存：
    // - revalidateTag：Next 16 起必须带第二个参数（cacheLife profile）；'max' 表示立即过期，
    //   让所有 tag 为 products 的 fetch / unstable_cache / use cache 下次重新取数
    // - revalidatePath：让商品页和列表页的路由缓存失效
    revalidateTag('products', 'max');
    revalidatePath('/products');
    revalidatePath(`/product/${handle}`);

    return {
      status: 'success',
      message: `已加入购物车：${variantId} × ${quantity}`,
      cartCount: cartCount(DEMO_CART_ID),
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : '加入购物车失败',
      cartCount: cartCount(DEMO_CART_ID),
    };
  }
}
