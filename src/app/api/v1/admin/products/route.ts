// ============================================
// Admin Products CRUD API
// GET    /api/v1/admin/products — 列表
// POST   /api/v1/admin/products — 创建
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { createProductSchema } from '@/lib/validations';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiPaginatedSuccess, apiError, handleApiError } from '@/lib/utils';
import { getPaginationParams } from '@/lib/utils';

export async function GET(request: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const { searchParams } = request.nextUrl;
    const { skip, take, page, pageSize } = getPaginationParams(searchParams);
    const keyword = searchParams.get('keyword') || '';
    const status = searchParams.get('status');
    const categoryId = searchParams.get('categoryId');

    const where: any = {};
    if (keyword) where.name = { contains: keyword, mode: 'insensitive' };
    if (status) where.status = status;
    if (categoryId) where.categoryId = categoryId;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { id: true, name: true } },
          brand: { select: { id: true, name: true } },
          skus: { select: { id: true, price: true, stock: true } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    const data = products.map((p) => ({
      ...p,
      skus: p.skus.map((s) => ({ ...s, price: Number(s.price) })),
    }));

    return apiPaginatedSuccess(data, { page, pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = createProductSchema.parse(body);

    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        categoryId: data.categoryId,
        brandId: data.brandId,
        description: data.description,
        mainImage: data.mainImage || null,
        images: data.images || [],
        status: data.status,
        isHot: data.isHot,
        isNew: data.isNew,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        skus: {
          create: data.skus.map((sku) => ({
            skuCode: sku.skuCode,
            specs: sku.specs,
            price: sku.price,
            marketPrice: sku.marketPrice || null,
            stock: sku.stock || 0,
            stockWarning: sku.stockWarning || 10,
            image: sku.image,
            isDefault: sku.isDefault || false,
          })),
        },
        attributes: {
          create: data.attributes.map((attr) => ({
            attrName: attr.attrName,
            attrValue: attr.attrValue,
          })),
        },
      },
      include: {
        skus: true,
        attributes: true,
      },
    });

    return apiSuccess(product, '商品已创建');
  } catch (error) {
    return handleApiError(error);
  }
}
