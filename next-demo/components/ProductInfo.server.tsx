/**
 * Server Component（默认，不加 'use client'）
 *
 * 面试要点：
 * - 这里可以直接 await 数据源（Shopify API / DB），数据不打到客户端 bundle；
 * - 不能使用 useState / onClick / window —— 它在服务端渲染成 HTML，没有自己的浏览器实例；
 * - 它渲染出的「可序列化结果」会作为 props 传给下面的 Client Component。
 */

import type { Product } from '@/lib/mock-data';

export default function ProductInfo({ product }: { product: Product }) {
  // ❌ 错误示范（取消注释会编译报错）：
  // const [qty, setQty] = useState(1);
  // return <button onClick={() => setQty(qty + 1)}>+</button>;
  // 正确做法：把交互拆到 ProductPurchase.client.tsx，由它 useState / onClick。

  const price = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: product.currency,
  }).format(product.price);

  return (
    <section className="product-info">
      <div className="product-gallery">
        <img src={product.images[0]} alt={product.title} width={520} height={340} />
      </div>
      <div className="product-detail">
        <span className="badge">{product.badge}</span>
        <h1>{product.title}</h1>
        <div className="rating">
          ★ {product.rating} <span>({product.reviewCount} 条评价)</span>
        </div>
        <p className="price">{price}</p>
        <p className="description">{product.description}</p>
        <div className="compatibility">
          <strong>适配设备</strong>
          <div className="chips">
            {product.compatibility.map(device => <span key={device}>{device}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
