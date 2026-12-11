import { Html, Head, Main, NextScript } from 'next/document';

/** Pages Router 的 document 外壳，对应 App Router layout 里的 <html>/<body>。 */
export default function Document() {
  return (
    <Html lang="zh-CN">
      <Head />
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
