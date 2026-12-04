import Link from 'next/link';

/** 首页：纯 Server Component，静态生成。入口指向商品列表。 */
export default function HomePage() {
  return (
    <section className="hero">
      <h1>DTC 商品详情页 · Next.js 面试演示</h1>
      <p>仿 VITURE 独立站，五个知识点都有可运行代码：App Router + RSC 边界、Server Actions、Streaming、Hydration mismatch、ISR / 缓存策略。</p>
      <Link href="/products" className="primary-link">进入商品列表 →</Link>

      <div className="knowledge-grid">
        <div><strong>① RSC 边界</strong><span>Server 取数 → Client 交互，props 可序列化</span></div>
        <div><strong>② Server Actions</strong><span>form action + pending + revalidate</span></div>
        <div><strong>③ Streaming</strong><span>Suspense 包裹 2 秒慢组件</span></div>
        <div><strong>④ Hydration</strong><span>故意 mismatch 与修复版一键切换</span></div>
        <div><strong>⑤ ISR</strong><span>revalidate=60 + generateStaticParams + 按需刷新</span></div>
      </div>
    </section>
  );
}
