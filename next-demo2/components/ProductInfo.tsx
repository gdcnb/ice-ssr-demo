/**
 * 商品主体：纯展示组件，不使用 useState / onClick / window。
 *
 * Pages Router 对应 App Router 的 Server Component 的部分：
 * - 数据由页面的 getStaticProps 在**构建期/再生期**取好，通过可序列化 props 传进来，
 *   取数逻辑（可能包含密钥、GraphQL query）不进客户端 bundle；
 * - 但要注意：Pages Router 没有 RSC，这个组件本身仍会被打进客户端 JS 并在浏览器 hydrate，
 *   所以「组件代码不进 bundle」只在 App Router 的 Server Component 成立。
 * - 交互必须拆到独立组件（ProductPurchase）里，由它自己 useState / onClick。
 */
import type { Product } from '@/lib/mock-data';

export default function ProductInfo({ product }: { product: Product }) {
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
