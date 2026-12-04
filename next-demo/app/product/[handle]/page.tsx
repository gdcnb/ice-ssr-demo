import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ProductInfo from '@/components/ProductInfo.server';
import ProductPurchase from '@/components/ProductPurchase.client';
import Reviews from '@/components/Reviews.server';
import HydrationDemo from '@/components/HydrationDemo';
import { getProductByHandle } from '@/lib/data';
import { products } from '@/lib/mock-data';

/**
 * 商品详情页：自定义路由 /product/[handle]（对应 VITURE 的 /product/[handle]）
 *
 * ① RSC 边界：本文件是 Server Component —— 取数、渲染商品主体，
 *    把可序列化的 variants/handle/price 传给 'use client' 的 ProductPurchase。
 * ③ Streaming：<Suspense> 包裹慢组件 Reviews，商品主体先到，评价后到。
 * ⑤ generateStaticParams：build 时预生成 3 个商品；其余 handle 走按需渲染（dynamicParams 默认 true）。
 */

type Params = { params: Promise<{ handle: string }> };

// demo 只暴露 generateStaticParams 里的 3 个商品；未命中的 handle 直接 404
export const dynamicParams = false;

export function generateStaticParams() {
  return products.map(product => ({ handle: product.handle }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { handle } = await params;
  const product = getProductByHandle(handle);
  return { title: product ? `${product.title} · VITURE` : '商品不存在' };
}

export default async function ProductPage({ params }: Params) {
  const { handle } = await params;
  const product = getProductByHandle(handle);
  if (!product) notFound();

  return (
    <>
      {/* Server Component 取数并渲染，不使用 useState / onClick */}
      <ProductInfo product={product} />

      {/* Server → Client：props 只有纯数据（字符串 / 数字 / 数组 / 对象） */}
      <ProductPurchase
        handle={product.handle}
        variants={product.variants}
        currency={product.currency}
        price={product.price}
      />

      {/* 慢组件用 Suspense 包裹：fallback 先流式输出，2 秒后替换为真实评价 */}
      <Suspense fallback={<div className="skeleton-block">评价加载中（模拟 2 秒慢查询）…</div>}>
        <Reviews handle={handle} />
      </Suspense>

      <HydrationDemo />
    </>
  );
}
