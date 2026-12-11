'use strict';

const http = require('http');

/**
 * 独立的「页面数据服务」，模拟真实场景里的后端 / BFF 接口。
 *
 * SSR 渲染器在渲染前通过 HTTP 请求它取数，而不是在组件里写死数据——
 * 这样服务端取数的过程（请求、延迟、失败）是真实可见的，方便和
 * Next.js 的 getServerSideProps / Server Component 里 fetch 对比。
 *
 * 与 mock-agent 一样由 egg 在 beforeStart 拉起，占用独立端口，
 * 保证 SSR 取数走的是真实网络边界。
 */

const PORT = Number(process.env.PAGE_DATA_PORT) || 7003;

/** 按页面 path 返回不同数据。真实项目这里会查 DB 或调下游服务。 */
const PAGE_DATA = {
  '/ug': {
    page: 'ug',
    title: 'UG · 服务端预取数据',
    summary: '这段内容由 SSR 在渲染前通过 HTTP 请求获取，随首屏 HTML 一起输出。',
    sections: [
      { id: 1, label: '服务端取数', desc: 'entry-server 在 renderToString / renderToPipeableStream 之前 await fetch' },
      { id: 2, label: '状态注入', desc: '结果序列化进 window.__SSR_DATA__，和 HTML 一起下发' },
      { id: 3, label: '客户端复用', desc: 'hydrate 直接读注入数据，不再请求，保证结构一致' },
    ],
  },
};

function start(port = PORT) {
  const server = http.createServer((req, res) => {
    let url;
    try {
      url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    } catch (_) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'bad url' }));
      return;
    }

    if (url.pathname !== '/api/page-data') {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'not found' }));
      return;
    }

    const pathname = url.searchParams.get('path') || '/';
    // 默认 200ms 模拟网络 + 查询耗时；用 delay=3000 可观察它如何阻塞 TTFB
    const delay = Math.max(0, Number(url.searchParams.get('delay')) || 200);
    // fail=1 用于演示取数失败时 SSR 的降级路径
    const fail = url.searchParams.get('fail') === '1';

    setTimeout(() => {
      if (fail) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'simulated upstream failure' }));
        return;
      }

      const data = PAGE_DATA[pathname] || {
        page: pathname,
        title: `${pathname} 默认数据`,
        summary: '该路径没有配置专属数据，返回兜底内容。',
        sections: [],
      };

      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify({ ...data, fetchedAt: new Date().toISOString() }));
    }, delay);
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`[mock-page-data] ready: http://127.0.0.1:${port}/api/page-data`);
  });

  server.on('error', err => {
    console.error('[mock-page-data] server error:', err.message);
  });

  return server;
}

module.exports = { start, PAGE_DATA };
