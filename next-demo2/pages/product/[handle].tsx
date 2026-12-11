import Head from 'next/head';
import dynamic from 'next/dynamic';
import type { GetStaticPaths, GetStaticProps } from 'next';
import ProductInfo from '@/components/ProductInfo';
import ProductPurchase from '@/components/ProductPurchase';
import HydrationDemo from '@/components/HydrationDemo';
import { getProduct, products, type Product } from '@/lib/mock-data';

/**
 * 商品详情页：/product/[handle]
 *
 * ① 服务端取数边界：getStaticProps 在 build / 再生时取商品数据，页面组件只接收可序列化 props；
 *    Pages Router 没有 RSC，交互靠独立的 ProductPurchase 组件 useState + fetch API Route。
 * ③ 渐进呈现：评价区用 next/dynamic + ssr:false 延迟加载，fallback 先进入预渲染 HTML；
 *    浏览器挂载后再 fetch /api/reviews（人为 2 秒）。机制不同于 App Router 的服务端流式，见文档。
 * ⑤ getStaticPaths + fallback:false：build 时预生成 3 个 SKU，未列出的 handle 直接 404。
 */

const Reviews = dynamic(() => import('@/components/Reviews'), {
  ssr: false,
  loading: () => <div className="skeleton-block">评价加载中（模拟 2 秒慢查询）…</div>,
});

type Props = { product: Product };

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: products.map(product => ({ params: { handle: product.handle } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const product = getProduct(String(params?.handle ?? ''));
  if (!product) return { notFound: true };
  return { props: { product } };
};

export default function ProductPage({ product }: Props) {
  return (
    <>
      <Head><title>{product.title} · VITURE</title></Head>
      <ProductInfo product={product} />

      <ProductPurchase
        handle={product.handle}
        variants={product.variants}
        currency={product.currency}
        price={product.price}
      />

      <Reviews handle={product.handle} />

      <HydrationDemo />
    </>
  );
}
