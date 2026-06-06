// ============================================
// GET /api/v1/brands — 品牌列表
// ============================================

import { prisma } from '@/lib/prisma';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, handleApiError } from '@/lib/utils';

export async function GET(request: Request) {
  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const brands = await prisma.brand.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        logo: true,
      },
    });

    return apiSuccess(brands);
  } catch (error) {
    return handleApiError(error);
  }
}
