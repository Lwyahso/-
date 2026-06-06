// ============================================
// Admin Users API
// GET /api/v1/admin/users — 用户列表
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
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

    const where: any = {};
    if (keyword) {
      where.OR = [
        { email: { contains: keyword, mode: 'insensitive' } },
        { name: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return apiPaginatedSuccess(users, { page, pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}
