// POST /api/v1/orders/[id]/cancel — 取消订单
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { restoreStock } from '@/lib/redis';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) return apiError('UNAUTHORIZED', '请先登录', 401);

  const order = await prisma.order.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!order) return apiError('NOT_FOUND', '订单不存在', 404);
  if (order.status !== 'PENDING_PAYMENT') return apiError('INVALID_STATUS', '当前状态不可取消', 400);

  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
  if (order.createdAt < fiveMinAgo) return apiError('EXPIRED', '已超时，无法取消', 400);

  const items = await prisma.orderItem.findMany({ where: { orderId: order.id } });
  await restoreStock(items.map((i) => ({ skuId: i.skuId, quantity: i.quantity })));

  await prisma.order.update({ where: { id: order.id }, data: { status: 'CANCELED', canceledAt: new Date() } });
  return apiSuccess(null, '已取消');
}
