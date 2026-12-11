import { Suspense, useState } from 'react';
import { defineDataLoader, useData } from 'ice';

import styles from './index.module.scss';
import AppNav from '@/components/AppNaviagtor';
import { suspendForDelay } from '@/ug-delay';
import {
  EMPTY_PAGE_DATA,
  fetchPageData,
  type PageData,
} from '@/lib/page-data';

/**
 * ice 方案的数据预取入口。webpack 方案不使用这个导出（由 entry-server 注入
 * window.__SSR_DATA__），但两份代码共用 fetchPageData，接口地址与返回结构一致。
 *
 * defineDataLoader 是 ice 官方 API：SSR 时先执行 loader，结果序列化进
 * window.__ICE_APP_CONTEXT__.loaderData，页面用 useData() 读取；
 * 客户端导航时 ice 会再调用同一个 loader，所以这里必须写同构 fetch。
 */
export const dataLoader = defineDataLoader(async () => {
  try {
    return await fetchPageData('/ug');
  } catch (err) {
    console.error('[ice-page-data] load failed, render with empty data:', err);
    return EMPTY_PAGE_DATA;
  }
});

/** webpack 方案下 `ice` 被 alias 成兼容层，useData() 读的是同一份 PageDataContext。 */
function useUgData(): PageData {
  const data = useData() as PageData | undefined;
  return data && typeof data === 'object' && 'title' in data ? data : EMPTY_PAGE_DATA;
}

/**
 * 演示流式 SSR：服务端渲染「UG content」前挂起 3s，
 * fallback 随 shell 立即发出，3s 后 React 通过流式分块推送真实内容。
 * 浏览器 hydrate 与非流式渲染不延迟。
 */
function DelayedContent() {
  suspendForDelay();
  return <section>UG content</section>;
}

/**
 * UG 页现在同时演示两件事：
 *
 * 1. 数据卡片——由 SSR 在渲染前 fetch 页面数据服务得到。
 *    webpack 方案序列化到 window.__SSR_DATA__ 并用 Context 读取；
 *    ice 方案由 dataLoader 写入 loaderData 并用 useData() 读取。
 *    两种注入方式客户端首屏都直接复用，不再请求。
 *    这一层对应 Next 的 getServerSideProps / __NEXT_DATA__。
 *
 * 2. 下方 3 秒延迟区——用 Suspense 把慢内容留成「洞」，
 *    shell 先发出、内容随流回填。这一层对应 RSC 的流式 Suspense。
 *
 * 两者放在一起能直观看出：预取数据会阻塞 shell 的到达，
 * 而放进 Suspense 的慢内容不会。
 */
export default function Ug() {
  const { title, summary, sections, fetchedAt } = useUgData();
  const [count, setCount] = useState(1);

  return (
    <>
      <h1
        className={styles.pageTitle}
        onClick={() => setCount(count => count + 1)}
      >{title || 'UG page'} {count} </h1>

      <section className={styles.dataCard}>
        <p className={styles.summary}>{summary || '（服务端未取到预取数据）'}</p>
        <p className={styles.meta}>
          服务端取数时间：{fetchedAt || '—'} ｜ 来源：独立页面数据服务
        </p>
        <ul className={styles.list}>
          {sections.map(item => (
            <li key={item.id}>
              <strong>{item.label}</strong>：{item.desc}
            </li>
          ))}
        </ul>
      </section>

      <AppNav />
      <Suspense fallback={<section>loading...（3 秒后显示内容）</section>}>
        <DelayedContent />
      </Suspense>
    </>
  );
}
