// ============================================
// Admin Orders API
// GET /api/v1/admin/orders — 订单列表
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
    const status = searchParams.get('status');
    const keyword = searchParams.get('keyword');

    const where: any = {};
    if (status) where.status = status;
    if (keyword) {
      where.OR = [
        { orderNo: { contains: keyword } },
        { user: { email: { contains: keyword, mode: 'insensitive' } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, name: true } },
          items: { select: { id: true, productName: true, quantity: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);

    const data = orders.map((o) => ({
      ...o,
      totalAmount: Number(o.totalAmount),
      payAmount: Number(o.payAmount),
    }));

    return apiPaginatedSuccess(data, { page, pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}
