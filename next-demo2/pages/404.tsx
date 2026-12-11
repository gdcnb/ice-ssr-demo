import Link from 'next/link';

/** Pages Router 的 404 页面，对应 App Router 的 app/not-found.tsx。 */
export default function NotFound() {
  return (
    <section className="hero">
      <h1>404 · 商品不存在</h1>
      <p>handle 未匹配到 getStaticPaths 预生成的商品，Pages Router 直接返回 404 状态码。</p>
      <Link href="/products" className="primary-link">返回商品列表 →</Link>
    </section>
  );
}
