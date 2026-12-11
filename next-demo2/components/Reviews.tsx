/**
 * 评价区：被 next/dynamic 延迟加载的组件。
 *
 * Pages Router 版的「流式」对应方案：
 * - 页面 HTML 先输出商品主体 + fallback；
 * - 浏览器加载页面 JS 后才请求这个组件，组件挂载后 fetch /api/reviews（人为 2 秒延迟）；
 * - 视觉顺序和 App Router 的 <Suspense> + async Server Component 一致，
 *   但机制不同：这是客户端延迟加载，不是服务端把 chunk 追加进同一条响应。
 *   真正的 Pages Router 服务端流式要自定义 server + renderToPipeableStream。
 */
import { useEffect, useState } from 'react';
import type { Review } from '@/lib/mock-data';

type Props = { handle: string };

export default function Reviews({ handle }: Props) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(`/api/reviews?handle=${encodeURIComponent(handle)}`)
      .then(res => {
        if (!res.ok) throw new Error('评价加载失败');
        return res.json();
      })
      .then((data: { reviews: Review[] }) => {
        if (active) setReviews(data.reviews);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [ handle ]);

  if (error) return <section className="reviews"><p className="hint">{error}</p></section>;

  if (!reviews) {
    return (
      <section className="reviews">
        <h3>用户评价</h3>
        <p className="hint">正在从评价服务读取…</p>
      </section>
    );
  }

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
      <p className="hint">评价接口人为延迟 2 秒；商品主体已可见，这就是 Pages Router 版的渐进呈现。</p>
    </section>
  );
}
