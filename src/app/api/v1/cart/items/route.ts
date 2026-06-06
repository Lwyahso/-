// ============================================
// POST /api/v1/cart/items — 添加商品到购物车
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { addCartItem } from '@/lib/redis';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';
import { z } from 'zod';

const addItemSchema = z.object({
  skuId: z.string().uuid('无效的 SKU ID'),
  quantity: z.number().int().min(1).max(99),
});

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const body = await request.json();
    const { skuId, quantity } = addItemSchema.parse(body);

    // 验证 SKU 存在且有库存
    const sku = await prisma.productSku.findUnique({
      where: { id: skuId },
      select: { id: true, stock: true },
    });

    if (!sku) {
      return apiError('NOT_FOUND', '商品不存在', 404);
    }

    if (sku.stock < quantity) {
      return apiError('INSUFFICIENT_STOCK', '库存不足', 400);
    }

    await addCartItem(session.user.id, skuId, quantity);

    return apiSuccess(null, '已加入购物车');
  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError('VALIDATION_ERROR', '参数校验失败', 422, error.issues);
    }
    console.error('[Cart POST]', error);
    return apiError('INTERNAL_ERROR', '添加购物车失败', 500);
  }
}
