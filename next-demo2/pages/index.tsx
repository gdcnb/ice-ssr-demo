import Head from 'next/head';
import Link from 'next/link';

/** 首页：静态生成，入口指向商品列表。 */
export default function HomePage() {
  return (
    <>
      <Head><title>VITURE · Pages Router 面试演示</title></Head>
      <section className="hero">
        <h1>DTC 商品详情页 · Pages Router 面试演示</h1>
        <p>仿 VITURE 独立站，五个知识点都有可运行代码：getStaticProps 服务端取数 / API Route 写操作 / 动态导入渐进呈现 / Hydration mismatch / ISR + res.revalidate。</p>
        <Link href="/products" className="primary-link">进入商品列表 →</Link>

        <div className="knowledge-grid">
          <div><strong>① 服务端取数边界</strong><span>getStaticProps 取数 → 可序列化 props</span></div>
          <div><strong>② API Route</strong><span>fetch POST + pending + 主动再生</span></div>
          <div><strong>③ 渐进呈现</strong><span>next/dynamic + loading 占位</span></div>
          <div><strong>④ Hydration</strong><span>故意 mismatch 与修复版一键切换</span></div>
          <div><strong>⑤ ISR</strong><span>revalidate=60 + getStaticPaths + res.revalidate</span></div>
        </div>
      </section>
    </>
  );
}
