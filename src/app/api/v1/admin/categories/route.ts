import { guardRateLimit } from '@/lib/guard';
// ============================================
// Admin Categories API
// GET  /api/v1/admin/categories — 全部(flat list)
// POST /api/v1/admin/categories — 创建
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { createCategorySchema } from '@/lib/validations';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';

export async function GET(request: Request) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ level: 'asc' }, { sort: 'asc' }],
      include: { parent: { select: { id: true, name: true } } },
    });
    return apiSuccess(categories);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = createCategorySchema.parse(body);

    const level = data.parentId ? 2 : 1;

    const category = await prisma.category.create({
      data: { ...data, parentId: data.parentId || null, level },
    });

    return apiSuccess(category, '分类已创建');
  } catch (error) {
    return handleApiError(error);
  }
}
