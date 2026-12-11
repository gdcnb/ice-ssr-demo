# VITURE Next.js Pages Router 面试 Demo

仿 DTC 商品详情页的 mini 站点，是 [`../next-demo`](../next-demo)（App Router 版）的 **Pages Router 对照实现**。
基于 **Next.js 16.5 + React 19.3**，dev / build 默认 Turbopack。覆盖：**getStaticProps 服务端取数 / API Route 写操作 / 动态导入渐进呈现 / Hydration mismatch / ISR + res.revalidate**，外加 Turbopack 专题。全部本地 mock 数据，不接 Shopify。

> 端口用 **3001**，避免和 App Router 版（3000）冲突。

## 运行

```bash
cd /Users/ray/workspace/ice-ssr-demo/next-demo2
npm install
npm run dev
# http://localhost:3001
```

构建校验：`npm run build`，产物用 `npm run start` 启动（ISR / 按需再生在生产模式下才完整生效）。
Next 16 的 dev / build 默认走 Turbopack；从 15 升级上来时先删掉旧 `.next` 再构建。需要对照 webpack 时用 `npx next build --webpack`。

## 五个知识点在哪个文件

| # | 知识点 | 核心文件 | 页面位置 |
|---|---|---|---|
| ① | 服务端取数边界 | `pages/product/[handle].tsx`、`pages/products.tsx`、`components/ProductInfo.tsx` | 详情页：getStaticProps 取数 → 可序列化 props |
| ② | API Route 写操作 | `pages/api/cart.ts`、`components/ProductPurchase.tsx`、`lib/cart.ts` | 详情页：选规格 → 加入购物车（pending + 主动再生） |
| ③ | 渐进呈现 | `pages/product/[handle].tsx` 的 `dynamic(...)`、`components/Reviews.tsx`、`pages/api/reviews.ts` | 详情页：评价区延迟约 2 秒出现 |
| ④ | Hydration mismatch | `components/HydrationDemo.tsx` | 详情页底部：默认故意版，按钮切修复版 |
| ⑤ | ISR / 缓存 | `pages/products.tsx`、`pages/product/[handle].tsx`、`pages/api/revalidate.ts` | 列表页 `cachedAt` + 按需主动再生 curl |
| ⑥ | Turbopack（Next 16 默认） | `next.config.ts`、`package.json` | 无 flag 的 `npm run dev` / `npm run build` 即走 Turbopack |

两版机制的详细对比与面试话术见 [`docs/INTERVIEW-NOTES.md`](./docs/INTERVIEW-NOTES.md)。

## 怎么验证

1. **服务端取数**：`curl http://localhost:3001/product/viture-beast-xr-glasses` 开头就能看到商品标题，不是空壳。
2. **API Route 写操作**：详情页选规格、改数量、点「加入购物车」→ 按钮变「加入中…」→ 显示成功与购物车件数；列表页 `cachedAt` 随即变化（`res.revalidate` 主动再生）。
3. **渐进呈现**：刷新详情页，商品主体立即可见，评价区先显示「评价加载中」，约 2 秒后替换；Network 里能看到 `/api/reviews` 单独一条请求。
4. **Hydration mismatch**：详情页底部默认故意版，DevTools Console 报 `Text content does not match server-rendered HTML`；点按钮切到修复版后刷新，报错消失。
5. **ISR**：复制列表页的 `cachedAt`，执行下面的按需再生，再刷新列表页，时间立即变化：

```bash
curl -X POST http://localhost:3001/api/revalidate \
  -H 'Content-Type: application/json' \
  -d '{"paths":["/products"],"secret":"demo-secret"}'
```

不带 secret 返回 401；不传 `paths` 会再生 4 个静态页。

## 路由一览

- `/` 首页入口（静态）
- `/products` 商品列表（ISR，60 秒）
- `/product/viture-beast-xr-glasses` 商品详情（SSG + 动态导入 + Hydration demo）
- `/product/viture-luma-pro`、`/product/viture-pro-2` 其余 SKU
- `/api/cart` 加购（POST）
- `/api/reviews` 慢速评价接口（GET，2 秒）
- `/api/revalidate` 按需 ISR（POST，需 secret）

## 与 App Router 版的关键差异

| | App Router（`next-demo`） | Pages Router（本项目） |
|---|---|---|
| 服务端/客户端边界 | RSC，`'use client'` 细分到组件 | 只有 `getStaticProps` 取数留在服务端，所有组件都会 hydrate |
| 写操作 | Server Action + `useActionState` | API Route + `fetch` + 手动 pending |
| 流式 | `<Suspense>` + async Server Component，同一响应回填 | `next/dynamic` + `ssr:false`，客户端延迟加载（机制不同） |
| 按需 ISR | `revalidateTag(tag, 'max')` / `revalidatePath`，等下一次请求再生 | `res.revalidate(path)`，立即主动再生 |
| 缓存粒度 | 支持 tag 级精准失效 | 路径级，要再生多个页面需逐条调用 |

## 与 VITURE 真实技术栈的对应

| 本 demo | 真实站点 |
|---|---|
| `lib/mock-data.ts` | Shopify Storefront API（GraphQL）取商品/变体/价格 |
| `lib/cart.ts` + `pages/api/cart.ts` | `cartCreate` / `cartLinesAdd`，返回 `checkoutUrl` 交回 Shopify 结账 |
| `pages/product/[handle].tsx` | 自定义商品路由 `/product/[handle]` |
| `getStaticProps` 的 `revalidate: 60` | ISR：商品数据短 TTL 缓存，CMS webhook 调 `/api/revalidate` 立即再生 |
| `pages/api/reviews.ts` | 独立的评价/UGC 服务，慢查询与商品主体解耦 |
