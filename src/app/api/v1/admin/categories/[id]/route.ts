import { guardRateLimit } from '@/lib/guard';
// ============================================
// Admin Single Category API
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { createCategorySchema } from '@/lib/validations';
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
    const data = createCategorySchema.partial().parse(body);

    const updateData: any = { ...data };
    if (data.parentId !== undefined) {
      updateData.parentId = data.parentId || null;
      updateData.level = data.parentId ? 2 : 1;
    }

    const category = await prisma.category.update({
      where: { id: params.id },
      data: updateData,
    });

    return apiSuccess(category, '分类已更新');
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
    // 将子分类移到顶级
    await prisma.category.updateMany({
      where: { parentId: params.id },
      data: { parentId: null, level: 1 },
    });

    await prisma.category.delete({ where: { id: params.id } });
    return apiSuccess(null, '分类已删除');
  } catch (error) {
    return handleApiError(error);
  }
}
