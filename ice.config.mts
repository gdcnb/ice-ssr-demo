import { defineConfig } from '@ice/app';

// The project config, see https://v3.ice.work/docs/guide/basic/config
const minify = process.env.NODE_ENV === 'production' ? 'swc' : false;
export default defineConfig(() => ({
  // Set your configs here.
  externals: {
    react: 'React',
    'react-dom': 'ReactDOM',
  },
  minify,
  ssr: true,
  // ice 的页面 dataLoader 在浏览器端走同源 /api/page-data；
  // dev 阶段由这里转发到独立的 mock-page-data（7003），线上由网关/反向代理承担。
  proxy: {
    '/api/page-data': {
      target: 'http://127.0.0.1:7003',
      changeOrigin: true,
    },
  },
  server: {
    onDemand: true,
    format: 'esm',
  },
}));
