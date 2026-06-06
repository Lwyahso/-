import { guardRateLimit } from '@/lib/guard';
// ============================================
// Admin Single Order API
// GET  /api/v1/admin/orders/[id] — 订单详情
// POST /api/v1/admin/orders/[id]/ship — 发货
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';
import { z } from 'zod';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, email: true, name: true } },
        items: true,
        payments: true,
      },
    });

    if (!order) return apiError('NOT_FOUND', '订单不存在', 404);

    return apiSuccess({
      ...order,
      totalAmount: Number(order.totalAmount),
      discountAmount: Number(order.discountAmount),
      payAmount: Number(order.payAmount),
      items: order.items.map((i) => ({ ...i, price: Number(i.price), totalPrice: Number(i.totalPrice) })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const shipSchema = z.object({
  expressCompany: z.string().min(1, '请输入快递公司'),
  expressNo: z.string().min(1, '请输入快递单号'),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  // Only handle /ship sub-path
  if (!request.nextUrl.pathname.endsWith('/ship')) {
    return apiError('NOT_FOUND', '未知操作', 404);
  }

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const body = await request.json();
    const { expressCompany, expressNo } = shipSchema.parse(body);

    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (!order) return apiError('NOT_FOUND', '订单不存在', 404);
    if (order.status !== 'PAID') return apiError('INVALID_STATUS', '当前状态不可发货', 400);

    const updated = await prisma.order.update({
      where: { id: params.id },
      data: {
        status: 'SHIPPED',
        expressCompany,
        expressNo,
        shippedAt: new Date(),
      },
    });

    return apiSuccess(updated, '发货成功');
  } catch (error) {
    return handleApiError(error);
  }
}
