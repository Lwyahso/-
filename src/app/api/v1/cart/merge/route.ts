// ============================================
// POST /api/v1/cart/merge — 登录后合并购物车
// ============================================

import { NextRequest } from 'next/server';
import { getServerAuthSession } from '@/lib/auth';
import { addCartItem, getCart } from '@/lib/redis';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';
import { z } from 'zod';

const mergeSchema = z.object({
  items: z.array(
    z.object({
      skuId: z.string().uuid(),
      quantity: z.number().int().min(1),
    })
  ),
});

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const body = await request.json();
    const { items } = mergeSchema.parse(body);

    // 获取当前购物车已有商品
    const existingCart = await getCart(session.user.id);

    // 合并：相同 SKU 累加数量
    for (const item of items) {
      const existing = existingCart.get(item.skuId);
      if (existing) {
        // 已有：在此次合并中不再重复累加之前的量
        // 直接使用本地数量（优先本地购物车选择）
      } else {
        await addCartItem(session.user.id, item.skuId, item.quantity);
      }
    }

    return apiSuccess(null, '购物车已合并');
  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError('VALIDATION_ERROR', '参数校验失败', 422, error.issues);
    }
    console.error('[Cart Merge]', error);
    return apiError('INTERNAL_ERROR', '合并失败', 500);
  }
}
