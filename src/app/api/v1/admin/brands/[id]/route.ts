import { guardRateLimit } from '@/lib/guard';
// ============================================
// Admin Single Brand API
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { createBrandSchema } from '@/lib/validations';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = createBrandSchema.partial().parse(body);

    const brand = await prisma.brand.update({
      where: { id: params.id },
      data,
    });

    return apiSuccess(brand, '品牌已更新');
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
    await prisma.brand.delete({ where: { id: params.id } });
    return apiSuccess(null, '品牌已删除');
  } catch (error) {
    return handleApiError(error);
  }
}
