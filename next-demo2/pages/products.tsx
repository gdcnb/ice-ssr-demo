import Head from 'next/head';
import Link from 'next/link';
import type { GetStaticProps } from 'next';
import { products, type Product } from '@/lib/mock-data';

/**
 * 商品列表页：Pages Router 的 ISR。
 *
 * getStaticProps 只在构建期 / 缓存再生期在服务端执行：
 * - revalidate: 60 → 最多缓存 60 秒，过期后首个请求拿旧内容并触发后台再生；
 * - 也可以由 /api/revalidate 调 res.revalidate('/products') 立即主动再生。
 *
 * 这里的 cachedAt 是「数据生成时间」探针：构建时被固定，再生时重新生成。
 */
type Props = {
  list: Product[];
  cachedAt: string;
};

export const getStaticProps: GetStaticProps<Props> = async () => {
  // 真实站点：const res = await fetch(SHOPIFY_GRAPHQL_URL, { next: { revalidate: 60 } })
  return {
    props: {
      list: products,
      cachedAt: new Date().toISOString(),
    },
    revalidate: 60,
  };
};

export default function ProductsPage({ list, cachedAt }: Props) {
  return (
    <>
      <Head><title>商品列表 · VITURE Pages Router</title></Head>
      <section>
        <div className="section-head">
          <h1>商品列表</h1>
          <p className="hint">getStaticProps revalidate = 60s · 本次数据生成时间：{cachedAt}</p>
        </div>

        <div className="product-grid">
          {list.map(product => (
            <Link href={`/product/${product.handle}`} key={product.handle} className="product-card">
              <img src={product.images[0]} alt={product.title} width={280} height={180} />
              <span className="badge">{product.badge}</span>
              <h2>{product.title}</h2>
              <p>${product.price} {product.currency}</p>
              <p className="hint">★ {product.rating} · {product.reviewCount} 条评价</p>
            </Link>
          ))}
        </div>

        <p className="hint">
          按需主动再生：POST /api/revalidate，body {'{"paths":["/products"],"secret":"demo-secret"}'}（Content-Type: application/json）
        </p>
      </section>
    </>
  );
}
