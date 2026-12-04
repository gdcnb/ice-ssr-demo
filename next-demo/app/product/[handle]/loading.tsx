/** 路由级 loading.tsx：切到任意商品详情时先展示骨架，等 RSC payload 就绪再替换。 */
export default function Loading() {
  return (
    <section>
      <div className="skeleton-product">
        <div className="skeleton-block large" />
        <div>
          <div className="skeleton-line wide" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
      </div>
      <p className="hint">商品详情加载中…</p>
    </section>
  );
}
