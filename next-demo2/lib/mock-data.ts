/**
 * 商品 mock 数据（仿 VITURE 独立站）
 *
 * 真实项目这里会换成 Shopify Storefront API：
 *   const res = await fetch(SHOPIFY_GRAPHQL_URL, {
 *     method: 'POST',
 *     body: JSON.stringify({ query: PRODUCT_QUERY, variables: { handle } }),
 *     next: { revalidate: 60, tags: [`product:${handle}`] },
 *   });
 * demo 里全部本地化，保证 npm install && npm run dev 就能跑。
 */

export type Variant = {
  id: string;
  label: string;
  stock: number;
};

export type Product = {
  handle: string;
  title: string;
  price: number;
  currency: string;
  images: string[];
  variants: Variant[];
  rating: number;
  reviewCount: number;
  compatibility: string[];
  badge: string;
  description: string;
};

export const products: Product[] = [
  {
    handle: 'viture-beast-xr-glasses',
    title: 'VITURE Beast XR Glasses',
    price: 499,
    currency: 'USD',
    images: ['/glasses-beast.svg'],
    variants: [
      { id: 'beast-standard', label: '标准版 · -6.0D ~ 0D', stock: 12 },
      { id: 'beast-pro', label: 'Pro 版 · 定制近视', stock: 4 },
    ],
    rating: 4.8,
    reviewCount: 326,
    compatibility: ['iPhone 15/16', 'Android 旗舰', 'Steam Deck', 'ROG Ally'],
    badge: 'Best Seller',
    description: '1600nits 亮度、52° FOV 的旗舰 XR 眼镜，随身 131 英寸巨幕。',
  },
  {
    handle: 'viture-luma-pro',
    title: 'VITURE Luma Pro',
    price: 399,
    currency: 'USD',
    images: ['/glasses-luma.svg'],
    variants: [
      { id: 'luma-pro', label: 'Luma Pro · 平光', stock: 8 },
      { id: 'luma-pro-rx', label: 'Luma Pro · 近视定制', stock: 0 },
    ],
    rating: 4.6,
    reviewCount: 188,
    compatibility: ['iPhone 15/16', 'Android 旗舰', 'MacBook'],
    badge: 'New',
    description: '轻量化日常 XR 眼镜，兼顾通勤观影与桌面办公。',
  },
  {
    handle: 'viture-pro-2',
    title: 'VITURE Pro 2',
    price: 599,
    currency: 'USD',
    images: ['/glasses-pro.svg'],
    variants: [
      { id: 'pro-2', label: 'Pro 2 · 标准', stock: 6 },
      { id: 'pro-2-max', label: 'Pro 2 Max · 升级套装', stock: 2 },
    ],
    rating: 4.9,
    reviewCount: 94,
    compatibility: ['iPhone 15/16', 'Android 旗舰', 'PS5', 'Switch 2'],
    badge: 'Flagship',
    description: '第二代旗舰，空间多屏与更低延迟，面向重度游戏与移动办公。',
  },
];

export type Review = {
  id: string;
  author: string;
  rating: number;
  content: string;
};

/** 评价列表：Reviews.server.tsx 会延迟 2 秒返回它，用于演示 Streaming */
export const reviewsByHandle: Record<string, Review[]> = {
  'viture-beast-xr-glasses': [
    { id: 'r1', author: 'Alex W.', rating: 5, content: '飞机上用的体验非常好，亮度足够，遮光罩一戴就是私人影院。' },
    { id: 'r2', author: '林 **', rating: 5, content: 'Steam Deck 即插即用，延迟比预期低很多，长时间佩戴也不压鼻梁。' },
    { id: 'r3', author: 'Mia', rating: 4, content: '近视定制版本要等一周，但戴上之后清晰度满分，值得等。' },
  ],
  'viture-luma-pro': [
    { id: 'r4', author: '陈 **', rating: 5, content: '通勤地铁上看剧神器，重量比 Beast 轻一截。' },
    { id: 'r5', author: 'Ryan', rating: 4, content: '办公双屏够用，阳光直射下还是建议拉窗帘。' },
  ],
  'viture-pro-2': [
    { id: 'r6', author: 'Kai', rating: 5, content: '空间多屏是真的生产力，写代码 + 看文档同时开。' },
    { id: 'r7', author: '王 **', rating: 5, content: 'PS5 串流画面稳定，配件套装里电池很实用。' },
  ],
};

export function getProduct(handle: string): Product | undefined {
  return products.find(p => p.handle === handle);
}

export function getReviews(handle: string): Review[] {
  return reviewsByHandle[handle] ?? [];
}
