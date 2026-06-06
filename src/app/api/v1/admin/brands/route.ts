import { guardRateLimit } from '@/lib/guard';
// ============================================
// Admin Brands API
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { createBrandSchema } from '@/lib/validations';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';

export async function GET(request: Request) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const brands = await prisma.brand.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    return apiSuccess(brands);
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
    const data = createBrandSchema.parse(body);

    const brand = await prisma.brand.create({ data });
    return apiSuccess(brand, '品牌已创建');
  } catch (error) {
    return handleApiError(error);
  }
}
