/**
 * webpack 方案对 ice 虚拟模块 `ice` 的兼容层。
 *
 * 页面组件统一写 `import { Link, useData, defineDataLoader } from 'ice'`：
 * - ice 构建时，`ice` 是其运行时提供的虚拟模块，Link / useData 由 @ice/runtime
 *   从 react-router-dom re-export，dataLoader 由 ice 在 SSR / CSR 时调度。
 * - webpack 构建时没有这个虚拟模块，通过 resolve.alias 把精确的 `ice` 请求
 *   指向本文件：Link 复用 react-router-dom，useData 读 webpack 自己的
 *   PageDataContext，defineDataLoader 只是让页面导出的 loader 能被安全忽略。
 *
 * 这样同一份页面源码在两套方案里都能拿到各自正确的数据与路由上下文，
 * 不需要在组件里写构建工具判断，也不会把两套 Router 混用。
 */
import { useContext } from 'react';
import { PageDataContext, type PageData } from './lib/page-data';

export { Link } from 'react-router-dom';

export function useData(): PageData {
  return useContext(PageDataContext);
}

export function defineDataLoader<T>(loader: T): { loader: T } {
  return { loader };
}
