import { fetchPageData, type PageData } from '@/lib/page-data';

/**
 * webpack 方案的服务端页面数据入口。
 *
 * 这里只保留「哪些页面需要预取」的显式清单，真正的 fetch 逻辑由
 * src/lib/page-data.ts 的 fetchPageData 提供，ice 的 dataLoader 复用同一函数。
 *
 * 等价物：
 * - Next Pages Router 的 getServerSideProps（每请求取数）
 * - Next App Router 的 Server Component 里 await fetch()
 */

/** 需要服务端预取的页面。真实项目里可由路由的 loader 配置推导，这里显式列出。 */
const DATA_PAGES = new Set(['/ug']);

export function hasPageData(pathname: string): boolean {
  return DATA_PAGES.has(pathname);
}

export type PageDataLoaderOptions = {
  dataApiUrl?: string;
};

export async function loadPageData(
  pathname: string,
  options: PageDataLoaderOptions = {},
): Promise<PageData> {
  return fetchPageData(pathname, { apiUrl: options.dataApiUrl });
}
