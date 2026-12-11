import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

/**
 * 按需 ISR（On-demand Revalidation）Route Handler
 *
 * 真实 CMS（Storyblok）发布 webhook / Shopify 商品更新会 POST 到这里，
 * 让商品列表和详情立刻刷新，而不必等 60 秒缓存到期。
 *
 * 验证：
 *   curl -X POST http://localhost:3000/api/revalidate \
 *     -H 'Content-Type: application/json' \
 *     -d '{"tag":"products","path":"/products","secret":"demo-secret"}'
 */

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { tag, path, secret } = body as { tag?: string; path?: string; secret?: string };

  // demo 用固定 secret；生产环境应校验签名并限制来源 IP
  if (secret !== 'demo-secret') {
    return NextResponse.json({ revalidated: false, reason: 'invalid secret' }, { status: 401 });
  }

  // Next 16: revalidateTag 需要第二个参数（cacheLife profile），'max' = 立即失效
  if (tag) revalidateTag(tag, 'max');
  if (path) revalidatePath(path);

  return NextResponse.json({
    revalidated: true,
    tag: tag ?? null,
    path: path ?? null,
    at: new Date().toISOString(),
  });
}
