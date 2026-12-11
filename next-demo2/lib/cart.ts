/**
 * 模拟购物车存储。
 *
 * 真实项目对应 Shopify Storefront API：
 *   cartCreate / cartLinesAdd 返回 checkoutUrl，最后把用户交回 Shopify 结账。
 * 这里用进程内 Map 模拟，便于在 Server Action 里展示「写操作 + 缓存失效」。
 */

export type CartLine = {
  handle: string;
  variantId: string;
  quantity: number;
};

// 注意：多实例部署时进程内 Map 不共享，真实场景应放 Shopify / Redis。
const carts = new Map<string, CartLine[]>();

function key(cartId: string) {
  return `cart:${cartId}`;
}

export function addToCartStore(cartId: string, line: CartLine): CartLine[] {
  const k = key(cartId);
  const lines = carts.get(k) ?? [];
  const existing = lines.find(l => l.handle === line.handle && l.variantId === line.variantId);
  if (existing) {
    existing.quantity += line.quantity;
  } else {
    lines.push({ ...line });
  }
  carts.set(k, lines);
  return lines;
}

export function getCart(cartId: string): CartLine[] {
  return carts.get(key(cartId)) ?? [];
}

export function cartCount(cartId: string): number {
  return getCart(cartId).reduce((sum, line) => sum + line.quantity, 0);
}

/** demo 用的固定 cartId；真实项目从 cookie / session 读取 */
export const DEMO_CART_ID = 'demo-cart';
