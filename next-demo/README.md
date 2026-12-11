# VITURE Next.js 面试 Demo

仿 DTC 商品详情页的 mini 站点，基于 **Next.js 16.5 + React 19.3**（App Router，dev / build 默认 Turbopack）。覆盖五个核心知识点：**App Router + RSC 边界 / Server Actions / Streaming / Hydration mismatch / ISR**，外加一个构建工具专题：**Turbopack**。全部本地 mock 数据，不接 Shopify，不写测试。

## 运行

```bash
cd /Users/ray/workspace/ice-ssr-demo/next-demo
npm install
npm run dev
# 打开 http://localhost:3000
```

构建校验：`npm run build`，产物用 `npm run start` 启动（生产模式下 Streaming / ISR 行为更明显）。Next 16 的 dev / build 默认走 Turbopack；**从 15 升级上来时先删掉旧 `.next` 再构建**，否则旧版缓存会让构建只输出 `/404` 且运行时全部 500。需要对照 webpack 时用 `npx next build --webpack`。

## 五个知识点在哪个文件

| # | 知识点 | 核心文件 | 页面位置 |
|---|---|---|---|
| ① | App Router + RSC 边界 | `app/product/[handle]/page.tsx`、`components/ProductInfo.server.tsx`、`components/ProductPurchase.client.tsx` | 详情页：商品主体（Server）→ 规格/加购（Client） |
| ② | Server Actions | `app/actions.ts`、`components/ProductPurchase.client.tsx` | 详情页：选规格 → 加入购物车（pending + 结果 + revalidate） |
| ③ | Streaming | `app/product/[handle]/page.tsx` 的 `<Suspense>`、`components/Reviews.server.tsx`、`**/loading.tsx` | 详情页：评价区延迟 2 秒出现 |
| ④ | Hydration mismatch | `components/HydrationDemo.tsx` | 详情页底部：默认故意版，按钮切到修复版 |
| ⑤ | ISR / 缓存 | `app/products/page.tsx`、`lib/data.ts`、`app/api/revalidate/route.ts`、`app/product/[handle]/page.tsx` | 列表页 `cachedAt` + 按需刷新 curl |
| ⑥ | Turbopack（Next 16 默认） | `next.config.ts`、`package.json` | 无 flag 的 `npm run dev` / `npm run build` 即走 Turbopack |

面试话术与排查思路见 [`docs/INTERVIEW-NOTES.md`](./docs/INTERVIEW-NOTES.md)。

## 怎么验证

1. **RSC 边界**：`curl http://localhost:3000/product/viture-beast-xr-glasses` 里直接能看到商品标题（不是空壳）；打开 `ProductInfo.server.tsx` 里注释的错误示范会编译失败。
2. **Server Action**：详情页选规格、改数量、点「加入购物车」→ 按钮变「加入中…」→ 显示成功与购物车件数。
3. **Streaming**：刷新详情页，商品主体先出现，评价区约 2 秒后替换 fallback；`loading.tsx` 在路由切换时显示骨架。
4. **Hydration mismatch**：详情页底部默认是故意制造的 mismatch，打开 DevTools Console 能看到 `Text content does not match server-rendered HTML`；点按钮切到修复版后刷新，报错消失。
5. **ISR**：复制列表页的 `cachedAt`，执行下面的按需刷新，再刷新列表页，时间变化：

```bash
curl -X POST http://localhost:3000/api/revalidate \
  -H 'Content-Type: application/json' \
  -d '{"tag":"products","path":"/products","secret":"demo-secret"}'
```

## 路由一览

- `/` 首页入口
- `/products` 商品列表（ISR，60 秒）
- `/product/viture-beast-xr-glasses` 商品详情（预生成 + Suspense + Server Action + Hydration demo）
- `/product/viture-luma-pro`、`/product/viture-pro-2` 其余 SKU
- `/api/revalidate` 按需 ISR（POST，需 secret）

## 与 VITURE 真实技术栈的对应

| 本 demo | 真实站点 |
|---|---|
| `lib/mock-data.ts` | Shopify Storefront API（GraphQL）取商品/变体/价格 |
| `lib/cart.ts` + `app/actions.ts` | `cartCreate` / `cartLinesAdd`，返回 `checkoutUrl` 交回 Shopify 结账 |
| `app/product/[handle]/page.tsx` | 自定义商品路由 `/product/[handle]` |
| `lib/data.ts` 的 `unstable_cache` | `fetch(..., { next: { revalidate, tags } })` 或 Next 16 的 `use cache` + `cacheTag`，CMS webhook 调 `revalidateTag(tag, 'max')` |
| `next.config.ts` + `package.json` | Next 16 默认 Turbopack 构建，Vercel 上零配置增量构建 |
