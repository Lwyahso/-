// POST /api/v1/orders/[id]/rebuy — 再次购买
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { addCartItem } from '@/lib/redis';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) return apiError('UNAUTHORIZED', '请先登录', 401);

  const order = await prisma.order.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!order) return apiError('NOT_FOUND', '订单不存在', 404);

  const orderItems = await prisma.orderItem.findMany({
    where: { orderId: order.id },
    include: { sku: { select: { id: true, stock: true } } },
  });

  for (const item of orderItems) {
    if (item.sku.stock < item.quantity) {
      return apiError('INSUFFICIENT_STOCK', `「${item.productName}」库存不足（剩余 ${item.sku.stock} 件）`, 400);
    }
  }

  for (const item of orderItems) {
    await addCartItem(session.user.id, item.skuId, item.quantity);
  }

  return apiSuccess(orderItems.map((i) => ({
    skuId: i.skuId, productId: i.productId, productName: i.productName,
    price: Number(i.price), quantity: i.quantity,
  })), '已加入购物车');
}
