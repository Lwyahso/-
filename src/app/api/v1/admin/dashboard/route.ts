// ============================================
// GET /api/v1/admin/dashboard/stats — 仪表盘统计
// ============================================

import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';

export async function GET(request: Request) {
  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  const session = await getServerAdminSession();
  if (!session) {
    return apiError('FORBIDDEN', '无权限访问', 403);
  }

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      todayOrders,
      todayRevenue,
      newUsersToday,
      totalUsers,
      totalProducts,
      lowStockCount,
      pendingOrders,
    ] = await Promise.all([
      prisma.order.count({
        where: { createdAt: { gte: today, lt: tomorrow } },
      }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: today, lt: tomorrow },
          status: { in: ['PAID', 'SHIPPED', 'COMPLETED'] },
        },
        _sum: { payAmount: true },
      }),
      prisma.user.count({
        where: { createdAt: { gte: today, lt: tomorrow } },
      }),
      prisma.user.count(),
      prisma.product.count({ where: { status: 'PUBLISHED' } }),
      prisma.productSku.count({
        where: {
          stock: { lte: 10 }, // stock warning threshold
        },
      }),
      prisma.order.count({ where: { status: 'PENDING_PAYMENT' } }),
    ]);

    return apiSuccess({
      todayOrders,
      todayRevenue: Number(todayRevenue._sum.payAmount || 0),
      newUsersToday,
      totalUsers,
      totalProducts,
      lowStockCount,
      pendingOrders,
    });
  } catch (error) {
    console.error('[Admin Dashboard]', error);
    return apiError('INTERNAL_ERROR', '获取统计数据失败', 500);
  }
}
