/**
 * 交互组件：规格选择、数量增减、加入购物车。
 *
 * Pages Router 版对应 App Router 的 'use client' + Server Action：
 * - 这里用 useState 管理本地交互，用 fetch POST /api/cart 替代 Server Action；
 * - pending 由自己管理（isSubmitting），而不是 useActionState 自动给；
 * - API Route 里写购物车后调用 res.revalidate('/products') 主动再生列表页缓存 ——
 *   这是 Pages Router 独有的 eager revalidation，App Router 的 revalidatePath 只失效、下次请求再生成。
 */
import { useState } from 'react';
import type { Variant } from '@/lib/mock-data';
import type { AddToCartResult } from '@/lib/types';

type Props = {
  handle: string;
  variants: Variant[];
  currency: string;
  price: number;
};

export default function ProductPurchase({ handle, variants, currency, price }: Props) {
  const [variantId, setVariantId] = useState(variants.find(v => v.stock > 0)?.id ?? variants[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<AddToCartResult | null>(null);

  const selected = variants.find(v => v.id === variantId);
  const soldOut = !selected || selected.stock === 0;
  const displayPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(price * quantity);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setResult(null);
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle, variantId, quantity }),
      });
      const data: AddToCartResult = await res.json();
      setResult(data);
    } catch (error) {
      setResult({
        status: 'error',
        message: error instanceof Error ? error.message : '加入购物车失败',
        cartCount: 0,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="purchase">
      <h3>选择规格</h3>
      <div className="variant-list">
        {variants.map(variant => (
          <button
            type="button"
            key={variant.id}
            className={`variant ${variant.id === variantId ? 'selected' : ''}`}
            onClick={() => setVariantId(variant.id)}
            disabled={variant.stock === 0}
          >
            {variant.label}
            <small>{variant.stock === 0 ? '缺货' : `库存 ${variant.stock}`}</small>
          </button>
        ))}
      </div>

      <div className="quantity-row">
        <span>数量</span>
        <div className="quantity-control">
          <button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))} aria-label="减少">−</button>
          <span>{quantity}</span>
          <button type="button" onClick={() => setQuantity(q => Math.min(10, q + 1))} aria-label="增加">+</button>
        </div>
        <strong className="total">{displayPrice}</strong>
      </div>

      <button type="submit" className="add-to-cart" disabled={isSubmitting || soldOut}>
        {isSubmitting ? '加入中…' : soldOut ? '该规格缺货' : '加入购物车'}
      </button>

      {result ? (
        <p className={`action-state ${result.status}`}>
          {result.message} · 购物车共 {result.cartCount} 件
        </p>
      ) : null}

      <p className="hint">API Route 写入购物车后会 res.revalidate('/products')，列表页缓存立即主动再生。</p>
    </form>
  );
}
