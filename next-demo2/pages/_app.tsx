import type { AppProps } from 'next/app';
import Head from 'next/head';
import Link from 'next/link';
import '@/styles/global.css';

/**
 * Pages Router 对应 App Router 的 app/layout.tsx：
 * _app.tsx 是所有页面共享的外壳，不会因路由切换而重新挂载。
 * 全局 CSS 必须在这里引入（App Router 是在 layout 里引入）。
 */
export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>VITURE Next.js 面试 Demo · Pages Router</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <header className="site-header">
        <Link href="/" className="brand">VITURE <span>· Pages Router 面试 Demo</span></Link>
        <nav>
          <Link href="/products">商品列表（ISR）</Link>
          <Link href="/product/viture-beast-xr-glasses">商品详情</Link>
        </nav>
      </header>
      <main className="container"><Component {...pageProps} /></main>
      <footer className="site-footer">本地 mock 数据 · 不接 Shopify · Next.js 16 Pages Router</footer>
    </>
  );
}
