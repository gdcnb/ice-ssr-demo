import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="hero">
      <h1>404 · 商品不存在</h1>
      <p>handle 未匹配到商品，notFound() 会渲染这个页面并返回 404 状态码。</p>
      <Link href="/products" className="primary-link">返回商品列表 →</Link>
    </section>
  );
}
