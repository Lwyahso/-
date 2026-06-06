import { guardRateLimit } from '@/lib/guard';
// ============================================
// PATCH /api/v1/cart/items/[id] — 修改数量/选中状态
// DELETE /api/v1/cart/items/[id] — 删除商品
// ============================================

import { NextRequest } from 'next/server';
import { getServerAuthSession } from '@/lib/auth';
import { updateCartItem, removeCartItem } from '@/lib/redis';
import { apiSuccess, apiError } from '@/lib/utils';
import { z } from 'zod';

const updateSchema = z.object({
  quantity: z.number().int().min(1).max(99).optional(),
  selected: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const body = await request.json();
    const updates = updateSchema.parse(body);

    const ok = await updateCartItem(session.user.id, params.id, updates);
    if (!ok) {
      return apiError('NOT_FOUND', '购物车中没有该商品', 404);
    }

    return apiSuccess(null, '已更新');
  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError('VALIDATION_ERROR', '参数校验失败', 422, error.issues);
    }
    console.error('[Cart PATCH]', error);
    return apiError('INTERNAL_ERROR', '更新失败', 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    await removeCartItem(session.user.id, params.id);
    return apiSuccess(null, '已从购物车移除');
  } catch (error) {
    console.error('[Cart DELETE]', error);
    return apiError('INTERNAL_ERROR', '删除失败', 500);
  }
}
