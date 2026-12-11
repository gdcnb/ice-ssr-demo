# VITURE 前端面试 · Pages Router 讲解稿

> 这是 [`../next-demo`](../next-demo) 的 Pages Router 对照版。同样的五个知识点，用 Next.js 16.5 的 Pages Router 重写一遍，
> 重点讲清「App Router 的机制在 Pages Router 里对应什么、哪些对应不了」。每个知识点都能在代码里直接指给面试官看。

---

## 总览：App Router → Pages Router 映射

| 知识点 | App Router（`next-demo`） | Pages Router（本项目） |
|---|---|---|
| 路由与服务端取数 | `app/**/page.tsx` + RSC，`async` 组件直接 `await` | `pages/**/*.tsx` + `getStaticProps` / `getStaticPaths` |
| Server / Client 边界 | `'use client'` 划分，RSC 代码不进客户端 bundle | 没有 RSC；所有页面组件都会 hydrate，只有**取数函数**留在服务端 |
| 写操作 | Server Action + `useActionState` | API Route + 客户端 `fetch` + 自己管 pending |
| Streaming | `<Suspense>` + async Server Component，同一响应流式回填 | `next/dynamic` + `ssr:false` + `loading`，客户端延迟加载（机制不同） |
| ISR | `revalidate = 60` + `revalidateTag` / `revalidatePath` | `getStaticProps.revalidate` + `res.revalidate()` 主动再生 |
| 404 | `notFound()` / `not-found.tsx` | `getStaticPaths: fallback:false` / `pages/404.tsx` |

**一句话总结差异**：App Router 把「服务端组件树」作为一等公民，边界细到组件；Pages Router 是「页面级 SSG/SSR + 客户端 hydrate」，边界粗到路由，写操作走 HTTP API。

---

## ① 服务端取数边界（对应 App Router 的 RSC 边界）

**对应文件**：`pages/product/[handle].tsx`、`pages/products.tsx`、`components/ProductInfo.tsx`、`components/ProductPurchase.tsx`

**面试怎么讲**

> Pages Router 里没有 RSC。服务端/客户端的分工落在 `getStaticProps` 上：它在 build 时（或 ISR 再生时）执行，
> 可以在里面直接查 Shopify / DB，甚至用带密钥的 SDK，因为这些代码不会进客户端 bundle。
> 它返回的对象必须可序列化，作为 props 交给页面组件。页面组件本身和它的子组件仍然会被打进客户端 JS 并 hydrate ——
> 这一点和 App Router 的 Server Component 完全不同，后者可以完全不进 bundle。
> 所以交互部分我拆到 `ProductPurchase`：用 `useState` 管规格和数量，用 `fetch` 调 API Route；
> `ProductInfo` 只做纯展示。边界原则一样：**取数留在服务端，交互落在叶子组件**。

**可追问点**

- 为什么 props 必须可序列化？`getStaticProps` 的结果会被 JSON 化写进 `.next` 页面数据和 HTML 里的 `__NEXT_DATA__`，函数、Date、class 实例都传不过去。
- `getStaticProps` 只在 build / 再生期跑，不是每请求都跑；要每请求取数就用 `getServerSideProps`，代价是 TTFB 依赖数据源。
- 视口之上但强个性化的字段（购物车数量）不要塞进 `getStaticProps` 的共享缓存，否则所有用户拿到同一份；用客户端 fetch。

**验证**：`curl http://localhost:3001/product/viture-beast-xr-glasses | grep 'VITURE Beast'` 能看到标题已在 HTML 里；查看客户端 bundle 搜不到 GraphQL query 字符串。

---

## ② API Route 写操作（对应 Server Actions）

**对应文件**：`pages/api/cart.ts`、`components/ProductPurchase.tsx`、`lib/cart.ts`

**面试怎么讲**

> Pages Router 没有 Server Action，写操作就是标准的 API Route。我在 `/api/cart` 里自己处理 method 校验、
> 请求体解析和错误响应，客户端手写 `fetch` + `isSubmitting` 状态，等响应回来再更新 UI。
> 比 Server Action 啰嗦，但胜在透明：它就是一条普通 HTTP POST，任何客户端都能调，也方便接第三方 webhook。
> 关键差异在缓存侧：API Route 里可以调 `res.revalidate('/products')`，它是**主动再生**——
> 不等下一次用户请求，当场重新执行 `getStaticProps` 并覆盖缓存。App Router 的 `revalidatePath` 只做失效，
> 再生推迟到下一个请求，所以在「写完立刻读」这个语义上 Pages Router 反而更强。

**可追问点**

- 幂等：网络重试可能重复加购，生产要带 idempotency key；Server Action 同样有这个问题，不是 Pages 独有。
- `res.revalidate` 必须传**实际路径**（`/product/viture-beast-xr-glasses`），不能传重写前的 pattern。
- API Route 默认跑在 Node.js runtime；Edge runtime 下没有 `res.revalidate` 这类 Node 响应助手。
- CSRF：Pages Router 的 API Route 不会自动做 CSRF 校验，有会话的接口要自己校验 token / Origin。

**验证**：详情页选规格、改数量、点「加入购物车」→ 按钮变「加入中…」→ 返回成功与购物车件数；随后 `curl /products` 的 `cachedAt` 立刻变化（因为 API 主动再生了列表页）。

---

## ③ 渐进呈现（对应 Streaming）

**对应文件**：`pages/product/[handle].tsx` 的 `dynamic(...)`、`components/Reviews.tsx`、`pages/api/reviews.ts`

**面试怎么讲（要诚实）**

> 这是两版唯一的「机制不对等」。App Router 用 `<Suspense>` 包 async Server Component，
> React 把外壳 + fallback 先 flush，慢数据到了再用内联 script 把 HTML chunk 塞进同一条响应 —— 这是真正的服务端 Streaming。
> Pages Router 在 `getServerSideProps` 模型下必须等数据齐了才能渲染整页，原生做不到这件事。
> 我的等价实现是 `next/dynamic` + `ssr:false`：详情页 HTML 先输出商品主体和评价区 fallback，
> 浏览器 hydrate 后才加载 `Reviews` 组件，它挂载后 fetch `/api/reviews`（人为 2 秒延迟），拿到再替换。
> 用户看到的顺序一样：**主体先可见，评价后到**，LCP 不被最慢接口拖住；但区别是这多一次客户端请求，
> 且评价内容不在首条 HTML 里，SEO 敏感的内容不能这么放。
> 如果 Pages Router 项目真的需要服务端流式，我会上自定义 Node server + React 18 `renderToPipeableStream`，
> 自己处理 Next 的 `_app` / 页面渲染管线 —— 成本很高，这也是新项目我会选 App Router 的原因之一。

**可追问点**

- `next/dynamic` 是 `React.lazy` + `Suspense` 的组合，`loading` 就是 fallback；`dynamic()` 必须在模块顶层调用，路径必须写死字符串。
- `ssr:false` 的组件不参与预渲染，HTML 里只有 fallback —— 决定哪些内容能这么放时要看 SEO 要求。
- App Router 的 `loading.tsx` 是路由级 Suspense；Pages Router 没有对应文件，导航时的骨架要自己用 router events 或 `next/dynamic` 实现。

**验证**：刷新详情页，商品主体立即可见，评价区先显示「评价加载中」，约 2 秒后出现具体评价；Network 里能看到 `/api/reviews` 单独一条请求。

---

## ④ Hydration mismatch 排查

**对应文件**：`components/HydrationDemo.tsx`（页面上可一键切换两种版本）

**面试怎么讲**

> 机制与 App Router 完全一致：服务端预渲染出 HTML，浏览器 hydrate 时重建组件树并复用 DOM，
> 两边首次渲染的输出必须一致。demo 故意版在渲染期读 `Math.random()` / `Date.now()`，Console 会报
> `Text content does not match server-rendered HTML`；修复版用固定初始值 + `useEffect` 挂载后再写客户端值。
> Pages Router 要额外强调一点：这里**所有页面组件都会 hydrate**，不存在 `'use client'` 的保护，
> 任何组件里直接读 `window` / `localStorage` 都可能炸，所以这类访问一律放进 `useEffect`。

**排查顺序**：Console 看具体文本/属性差异 → 对比 View Source 的 SSR HTML 与浏览器首次挂载结果 → 找非确定性来源 →
三种修复：延迟到挂载后（推荐）、`suppressHydrationWarning`（只用于已知无害的单处差异）、两端同源（把值放进 props/cookie 一起 SSR）。

**验证**：详情页底部默认故意版，Console 必有报错；点按钮切到修复版后刷新，报错消失。

---

## ⑤ ISR / 缓存策略

**对应文件**：`pages/products.tsx`（`getStaticProps` 返回 `revalidate: 60`）、`pages/product/[handle].tsx`（`getStaticPaths`）、`pages/api/revalidate.ts`

**面试怎么讲**

> Pages Router 的 ISR 就是 `getStaticProps` 多返回一个 `revalidate: 60`：build 时预生成 HTML，
> 60 秒内的请求读缓存；过期后第一个请求仍拿旧内容，后台重新执行 `getStaticProps`，下次请求用新的。
> 动态路由用 `getStaticPaths` 列举要预生成的 SKU，`fallback: false` 表示没列的路径直接 404，
> 这和 App Router 的 `dynamicParams = false` 是同一语义。
> 按需刷新走 `/api/revalidate`，用 `res.revalidate(path)` **立即**重新生成，适合 CMS webhook 或商品发布。
> 和 App Router 最大的区别是缓存粒度：Pages Router 是**路径级**的，没有 `revalidateTag` 那种 tag 索引，
> 所以一次影响多个页面时要把路径都列出来（我在 API 里做了批量循环）。

**SSG / ISR / SSR / CSR 对比**

| 模式 | Pages Router 落点 | 生成时机 | 适用 |
|---|---|---|---|
| SSG | `getStaticProps` 不带 `revalidate` | build 一次 | 完全静态内容 |
| ISR | `getStaticProps` + `revalidate` | build + 后台再生 | 商品列表/详情，流量大更新低频 |
| SSR | `getServerSideProps` | 每请求 | 强个性化、实时库存 |
| CSR | 客户端 `useEffect` fetch | 浏览器挂载后 | 后台、评价等次要内容 |

**验证**：复制列表页 `cachedAt` → 执行下面的 curl → 再刷列表页，时间立即变化：

```bash
curl -X POST http://localhost:3001/api/revalidate \
  -H 'Content-Type: application/json' \
  -d '{"paths":["/products"],"secret":"demo-secret"}'
```

不带 secret 返回 401；不传 `paths` 会再生全部 4 个静态页。

> 实测细节：Next 16 的再生结果保存在**运行时缓存**，不会回写 `.next/server/pages/products.html` 那份构建时产物。
> 所以验证要看 HTTP 响应里的 `cachedAt`，不要去翻磁盘上的预渲染文件。

---

## ⑥ Turbopack（两版一致）

**对应文件**：`next.config.ts`、`package.json`（`dev` / `build` 都无 flag）

> Turbopack 是 Next 16 的 dev / build 默认构建器。它在 Pages Router 项目里同样生效 —— 本次 `next build`
> 日志里明确显示 `Next.js 16.5.0 (Turbopack)`。底层是 Rust 的 Turbo Engine 做函数级任务记忆化并落盘复用，
> 最小缓存单位从 webpack 的 module 降到一次函数调用。回退方式是 `npx next build --webpack`。
> 对 Pages Router 来说少了 RSC 那层「统一图同时产出 client/server 两套 bundle」的收益，
> 但增量构建和冷启动提速依然成立。

---

## 选型建议（面试收尾可以说）

> 新项目我会选 App Router：RSC 能把服务端取数和交互边界压到组件级，Server Actions 让写操作和缓存失效收敛在一处，
> 这是 Next 后续演进的方向。但存量 Pages Router 项目不必硬迁：它的 SSG/ISR 心智更简单，`res.revalidate()`
> 的主动再生在「写完立刻读」场景下甚至更好用；真正缺的是服务端流式和服务端组件边界，
> 如果业务没有这两个强需求，继续用 Pages Router 是合理的。
