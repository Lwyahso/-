// ============================================
// GET /api/v1/categories — 分类树
// ============================================

import { prisma } from '@/lib/prisma';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, handleApiError } from '@/lib/utils';

export async function GET(request: Request) {
  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sort: 'asc' },
      include: {
        children: {
          orderBy: { sort: 'asc' },
        },
      },
      where: {
        parentId: null, // 只获取顶级分类
      },
    });

    return apiSuccess(categories);
  } catch (error) {
    return handleApiError(error);
  }
}
