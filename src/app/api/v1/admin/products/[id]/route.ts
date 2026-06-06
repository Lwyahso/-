import { guardRateLimit } from '@/lib/guard';
// ============================================
// Admin Single Product API
// PUT    /api/v1/admin/products/[id] — 更新
// DELETE /api/v1/admin/products/[id] — 删除
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';
import { z } from 'zod';

const updateProductSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).optional(),
  categoryId: z.string().uuid().optional(),
  brandId: z.string().uuid().optional(),
  description: z.string().optional().nullable(),
  mainImage: z.string().nullable().optional(),
  images: z.array(z.string()).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  isHot: z.boolean().optional(),
  isNew: z.boolean().optional(),
  seoTitle: z.string().nullable().optional(),
  seoDescription: z.string().nullable().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = updateProductSchema.parse(body);

    const product = await prisma.product.update({
      where: { id: params.id },
      data,
    });

    return apiSuccess(product, '商品已更新');
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    await prisma.product.delete({ where: { id: params.id } });
    return apiSuccess(null, '商品已删除');
  } catch (error) {
    return handleApiError(error);
  }
}
