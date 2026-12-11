import { defineAppConfig, defineDataLoader } from 'ice';
import { beginDelayRequest } from '@/ug-delay';

/**
 * ice 方案下的全局 dataLoader：每个 SSR 请求渲染前执行一次。
 *
 * 这里只负责打开 /ug 页流式延迟开关：触发延迟的还是页面里的
 * suspendForDelay()，入口与 webpack 的 entry-server.tsx 等价。
 * 浏览器端不会执行 beginDelayRequest（内部已判断 window）。
 */
export const dataLoader = defineDataLoader(() => {
  beginDelayRequest(true);
  return {};
});

// App config, see https://v3.ice.work/docs/guide/basic/app
export default defineAppConfig(() => ({}));
