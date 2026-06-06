// POST /api/v1/orders/[id]/confirm — 确认收货
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) return apiError('UNAUTHORIZED', '请先登录', 401);

  const order = await prisma.order.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!order) return apiError('NOT_FOUND', '订单不存在', 404);
  if (order.status !== 'SHIPPED') return apiError('INVALID_STATUS', '当前状态不可确认收货', 400);

  await prisma.order.update({ where: { id: order.id }, data: { status: 'COMPLETED', finishedAt: new Date() } });
  return apiSuccess(null, '已确认收货');
}
