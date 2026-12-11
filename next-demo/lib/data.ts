import { unstable_cache } from 'next/cache';
import { products, type Product } from './mock-data';

/**
 * 商品数据访问层。
 *
 * 真实项目里这里直接是 Shopify Storefront API 的 fetch：
 *
 *   const res = await fetch(SHOPIFY_GRAPHQL_URL, {
 *     method: 'POST',
 *     body: JSON.stringify({ query, variables: { handle } }),
 *     next: { revalidate: 60, tags: ['products', `product:${handle}`] },
 *   });
 *
 * demo 用本地 mock 数据，因此用 unstable_cache 表达同样的语义：
 * - revalidate: 60  → 最多缓存 60 秒（ISR）
 * - tags: ['products'] → 可被 revalidateTag('products', 'max') 精准失效（Next 16 必带第二参数）
 * cachedAt 用来在页面上直观看到缓存是否被刷新。
 */
export const getProducts = unstable_cache(
  async (): Promise<{ list: Product[]; cachedAt: string }> => ({
    list: products,
    cachedAt: new Date().toISOString(),
  }),
  ['products'],
  { revalidate: 60, tags: ['products'] },
);

/** 按 handle 取单个商品，详情页由 generateStaticParams 预生成，直接读本地数据即可 */
export function getProductByHandle(handle: string): Product | undefined {
  return products.find(p => p.handle === handle);
}
