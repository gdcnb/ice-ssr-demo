# VITURE 前端面试 · 知识点讲解稿

> 每个知识点都配一句「我在你们站点上看到 X，这个 demo 演示的是同样的机制」，可以直接在面试里说。
> 技术密度优先，不展开 React 基础。demo 基于 **Next.js 16.5 + React 19.3**，涉及版本差异时按 16 讲。

---

## ① App Router 结构 + RSC 边界

**对应文件**：`app/layout.tsx`、`app/product/[handle]/page.tsx`、`components/ProductInfo.server.tsx`、`components/ProductPurchase.client.tsx`、`lib/mock-data.ts`

**面试怎么讲**

> Next.js 16 的 App Router 以 `app/` 目录为路由，文件夹名映射 URL 段，`[handle]` 是动态段，
> 正好对应你们商品详情页 `/product/[handle]`。默认是 Server Component：在服务端 await Shopify 数据、
> 直接渲染 HTML，数据不进客户端 bundle。我在 `ProductInfo.server.tsx` 里取商品数据并渲染标题/价格/图片/规格/评价入口，
> 但这里不能 `useState` / `onClick` —— 它没有浏览器实例。所以把所有交互拆到 `'use client'` 的 `ProductPurchase`，
> 由父组件把 `handle / variants / price` 这些**可序列化**数据作为 props 传下去。这是我在你们站点上看到的
> 「商品信息服务端直出、加购按钮是交互岛」的同样机制。

**可追问点**

- 为什么 props 必须可序列化？RSC payload 是 JSON 化的，函数/class/Date 无法 crossings boundary。要传函数就得以 Server Action 的形式传引用。
- Client Component 也会被 SSR 预渲染，不是「只在浏览器跑」。
- 边界放哪：交互叶子节点才标 `'use client'`，把客户端 JS 压到最小。

**验证**：打开 `/product/viture-beast-xr-glasses`，查看 View Source 能看到商品标题已在 HTML 里；`ProductInfo.server.tsx` 里注释掉的错误示范如果放开，会在 build 时报错。

---

## ② Server Actions

**对应文件**：`app/actions.ts`、`components/ProductPurchase.client.tsx`、`lib/cart.ts`

**面试怎么讲**

> Server Action 就是把「写操作」写成一个 async 函数，用 `'use server'` 标记，编译后变成 RPC：
> 客户端拿到一个 id，表单提交时发 POST，服务端反序列化参数、执行、把结果序列化回传。
> 相比传统 API Route，action 不需要手写路由/method/校验，和组件的 props 类型天然连在一起，
> 而且 `<form action={fn}>` 无 JS 也能提交。我在 demo 里用 `useActionState(addToCart, initial)` 拿到
> `state / formAction / isPending`：pending 直接驱动按钮「加入中…」，成功后返回购物车数量。
> action 里还做了 `revalidateTag('products', 'max')` + `revalidatePath`，让列表页缓存失效 ——
> Next 16 起 `revalidateTag` 必须带第二个参数（cacheLife profile），`'max'` 表示立即过期。
> 这就是我在你们站点上看到的「加购后购物车数量立即更新、列表/推荐位也要刷新」的同样机制；
> 真实实现里 action 会调 Shopify `cartLinesAdd` 拿到 `checkoutUrl`，再跳回 Shopify 结账。

**可追问点**

- 为什么适合购物车？天然 POST 语义，写操作和缓存失效可以在一个服务端函数里完成，不用前端拼 fetch + 手动 revalidate。
- 幂等：网络重试可能重复提交，生产要带 idempotency key（demo 里省略）。
- useActionState vs startTransition：前者管理 action 的状态与 pending，后者是更底层的「非阻塞更新」原语。

**验证**：选规格 → 改数量 → 点「加入购物车」，按钮出现 pending，2 秒左右后显示成功与购物车件数。

---

## ③ 流式渲染（Streaming）

**对应文件**：`app/product/[handle]/page.tsx` 的 `<Suspense>`、`components/Reviews.server.tsx`、`app/product/[handle]/loading.tsx`、`app/products/loading.tsx`

**面试怎么讲**

> Streaming SSR 和整体 SSR 的区别是：整体 SSR 等所有数据齐了才 flush 第一字节；
> Streaming 先把外壳 + fallback 刷出去，慢组件就绪后再以 chunk 追加到同一条 HTTP 响应里（React 用内联 script 把 HTML 插到占位处）。
> demo 里评价列表是 async Server Component，人为 `await 2s`，被 `<Suspense fallback>` 包住 ——
> 商品标题/价格/加购按钮立刻可见，评价区显示「加载中…」，2 秒后替换。
> 对 LCP 的影响：主内容不必被最慢的数据拖住，LCP 由最先到达的商品主体决定；
> 另外导航期间 `loading.tsx` 是路由级 Suspense 边界，先出骨架屏再换内容。
> 这就是我在你们站点上看到的「商品主体先出、评价/推荐稍后出现」的同样机制。

**可追问点**

- Suspense 边界粒度：太粗会退化成整体 SSR，太细会有一堆 loading 闪烁。
- `loading.tsx` 是 Next 自动给 page 套的 Suspense，和手动 `<Suspense>` 是两层边界。
- SEO：爬虫拿到的是完整最终 HTML，流式 chunk 也在同一响应里。

**验证**：开启 Network 面板，刷新详情页，观察首屏 HTML 先到、约 2 秒后评价区块 JAR 进去；或直接看页面上的 loading 文案。

---

## ④ Hydration mismatch 排查

**对应文件**：`components/HydrationDemo.tsx`（页面上可一键切换两种版本）

**面试怎么讲**

> hydration 是浏览器拿服务端 HTML 后，React 在客户端重建组件树并复用 DOM、绑定事件的过程。
> 如果服务端 HTML 和客户端首次渲染的输出不一致 —— 比如渲染期读 `Math.random()` / `Date.now()` / `window` ——
> 就会 mismatch。demo 里故意版用随机数 + 时间戳，Console 会明确报
> `Text content does not match server-rendered HTML`，并且图标能看见。
> 修复版用 `useState` 固定初始值、挂载后放进 `useEffect` 再写客户端值，首次渲染两端一致。
> 这就是我在你们站点上看到的「避免服务端渲染时读浏览器环境」的同样机制。

**排查思路（按这个顺序说）**

1. 看 Console：React 会打印 mismatch 的具体文本/属性，以及服务端和客户端各自的渲染结果。
2. 对比两棵树的首次渲染：View Source 里的 SSR HTML vs 客户端 React DevTools 的首次挂载结果。
3. 定位非确定性来源：`Date.now()`、`Math.random()`、`window`/`localStorage`、时区/语言环境、浏览器扩展注入的 DOM。
4. 三种修复：
   - **延迟到挂载后**（推荐）：`useState` 固定初始值 + `useEffect` 里再取客户端值；
   - **`suppressHydrationWarning`**：只对「已知无害且无法避免」的单处差异生效（如 `<html lang>` 被扩展改写、时间戳格式），不要用它掩盖结构性 mismatch；
   - **服务端也提供同样数据**：把值放进 props / cookie 一起 SSR，两端同源。

**验证**：打开 `/product/viture-beast-xr-glasses` 滚到底，默认就是故意版，Console 必有报错；点按钮切到修复版，刷新后不再报错。

---

## ⑤ ISR / 缓存策略

**对应文件**：`app/products/page.tsx`（`revalidate = 60`）、`lib/data.ts`（unstable_cache + tags）、`app/product/[handle]/page.tsx`（`generateStaticParams`）、`app/api/revalidate/route.ts`

**面试怎么讲**

> 商品详情页流量大、更新不频繁，最适合 ISR：build 时用 `generateStaticParams` 预生成几个 SKU 的静态页，
> 上线后按 `revalidate = 60` 后台增量再生成，无需每次请求都打 Shopify。
> `fetch(..., { next: { revalidate: 60, tags: ['products'] } })` 给缓存打 tag，CMS webhook / Shopify 商品更新时
> POST `/api/revalidate` 调 `revalidateTag` 立即精准失效；`revalidatePath` 则让具体路由失效。
> demo 里用本地 mock 数据，所以用 `unstable_cache` 表达同样的 tag 语义，页面上的 `cachedAt` 能直观看到刷新效果。
> 这就是我在你们站点上看到的「商品发布后立刻更新、平时走静态缓存」的同样机制。

**Next 16 的显式缓存模型（面试加分）**

> 15 的缓存偏隐式：fetch 默认缓存，靠 `revalidate` 控制过期。16 引入 `cacheComponents` + `use cache` +
> `cacheLife` + `cacheTag` 这一套显式原语：开启 `cacheComponents` 后默认按请求动态渲染，只有显式标了
> `use cache` 的函数/组件才进入 Data Cache，`cacheLife('hours')` 定义陈旧策略，`cacheTag('products')` 打标签，
> 失效侧仍用 `revalidateTag(tag, 'max')` 或 `revalidatePath`。demo 保留 `unstable_cache` + `revalidate = 60`
> 是因为它在 16 里仍可用，也更容易对照 Vercel 上常见的 fetch cache 写法；新项目我会优先用显式模型。

**SSG / ISR / SSR / CSR 对比**

| 模式 | 生成时机 | 适用场景 | 代价 |
|---|---|---|---|
| SSG | build 时一次 | 完全静态页面（关于我们、政策页） | 内容更新要重新 build |
| ISR | build + 后台按 revalidate 增量 | **商品详情/列表**：流量大、更新低频 | 首次请求可能触发再生成 |
| SSR | 每请求服务端渲染 | 强个性化（登录态购物车、推荐） | TTFB 依赖数据源，服务端成本高 |
| CSR | 浏览器渲染 | 后台、强交互且 SEO 无所谓 | 首屏白屏、SEO 弱 |

商品详情页适合 ISR 的原因：SKU 数量可控、SEO 强依赖 HTML、价格库存更新频率远低于访问频率，
个别字段（库存/价格）若要实时，可以降级为客户端小块 fetch 或用 `staleTime` 短缓存单独取。

**验证**：列表页复制 `cachedAt` → 等 60 秒刷新（或执行下面的 curl）→ 时间变化说明缓存被刷新。

```bash
curl -X POST http://localhost:3000/api/revalidate \
  -H 'Content-Type: application/json' \
  -d '{"tag":"products","path":"/products","secret":"demo-secret"}'
```

---

## ⑥ Turbopack：Next 16 的默认构建模型

**对应文件**：`next.config.ts`、`package.json`（`dev` / `build` 都是裸 `next ...`，没有 `--turbo` flag）

**面试怎么讲**

> Turbopack 不只是「用 Rust 重写了一遍 webpack」。App Router 天然要同时产出 client 和 server 两套 bundle：
> webpack 时代是两套编译器加拼接，Turbopack 用一张统一图管理所有输出环境，RSC 的 client/server 分离在同一次图遍历里完成。
> 底层是 Rust 写的 Turbo Engine：把「读文件、解析 import、生成 chunk」拆成独立任务并做**函数级记忆化**，
> 只要输入没变就复用结果，且缓存持久化到磁盘、跨运行有效 —— 最小缓存单位从 webpack 的 module 降到一次函数调用。
> dev 下再加惰性打包，只编译真正被请求的路由。所以 16 把它设为 dev / build 双默认：
> Vercel 官方基准（16.4.6 → 16.5.0，30 核 / 60GB 大项目）冷构建 183s → 44s（约 4.2×），峰值内存 24.1GB → 15.0GB。
> demo 只有 9 个页面，体感差别不大，但机制可以直接迁移到大项目。

**版本脉络（可直接说）**

| 阶段 | dev | build |
|---|---|---|
| Next 14 / 15 早期 | `--turbo` 可选 | webpack |
| Next 15.3+ | Turbopack 稳定 | `--turbopack` 实验 |
| **Next 16** | **Turbopack 默认，零配置** | **Turbopack 默认** |

**迁移代价（不是纯赚）**

- 自定义 webpack 配置 / loader / plugin 不再自动生效，要找 Turbopack 对应项；回退用 `next build --webpack`。
- 能力边界：`sassOptions.functions` 这类要在 Node 里跑 JS 的特性、自动创建 root layout、less 暂不支持。
- 需要原生 binding；无原生 binding 的平台会回退 WASM，此时只能用 `--webpack`。
- Babel 反而更简单：16 起检测到 Babel 配置会自动接入，SWC 仍处理 Next 内部转换。

**验证**：`npm run build` 日志中无 webpack 编译阶段；需要对照时可跑 `npx next build --webpack`。
