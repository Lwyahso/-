// POST /api/v1/orders/[id]/pay — 获取支付参数
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { createAlipayPayment, createWechatPayment } from '@/lib/payment';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError } from '@/lib/utils';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) return apiError('UNAUTHORIZED', '请先登录', 401);

  const order = await prisma.order.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!order) return apiError('NOT_FOUND', '订单不存在', 404);
  if (order.status !== 'PENDING_PAYMENT') return apiError('INVALID_STATUS', '当前状态不可支付', 400);

  const body = await req.json().catch(() => ({}));
  const method = body.method || 'ALIPAY';

  const payParams = method === 'ALIPAY'
    ? await createAlipayPayment(order.orderNo, Number(order.payAmount), `装机吧-${order.orderNo}`)
    : await createWechatPayment(order.orderNo, Number(order.payAmount), `装机吧-${order.orderNo}`);

  await prisma.orderPayment.create({
    data: { orderId: order.id, method: method as any, amount: order.payAmount, status: 'PENDING' },
  });

  // 沙箱自动支付
  const isSandbox = (method === 'ALIPAY' && process.env.ALIPAY_APP_ID === 'sandbox_app_id')
    || (method === 'WECHAT' && process.env.WECHAT_APP_ID === 'sandbox_app_id');

  if (isSandbox) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'PAID', paymentMethod: method as any, paymentTime: new Date(), paidAt: new Date() },
    });
    await prisma.orderPayment.updateMany({
      where: { orderId: order.id },
      data: { status: 'SUCCESS', transactionId: `mock_${Date.now()}`, paidAt: new Date() },
    });
    return apiSuccess({ autoPaid: true }, '沙箱支付成功');
  }

  return apiSuccess(payParams, '请完成支付');
}
