import Link from 'next/link';
import { getProducts } from '@/lib/data';

/**
 * 商品列表页：ISR（Incremental Static Regeneration）
 *
 * export const revalidate = 60 表示：
 * - 首次请求生成静态 HTML 并缓存；
 * - 60 秒内的请求直接命中缓存（stale-while-revalidate 语义：过期后先返回旧内容，
 *   后台重新生成，下一次请求拿到新的）；
 * - 也可以通过 /api/revalidate 提前失效。
 *
 * 面试对比：商品列表更新频率低、流量大，适合 ISR；
 * 详情页用 generateStaticParams 预生成热门 SKU，长尾 SKU 回退到按需渲染。
 */
export const revalidate = 60;

export default async function ProductsPage() {
  const { list, cachedAt } = await getProducts();

  return (
    <section>
      <div className="section-head">
        <h1>商品列表</h1>
        <p className="hint">revalidate = 60s · 本次数据生成时间：{cachedAt}</p>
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
        触发按需刷新：curl -X POST /api/revalidate -d {'{"tag":"products","path":"/products","secret":"demo-secret"}'}
      </p>
    </section>
  );
}
