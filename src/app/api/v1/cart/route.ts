// ============================================
// GET /api/v1/cart — 获取购物车
// DELETE /api/v1/cart — 清空购物车
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { getCart, clearCart } from '@/lib/redis';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError, parseJsonFields } from '@/lib/utils';

export async function GET(request: Request) {
  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  try {
    const rawCart = await getCart(session.user.id);
    const items = [];

    const entries = Array.from(rawCart.entries());
    for (let i = 0; i < entries.length; i++) {
      const [skuId, cartData] = entries[i];
      const sku = await prisma.productSku.findUnique({
        where: { id: skuId },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              mainImage: true,
            },
          },
        },
      });

      if (sku) {
        items.push({
          skuId: sku.id,
          productId: sku.product.id,
          productName: sku.product.name,
          productSlug: sku.product.slug,
          mainImage: sku.product.mainImage,
          specs: sku.specs,
          price: Number(sku.price),
          quantity: cartData.quantity,
          stock: sku.stock,
          selected: cartData.selected,
        });
      }
    }

    return apiSuccess(parseJsonFields(items));
  } catch (error) {
    console.error('[Cart GET]', error);
    return apiError('INTERNAL_ERROR', '获取购物车失败', 500);
  }
}

export async function DELETE(request: Request) {
  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  try {
    await clearCart(session.user.id);
    return apiSuccess(null, '购物车已清空');
  } catch (error) {
    console.error('[Cart DELETE]', error);
    return apiError('INTERNAL_ERROR', '清空购物车失败', 500);
  }
}
