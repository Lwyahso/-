// POST /api/v1/orders/[id]/delete — 删除（软删除）
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) return apiError('UNAUTHORIZED', '请先登录', 401);

  const order = await prisma.order.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!order) return apiError('NOT_FOUND', '订单不存在', 404);

  if (order.status === 'PENDING_PAYMENT') {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    if (order.createdAt >= fiveMinAgo) {
      return apiError('NOT_EXPIRED', '订单仍在支付有效期，请先取消', 400);
    }
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: 'CANCELED', remark: (order.remark || '') + ' [用户已删除]' },
  });
  return apiSuccess(null, '已删除');
}
