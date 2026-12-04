/**
 * 慢组件（Server Component），被 <Suspense> 包裹。
 *
 * 面试要点：
 * - async Server Component 可以在服务端 await 慢数据源（这里是人为 2 秒延迟）；
 * - Suspense 让 React 先flush 外壳 + fallback，慢内容就绪后再以流式 chunk 追加到同一条响应；
 * - 这段 async 不会进入客户端 JS bundle。
 */

import { getReviews } from '@/lib/mock-data';

export default async function Reviews({ handle }: { handle: string }) {
  // 模拟慢查询：真实场景是评价服务 / CMS 的跨区请求
  await new Promise(resolve => setTimeout(resolve, 2000));
  const reviews = getReviews(handle);

  return (
    <section className="reviews">
      <h3>用户评价（{reviews.length}）</h3>
      <ul>
        {reviews.map(review => (
          <li key={review.id}>
            <div className="review-head">
              <strong>{review.author}</strong>
              <span>{'★'.repeat(review.rating)}</span>
            </div>
            <p>{review.content}</p>
          </li>
        ))}
      </ul>
      <p className="hint">这块内容延迟 2 秒返回，但商品主体已经可见 —— 这就是 Streaming。</p>
    </section>
  );
}
