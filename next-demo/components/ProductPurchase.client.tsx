'use client';

/**
 * Client Component：规格选择、数量增减、加入购物车。
 *
 * 面试要点：
 * - props 必须可序列化：这里只接收 handle / variants / price 这些纯数据，
 *   不能把 Server Component 里的函数、Date 实例、class 实例直接传进来；
 * - 表单提交用 useActionState 绑定 Server Action，pending 由 React 自动管理；
 * - 加购成功后 action 里的 revalidateTag / revalidatePath 会让列表页缓存失效。
 *
 * 真实 VITURE 站点：action 调 Shopify cartLinesAdd，拿到 checkoutUrl 后跳回 Shopify 结账。
 */

import { useActionState, useState } from 'react';
import { addToCart } from '@/app/actions';
import type { Variant } from '@/lib/mock-data';
import { initialCartState } from '@/lib/types';

type Props = {
  handle: string;
  variants: Variant[];
  currency: string;
  price: number;
};

export default function ProductPurchase({ handle, variants, currency, price }: Props) {
  const [variantId, setVariantId] = useState(variants.find(v => v.stock > 0)?.id ?? variants[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  // useActionState：把 Server Action 包装成 (formData) => void 的提交函数，
  // 第三个返回值 isPending 直接驱动按钮 loading。
  const [state, formAction, isPending] = useActionState(addToCart, initialCartState);

  const selected = variants.find(v => v.id === variantId);
  const soldOut = !selected || selected.stock === 0;
  const displayPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(price * quantity);

  return (
    <form action={formAction} className="purchase">
      {/* 隐藏字段：Server Action 从 FormData 里读取，不需要自己 fetch */}
      <input type="hidden" name="handle" value={handle} />
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="quantity" value={quantity} />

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

      <button type="submit" className="add-to-cart" disabled={isPending || soldOut}>
        {isPending ? '加入中…' : soldOut ? '该规格缺货' : '加入购物车'}
      </button>

      {state.status !== 'idle' ? (
        <p className={`action-state ${state.status}`}>
          {state.message} · 购物车共 {state.cartCount} 件
        </p>
      ) : null}

      <p className="hint">Server Action 提交后会 revalidateTag('products', 'max') 与 revalidatePath，列表页缓存随之失效。</p>
    </form>
  );
}
