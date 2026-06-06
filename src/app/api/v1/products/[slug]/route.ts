import { guardRateLimit } from '@/lib/guard';
// ============================================
// GET /api/v1/products/[slug] — 商品详情
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError, handleApiError, parseJsonFields } from '@/lib/utils';

export async function GET(
  _request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const { slug } = params;

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true, logo: true } },
        skus: {
          orderBy: { price: 'asc' },
        },
        attributes: {
          orderBy: { sort: 'asc' },
        },
        specGroups: {
          orderBy: { sort: 'asc' },
          include: {
            values: {
              orderBy: { sort: 'asc' },
            },
          },
        },
      },
    });

    if (!product || product.status !== 'PUBLISHED') {
      return apiError('NOT_FOUND', '商品不存在或已下架', 404);
    }

    // 序列化 Decimal
    const data = {
      ...product,
      skus: product.skus.map((sku) => ({
        ...sku,
        price: Number(sku.price),
        marketPrice: sku.marketPrice ? Number(sku.marketPrice) : null,
      })),
    };

    return apiSuccess(parseJsonFields(data));
  } catch (error) {
    return handleApiError(error);
  }
}
