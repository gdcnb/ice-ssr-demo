import type { Metadata } from 'next';
import Link from 'next/link';
import './global.css';

export const metadata: Metadata = {
  title: 'VITURE Next.js 面试 Demo',
  description: 'App Router / RSC / Server Actions / Streaming / Hydration / ISR 五个知识点可运行演示',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <header className="site-header">
          <Link href="/" className="brand">VITURE <span>· Next.js 面试 Demo</span></Link>
          <nav>
            <Link href="/products">商品列表（ISR）</Link>
            <Link href="/product/viture-beast-xr-glasses">商品详情</Link>
          </nav>
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">本地 mock 数据 · 不接 Shopify · Next.js 15 App Router</footer>
      </body>
    </html>
  );
}
