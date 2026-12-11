import { Suspense } from 'react';
import { renderToString, renderToPipeableStream } from 'react-dom/server';
import { PassThrough } from 'stream';
import { matchRoutes } from 'react-router-dom';
import { StaticRouter } from 'react-router-dom/server';
import { AppRoutes, routes } from './routes';
import { chunkForPath } from './page-assets';
import { beginDelayRequest } from './ug-delay';
import { loadPageData, hasPageData } from './server/page-data-loader';
import {
  PageDataContext,
  EMPTY_PAGE_DATA,
  pageDataScript,
  type PageData,
} from './lib/page-data';

/**
 * 服务端入口：同时提供流式与非流式两套渲染契约。
 *
 *   renderToHTML(req, options)  -> Promise<{ statusCode, headers, value }>   完整字符串
 *   renderToStream(req, options) -> Promise<{ statusCode, headers, stream, done, abort }>
 *
 * 路由匹配、404 判定、页面数据预取都在这里完成，egg 只有一条通配路由。
 *
 * 数据预取的位置是这里的核心：在 React 开始渲染之前 await 真实 HTTP 接口，
 * 把结果作为 Context 传给整棵树，并序列化到 window.__SSR_DATA__ 随 HTML 下发。
 * 客户端 hydrate 时直接读这份数据，不再发请求——这就是手写 SSR 版本的
 * 「getServerSideProps + __NEXT_DATA__」。
 */

type RenderRequest = {
  url?: string;
  method?: string;
  headers?: Record<string, unknown>;
  query?: Record<string, unknown>;
};

type RenderResult = {
  statusCode: number;
  statusText?: string;
  headers: Record<string, string>;
  value: string;
};

type StreamResult = {
  statusCode: number;
  statusText?: string;
  headers: Record<string, string>;
  /** 逐块产出的完整 HTML 文档流，调用方 pipe 到 HTTP 响应 */
  stream: NodeJS.ReadableStream;
  /** resolve 为完整 HTML 字符串，供缓存层在响应完成后写入 */
  done: Promise<string>;
  /** 客户端断开时中止渲染 */
  abort: () => void;
};

type RenderOptions = {
  renderMode?: string;
  /** 页面数据服务地址，由 egg config 注入，便于切换环境 */
  dataApiUrl?: string;
};

type StreamOptions = RenderOptions & {
  /** 内联脚本内容（如开发热更新的 SSE 客户端），经 React bootstrapScriptContent 注入 */
  devScript?: string;
};

const BOOTSTRAP = '/js/main.js';

/** 文档头：head + 容器起始标签，流式与非流式共用，保证 HTML 结构一致 */
function documentHead(title: string, chunk: string | null): string {
  const chunkCss = chunk
    ? `<link rel="stylesheet" href="/css/${chunk}.css" data-page-css="${chunk}" />`
    : '';
  const chunkPreload = chunk
    ? `<link rel="preload" as="script" href="/js/${chunk}.js" />`
    : '';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
<meta name="description" content="webpack + egg SSR demo" />
<link rel="icon" href="/favicon.ico" />
<title>${title}</title>
<link rel="stylesheet" href="/css/main.css" />
${chunkCss}
${chunkPreload}
</head>
<body>
<div id="ice-container">`;
}

const DOCUMENT_TAIL = '</div>\n</body>\n</html>';

/**
 * 非流式场景拼完整文档：appHtml + 内联数据脚本 + 入口脚本 + 文档尾。
 * 流式正常路径不用这个函数——React 会自己注入 bootstrap 脚本，重复输出会出错。
 */
function renderDocument(
  appHtml: string,
  title: string,
  chunk: string | null,
  inlineScript: string
): string {
  return `${documentHead(title, chunk)}${appHtml}<script>${inlineScript}</script><script src="${BOOTSTRAP}"></script>${DOCUMENT_TAIL}`;
}

/** 把数据注入脚本与 dev 脚本合成一段内联 JS，统一由 React / 模板输出 */
function buildInlineScript(pageData: PageData, devScript?: string): string {
  return [ pageDataScript(pageData), devScript || '' ].filter(Boolean).join('\n');
}

function normalizePath(url: string): string {
  const raw = (url || '/').split('?')[0];
  return raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
}

/** 数据服务不可用时降级为空数据：页面仍能渲染，只是没有预取内容 */
async function safeLoadPageData(
  pathname: string,
  options: RenderOptions
): Promise<PageData> {
  // 没配数据加载器的页面直接跳过，避免无谓的网络往返
  if (!hasPageData(pathname)) return EMPTY_PAGE_DATA;

  try {
    return await loadPageData(pathname, options);
  } catch (err) {
    console.error('[ssr-data] load failed, render with empty data:', err);
    return EMPTY_PAGE_DATA;
  }
}

function makeApp(url: string, pageData: PageData) {
  return (
    <PageDataContext.Provider value={pageData}>
      <StaticRouter location={url}>
        <Suspense fallback={null}>
          <AppRoutes />
        </Suspense>
      </StaticRouter>
    </PageDataContext.Provider>
  );
}

/** 非流式渲染：保留给缓存后台刷新 / 404 / 不支持流式的调用方 */
export async function renderToHTML(
  { req }: { req?: RenderRequest; res?: unknown },
  options: RenderOptions = {}
): Promise<RenderResult> {
  const url = req?.url || '/';
  const pathname = normalizePath(url);
  beginDelayRequest(false);

  const matched = matchRoutes(routes, pathname);
  if (!matched || matched.length === 0) {
    return {
      statusCode: 404,
      statusText: 'Not Found',
      headers: {},
      value: renderDocument('<h1>404 Not Found</h1>', '404 Not Found', null, ''),
    };
  }

  // 等价 Next getServerSideProps：渲染前完成取数，再交给 React 渲染
  const pageData = await safeLoadPageData(pathname, options);
  const appHtml = renderToString(makeApp(url, pageData));
  const chunk = chunkForPath(pathname);

  return {
    statusCode: 200,
    headers: {},
    value: renderDocument(appHtml, 'webpack SSR Demo', chunk, buildInlineScript(pageData)),
  };
}

/**
 * 流式渲染：返回 Promise<StreamResult>，调用方 pipe 到 HTTP 响应即可逐块发送。
 *
 * 时序：先立即写文档头（浏览器可提前下载 CSS / 页面 JS）；再 await 页面数据；
 * 数据就绪后才启动 renderToPipeableStream，onShellReady 时接进中转流；
 * 异步边界（如 ug 页 3s 延迟）就绪后继续推入；React 结束中转流时补文档尾。
 *
 * 注意：数据请求发生在 React 渲染之前，因此会阻塞「shell 内容」的到达——
 * 这正是 getServerSideProps 的代价。要避免它，得把取数放进 Suspense 边界
 * 做成动态洞（对应 App Router 的 RSC 流式回填），demo 的 3s 延迟演示了那条路。
 */
export async function renderToStream(
  req: RenderRequest | undefined,
  options: StreamOptions = {}
): Promise<StreamResult> {
  const url = req?.url || '/';
  const pathname = normalizePath(url);
  beginDelayRequest(true);
  const matched = matchRoutes(routes, pathname);

  let resolveDone!: (html: string) => void;
  const done = new Promise<string>(resolve => { resolveDone = resolve; });

  const chunk = chunkForPath(pathname);
  const head = documentHead('webpack SSR Demo', chunk);
  const output = new PassThrough();

  // 404 不值得流式：一次性写出完整文档，行为与非流式一致
  if (!matched || matched.length === 0) {
    const html = renderDocument('<h1>404 Not Found</h1>', '404 Not Found', null, '');
    output.end(html);
    resolveDone(html);
    return {
      statusCode: 404,
      statusText: 'Not Found',
      headers: {},
      stream: output,
      done,
      abort: () => {},
    };
  }

  // head 先发出去，浏览器能提前下载 CSS 与页面 JS（数据请求期间不闲着）
  output.write(head);

  const pageData = await safeLoadPageData(pathname, options);
  const inlineScript = buildInlineScript(pageData, options.devScript);

  // 外层 output 是给 egg 消费的文档流；内层 reactPass 承接 React 输出。
  // 分两层是为了在 React 结束后、output 结束前插入文档尾（pipe 会 end 目标流）。
  const reactPass = new PassThrough();
  let reactHtml = '';

  reactPass.on('data', c => {
    reactHtml += c.toString();
    output.write(c);
  });
  reactPass.on('end', () => {
    output.end(DOCUMENT_TAIL);
    resolveDone(`${head}${reactHtml}${DOCUMENT_TAIL}`);
  });

  const { pipe, abort } = renderToPipeableStream(makeApp(url, pageData), {
    bootstrapScripts: [ BOOTSTRAP ],
    // React 会把内联数据脚本排在 main.js 之前，保证 hydrate 时数据已就位
    bootstrapScriptContent: inlineScript,
    onShellReady() {
      pipe(reactPass);
    },
    onShellError(err) {
      // shell 阶段就失败：无法继续流式，降级为一次性完整文档。
      // 此时 head 已写出，只能补 appHtml + 脚本 + 文档尾，避免 head 重复。
      console.error('[ssr-stream] shell error:', err);
      abort();
      beginDelayRequest(false);
      const fallback = renderToString(makeApp(url, pageData));
      const fragment = `${fallback}<script>${inlineScript}</script><script src="${BOOTSTRAP}"></script>${DOCUMENT_TAIL}`;
      output.end(fragment);
      resolveDone(`${head}${fragment}`);
    },
    onError(err) {
      // 单个 Suspense 边界失败会由 React 输出客户端重试脚本，记录即可
      console.error('[ssr-stream] render error:', err);
    },
  });

  return { statusCode: 200, headers: {}, stream: output, done, abort };
}
