/** 路由级 loading：Next.js 用 Suspense 自动包裹 page，导航期间先显示这个骨架。 */
export default function Loading() {
  return (
    <section>
      <h1>商品列表</h1>
      <div className="product-grid">
        {[1, 2, 3].map(i => <div key={i} className="skeleton-card">加载中…</div>)}
      </div>
    </section>
  );
}
