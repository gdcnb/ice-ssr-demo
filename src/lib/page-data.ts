import { createContext, useContext } from 'react';

/**
 * 页面数据的同构定义：服务端预取后注入 HTML，客户端 hydrate 时直接复用。
 *
 * 对应 Next.js 的两个东西：
 * - Pages Router: getServerSideProps 返回 props + 页面里的 __NEXT_DATA__
 * - App Router: Server Component 里 await fetch，结果留在 RSC payload 里
 * 这里没有框架代劳，所以「取数 / 注入 / 复用」三步都显式写出来。
 */

export interface PageSection {
  id: number;
  label: string;
  desc: string;
}

export interface PageData {
  page: string;
  title: string;
  summary: string;
  sections: PageSection[];
  fetchedAt: string;
}

export const EMPTY_PAGE_DATA: PageData = {
  page: '',
  title: '',
  summary: '',
  sections: [],
  fetchedAt: '',
};

export const PageDataContext = createContext<PageData>(EMPTY_PAGE_DATA);

/** 页面组件里读取数据；服务端与客户端拿到的是同一份 */
export function usePageData(): PageData {
  return useContext(PageDataContext);
}

/**
 * 同构取数：两套 SSR 方案共用同一个网络请求。
 *
 * - 服务端（webpack entry-server / ice dataLoader）直连独立数据服务 7003；
 * - 浏览器（ice 客户端 dataLoader / 客户端导航）走同源 /api/page-data，
 *   由 ice dev proxy 或线上反向代理转发到 7003。
 *
 * webpack 方案下浏览器不会调用它：数据由 entry-server 注入 __SSR_DATA__，
 * hydrate 时直接复用，避免首帧结构与 SSR HTML 不一致。
 */
const SERVER_PAGE_DATA_API = 'http://127.0.0.1:7003/api/page-data';
const CLIENT_PAGE_DATA_API = '/api/page-data';

export async function fetchPageData(
  pathname: string,
  options: { apiUrl?: string } = {},
): Promise<PageData> {
  const base = options.apiUrl ||
    (typeof window === 'undefined' ? SERVER_PAGE_DATA_API : CLIENT_PAGE_DATA_API);
  const sep = base.includes('?') ? '&' : '?';
  const url = `${base}${sep}path=${encodeURIComponent(pathname)}`;

  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`[page-data] ${res.status} from ${url}`);
  return (await res.json()) as PageData;
}

/**
 * 生成注入脚本。转义 `<` 防止数据里带 </script> 之类内容造成 XSS。
 * 这段脚本必须排在 main.js 之前，客户端 hydrate 才能读到数据。
 */
export function pageDataScript(data: PageData): string {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `window.__SSR_DATA__=${json}`;
}

/** 客户端从注入的全局变量读回服务端数据 */
export function readPageData(): PageData {
  if (typeof window !== 'undefined') {
    const injected = (window as any).__SSR_DATA__;
    if (injected) return injected as PageData;
  }
  return EMPTY_PAGE_DATA;
}
