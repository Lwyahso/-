// ============================================
// 全局限流守卫 — 所有 API 路由调用
// 1分钟同IP最多5次请求
// ============================================

import { checkRateLimit } from '@/lib/redis';
import { apiError } from '@/lib/utils';

export async function guardRateLimit(request: Request): Promise<Response | null> {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || '127.0.0.1';
  const { allowed } = await checkRateLimit('global', ip, 5, 60);
  if (!allowed) return apiError('RATE_LIMITED', '操作频繁，1分钟限5次', 429);
  return null;
}
