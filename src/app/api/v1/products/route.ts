// ============================================
// GET /api/v1/products — 商品列表
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { productQuerySchema } from '@/lib/validations';
import { guardRateLimit } from '@/lib/guard';
import { apiPaginatedSuccess, handleApiError } from '@/lib/utils';
import { Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';
// ISR 在产品页面层面控制

export async function GET(request: NextRequest) {
  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const { searchParams } = request.nextUrl;
    const query = productQuerySchema.parse(Object.fromEntries(searchParams.entries()));

    const where: Prisma.ProductWhereInput = {
      status: 'PUBLISHED',
    };

    if (query.categoryId) {
      // 包含子分类
      const childIds = await getChildCategoryIds(query.categoryId);
      where.categoryId = { in: [query.categoryId, ...childIds] };
    }

    if (query.brandId) {
      where.brandId = query.brandId;
    }

    if (query.keyword) {
      where.OR = [
        { name: { contains: query.keyword } },
        { description: { contains: query.keyword } },
      ];
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.skus = {
        some: {
          price: {
            ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
            ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
          },
        },
      };
    }

    // 排序
    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    switch (query.sort) {
      case 'price_asc':
        orderBy = { skus: { _count: Prisma.SortOrder.asc } };
        break;
      case 'price_desc':
        orderBy = { skus: { _count: Prisma.SortOrder.desc } };
        break;
      case 'sales':
        orderBy = { salesCount: 'desc' };
        break;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          skus: {
            select: { id: true, price: true, marketPrice: true, stock: true, image: true },
            orderBy: { price: 'asc' },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    // 计算每个商品的最低价格和总库存
    const data = products.map((p) => {
      const prices = p.skus.map((s) => Number(s.price));
      const marketPrices = p.skus.filter((s) => s.marketPrice).map((s) => Number(s.marketPrice));
      const totalStock = p.skus.reduce((sum, s) => sum + s.stock, 0);
      return {
        ...p,
        price: prices.length > 0 ? Math.min(...prices) : 0,
        maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
        marketPrice: marketPrices.length > 0 ? Math.min(...marketPrices) : null,
        totalStock,
        // 移除原始 skus 以减少响应体积（详情页再加载）
        skus: undefined,
      };
    });

    return apiPaginatedSuccess(data, {
      page: query.page,
      pageSize: query.pageSize,
      total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// 递归查找子分类 ID
async function getChildCategoryIds(parentId: string): Promise<string[]> {
  const children = await prisma.category.findMany({
    where: { parentId },
    select: { id: true },
  });
  const ids = children.map((c) => c.id);
  for (const child of children) {
    const grandChildIds = await getChildCategoryIds(child.id);
    ids.push(...grandChildIds);
  }
  return ids;
}
